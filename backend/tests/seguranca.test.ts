import request from 'supertest'
import bcrypt from 'bcrypt'
import fs from 'node:fs'
import path from 'node:path'
import { app } from '../src/app'
import { prisma } from '../src/repositories/prisma'
import { env } from '../src/config/env'

const SENHA = 'SenhaForte@2024'
const NOVA_SENHA = 'NovaSenhaForte@2026'
const SUFIXO = `${Date.now()}.seg`

async function criarUsuario(prefixo: string, papel: 'ENGENHEIRO' | 'ADMIN' = 'ENGENHEIRO') {
  return prisma.usuario.create({
    data: {
      nome: `Usuário ${prefixo}`,
      email: `${prefixo}.${SUFIXO}@exemplo.com.br`,
      senha_hash: await bcrypt.hash(SENHA, 4),
      profissao: 'Engenharia Civil',
      papel,
      plano: 'FREE',
    },
  })
}

async function login(email: string, senha = SENHA): Promise<string> {
  const resposta = await request(app).post('/api/v1/auth/login').send({ email, senha })
  return resposta.body.token
}

describe('Segurança: sessão, escopo por obra e uploads', () => {
  let dono: { id: string; email: string }
  let intruso: { id: string; email: string }
  let tokenDono = ''
  let tokenIntruso = ''
  let obraId = ''

  beforeAll(async () => {
    dono = await criarUsuario('dono')
    intruso = await criarUsuario('intruso')
    tokenDono = await login(dono.email)
    tokenIntruso = await login(intruso.email)

    const obra = await prisma.obra.create({
      data: {
        nome: `Obra Segurança ${SUFIXO}`,
        cliente: 'Cliente Teste',
        endereco: 'Rua das Obras, 10',
        cidade: 'São Paulo',
        uf: 'SP',
        data_inicio: new Date('2026-01-01'),
        prazo_final: new Date('2026-12-31'),
        orcamento: 1000,
        dono_id: dono.id,
      },
    })
    obraId = obra.id

    await prisma.tarefa.create({
      data: {
        obra_id: obraId,
        titulo: 'Tarefa privada',
        responsavel_id: dono.id,
        prazo: new Date('2026-06-01'),
      },
    })
    await prisma.ocorrencia.create({
      data: {
        obra_id: obraId,
        titulo: 'Ocorrência privada',
        descricao: 'Descrição',
        local: 'Bloco A',
        responsavel_id: dono.id,
        data: new Date('2026-06-01'),
      },
    })
    await prisma.atividade.create({
      data: {
        obra_id: obraId,
        usuario_id: dono.id,
        descricao: 'Atividade privada',
      },
    })
    await prisma.compromisso.create({
      data: {
        obra_id: obraId,
        titulo: 'Compromisso privado',
        data: new Date('2026-06-01'),
      },
    })
  })

  afterAll(async () => {
    const documentos = await prisma.documento.findMany({ where: { obra_id: obraId } })
    for (const documento of documentos) {
      if (!/^https?:\/\//i.test(documento.caminho_arquivo)) {
        fs.rmSync(path.resolve(env.UPLOAD_DIR, documento.caminho_arquivo), { force: true })
      }
    }

    await prisma.documento.deleteMany({ where: { obra_id: obraId } })
    await prisma.compromisso.deleteMany({ where: { obra_id: obraId } })
    await prisma.atividade.deleteMany({ where: { obra_id: obraId } })
    await prisma.ocorrencia.deleteMany({ where: { obra_id: obraId } })
    await prisma.tarefa.deleteMany({ where: { obra_id: obraId } })
    await prisma.quadro.deleteMany({ where: { obra_id: obraId } })
    await prisma.obra.deleteMany({ where: { id: obraId } })
    await prisma.usuario.deleteMany({ where: { id: { in: [dono.id, intruso.id] } } })
    await prisma.$disconnect()
  })

  it('bloqueia a conta após cinco tentativas de login inválidas', async () => {
    const alvo = await criarUsuario('lockout')
    try {
      for (let tentativa = 1; tentativa <= 4; tentativa += 1) {
        const resposta = await request(app)
          .post('/api/v1/auth/login')
          .send({ email: alvo.email, senha: 'SenhaErrada@123' })
        expect(resposta.status).toBe(401)
      }

      const quinta = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: alvo.email, senha: 'SenhaErrada@123' })
      expect(quinta.status).toBe(429)
      expect(quinta.body.erro.codigo).toBe('MUITAS_TENTATIVAS')

      const corretaDuranteBloqueio = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: alvo.email, senha: SENHA })
      expect(corretaDuranteBloqueio.status).toBe(429)

      await prisma.usuario.update({
        where: { id: alvo.id },
        data: { bloqueado_ate: new Date(Date.now() - 1000) },
      })

      const aposExpiracao = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: alvo.email, senha: SENHA })
      expect(aposExpiracao.status).toBe(200)
    } finally {
      await prisma.usuario.delete({ where: { id: alvo.id } })
    }
  })

  it('invalida tokens antigos ao trocar a senha', async () => {
    const alvo = await criarUsuario('troca-senha')
    const tokenAntigo = await login(alvo.email)

    const troca = await request(app)
      .patch('/api/v1/auth/senha')
      .set('Authorization', `Bearer ${tokenAntigo}`)
      .send({ senha_atual: SENHA, senha_nova: NOVA_SENHA })
    expect(troca.status).toBe(204)

    const sessaoAntiga = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenAntigo}`)
    expect(sessaoAntiga.status).toBe(401)

    const novoLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: alvo.email, senha: NOVA_SENHA })
    expect(novoLogin.status).toBe(200)

    await prisma.usuario.delete({ where: { id: alvo.id } })
  })

  it('não expõe tarefas, ocorrências, compromissos nem atividades de outra obra', async () => {
    const tarefas = await request(app)
      .get('/api/v1/tarefas')
      .set('Authorization', `Bearer ${tokenIntruso}`)
    expect(tarefas.status).toBe(200)
    expect(tarefas.body.dados).toHaveLength(0)

    const tarefasDaObra = await request(app)
      .get(`/api/v1/tarefas?obraId=${obraId}`)
      .set('Authorization', `Bearer ${tokenIntruso}`)
    expect(tarefasDaObra.status).toBe(404)

    const ocorrencias = await request(app)
      .get('/api/v1/ocorrencias')
      .set('Authorization', `Bearer ${tokenIntruso}`)
    expect(ocorrencias.status).toBe(200)
    expect(ocorrencias.body.dados).toHaveLength(0)

    const ocorrenciasDaObra = await request(app)
      .get(`/api/v1/ocorrencias?obraId=${obraId}`)
      .set('Authorization', `Bearer ${tokenIntruso}`)
    expect(ocorrenciasDaObra.status).toBe(404)

    const compromissos = await request(app)
      .get('/api/v1/compromissos?inicio=2026-01-01&fim=2026-12-31')
      .set('Authorization', `Bearer ${tokenIntruso}`)
    expect(compromissos.status).toBe(200)
    expect(compromissos.body.compromissos).toHaveLength(0)

    const atividades = await request(app)
      .get('/api/v1/atividades')
      .set('Authorization', `Bearer ${tokenIntruso}`)
    expect(atividades.status).toBe(200)
    expect(atividades.body.atividades).toHaveLength(0)

    const tarefasDoDono = await request(app)
      .get(`/api/v1/tarefas?obraId=${obraId}`)
      .set('Authorization', `Bearer ${tokenDono}`)
    expect(tarefasDoDono.status).toBe(200)
    expect(tarefasDoDono.body.dados).toHaveLength(1)
  })

  it('rejeita upload cujo conteúdo não corresponde ao MIME declarado', async () => {
    const resposta = await request(app)
      .post('/api/v1/documentos')
      .set('Authorization', `Bearer ${tokenDono}`)
      .field('obra_id', obraId)
      .attach('arquivo', Buffer.from('<html>não é pdf</html>'), {
        filename: 'falso.pdf',
        contentType: 'application/pdf',
      })

    expect(resposta.status).toBe(422)
    expect(resposta.body.erro.codigo).toBe('REGRA_NAO_ATENDIDA')
  })

  it('impede membro comum de adicionar outro membro ao quadro', async () => {
    const quadro = await request(app)
      .post('/api/v1/quadros')
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ nome: 'Quadro Seguro', obra_id: obraId })
    expect(quadro.status).toBe(201)

    const quadroId = quadro.body.quadro.id as string
    const entradaMembro = await request(app)
      .post(`/api/v1/quadros/${quadroId}/membros`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ email: intruso.email })
    expect(entradaMembro.status).toBe(201)

    const terceiro = await criarUsuario('terceiro')
    try {
      const tentativa = await request(app)
        .post(`/api/v1/quadros/${quadroId}/membros`)
        .set('Authorization', `Bearer ${tokenIntruso}`)
        .send({ email: terceiro.email })
      expect(tentativa.status).toBe(403)
      expect(tentativa.body.erro.codigo).toBe('PROIBIDO')
    } finally {
      await prisma.usuario.delete({ where: { id: terceiro.id } })
    }
  })
})
