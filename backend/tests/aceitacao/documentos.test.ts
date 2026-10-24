import request from 'supertest'
import bcrypt from 'bcrypt'
import fs from 'node:fs'
import path from 'node:path'
import { app } from '../../src/app'
import { prisma } from '../../src/repositories/prisma'
import { env } from '../../src/config/env'

const SENHA = 'SenhaForte@2024'
const SUFIXO = `${Date.now()}.docs`
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')

async function criarUsuario(email: string) {
  return prisma.usuario.create({
    data: {
      nome: 'Usuário Documentos Teste',
      email,
      senha_hash: await bcrypt.hash(SENHA, 4),
      profissao: 'Engenharia Civil',
      papel: 'ENGENHEIRO',
      plano: 'FREE',
    },
  })
}

async function login(email: string): Promise<string> {
  const r = await request(app).post('/api/v1/auth/login').send({ email, senha: SENHA })
  return r.body.token
}

describe('Aceitação: documentos e anexos de ocorrência', () => {
  let tokenDono = ''
  let tokenOutro = ''
  let usuarioDono: { id: string }
  let usuarioOutro: { id: string }
  let obraId = ''

  beforeAll(async () => {
    usuarioDono = await criarUsuario(`dono.${SUFIXO}@exemplo.com.br`)
    usuarioOutro = await criarUsuario(`outro.${SUFIXO}@exemplo.com.br`)
    tokenDono = await login(`dono.${SUFIXO}@exemplo.com.br`)
    tokenOutro = await login(`outro.${SUFIXO}@exemplo.com.br`)

    const obra = await prisma.obra.create({
      data: {
        nome: `Obra Documentos ${SUFIXO}`,
        cliente: 'Cliente Teste',
        endereco: 'Rua das Obras, 10',
        cidade: 'São Paulo',
        uf: 'SP',
        data_inicio: new Date('2026-01-01'),
        prazo_final: new Date('2026-12-31'),
        orcamento: 1000,
        dono_id: usuarioDono.id,
      },
    })
    obraId = obra.id
  })

  afterAll(async () => {
    const documentos = await prisma.documento.findMany({ where: { obra_id: obraId } })
    const anexos = await prisma.anexo.findMany({ where: { ocorrencia: { obra_id: obraId } } })

    for (const arquivo of [...documentos, ...anexos]) {
      if (!/^https?:\/\//i.test(arquivo.caminho_arquivo)) {
        fs.rmSync(path.resolve(env.UPLOAD_DIR, arquivo.caminho_arquivo), { force: true })
      }
    }

    await prisma.anexo.deleteMany({ where: { ocorrencia: { obra_id: obraId } } })
    await prisma.documento.deleteMany({ where: { obra_id: obraId } })
    await prisma.ocorrencia.deleteMany({ where: { obra_id: obraId } })
    await prisma.obra.deleteMany({ where: { id: obraId } })
    await prisma.usuario.deleteMany({ where: { id: { in: [usuarioDono.id, usuarioOutro.id] } } })
  })

  it('informa o modo de armazenamento e os limites', async () => {
    const r = await request(app)
      .get('/api/v1/documentos/capacidades')
      .set('Authorization', `Bearer ${tokenDono}`)

    expect(r.status).toBe(200)
    expect(r.body.modo).toBe('servidor')
    expect(r.body.tipos).toContain('application/pdf')
    expect(r.body.limite_bytes).toBeGreaterThan(0)
  })

  it('exige autenticação para consultar capacidades', async () => {
    const r = await request(app).get('/api/v1/documentos/capacidades')
    expect(r.status).toBe(401)
  })

  it('envia, lista e baixa um documento', async () => {
    const envio = await request(app)
      .post('/api/v1/documentos')
      .set('Authorization', `Bearer ${tokenDono}`)
      .field('obra_id', obraId)
      .field('nome', 'Contrato da obra')
      .attach('arquivo', PDF, { filename: 'Contrato.pdf', contentType: 'application/pdf' })

    expect(envio.status).toBe(201)
    expect(envio.body.documento.nome).toBe('Contrato da obra')
    expect(envio.body.documento.caminho_arquivo).toMatch(/^[0-9a-f-]+\.pdf$/i)

    const lista = await request(app)
      .get(`/api/v1/documentos?obraId=${obraId}`)
      .set('Authorization', `Bearer ${tokenDono}`)

    expect(lista.status).toBe(200)
    expect(lista.body.documentos).toHaveLength(1)

    const download = await request(app)
      .get(`/api/v1/documentos/${envio.body.documento.id}/download`)
      .set('Authorization', `Bearer ${tokenDono}`)

    expect(download.status).toBe(200)
    expect(download.headers['content-disposition']).toContain('attachment')
    expect(Buffer.from(download.body).equals(PDF)).toBe(true)
  })

  it('não deixa outro usuário baixar o documento', async () => {
    const documento = await prisma.documento.findFirst({ where: { obra_id: obraId } })
    const r = await request(app)
      .get(`/api/v1/documentos/${documento!.id}/download`)
      .set('Authorization', `Bearer ${tokenOutro}`)

    expect(r.status).toBe(404)
  })

  it('rejeita tipo de arquivo não suportado', async () => {
    const r = await request(app)
      .post('/api/v1/documentos')
      .set('Authorization', `Bearer ${tokenDono}`)
      .field('obra_id', obraId)
      .attach('arquivo', Buffer.from('zip'), { filename: 'arquivo.zip', contentType: 'application/zip' })

    expect(r.status).toBe(422)
    expect(r.body.erro.mensagem).toContain('Tipo não suportado')
  })

  it('explica que o armazenamento externo não está configurado nos testes', async () => {
    const token = await request(app)
      .post('/api/v1/documentos/token')
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ obra_id: obraId, mime_type: 'application/pdf', tamanho_bytes: 1024 })

    expect(token.status).toBe(422)
    expect(token.body.erro.mensagem).toContain('não configurado')

    const blob = await request(app)
      .post('/api/v1/documentos/blob')
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({
        obra_id: obraId,
        nome: 'Contrato.pdf',
        nome_original: 'Contrato.pdf',
        mime_type: 'application/pdf',
        tamanho_bytes: 1024,
        caminho_arquivo: 'https://exemplo.com/arquivo.pdf',
      })

    expect(blob.status).toBe(422)
    expect(blob.body.erro.mensagem).toContain('não configurado')
  })

  it('expõe capacidades e token pelo módulo genérico de arquivos', async () => {
    const caps = await request(app)
      .get('/api/v1/arquivos/capacidades')
      .set('Authorization', `Bearer ${tokenDono}`)

    expect(caps.status).toBe(200)
    expect(caps.body.modo).toBe('servidor')

    const token = await request(app)
      .post('/api/v1/arquivos/token')
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({
        escopo: 'documento',
        referencia_id: obraId,
        mime_type: 'application/pdf',
        tamanho_bytes: 1024,
      })

    expect(token.status).toBe(422)
    expect(token.body.erro.mensagem).toContain('não configurado')
  })

  it('explica que o Blob não está configurado ao registrar anexo de ocorrência', async () => {
    const ocorrencia = await request(app)
      .post('/api/v1/ocorrencias')
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({
        obra_id: obraId,
        titulo: 'Fissura no pilar',
        descricao: 'Fissura vertical no pilar do térreo.',
        local: 'Térreo',
        responsavel_id: usuarioDono.id,
        data: '2026-10-21',
      })

    expect(ocorrencia.status).toBe(201)

    const r = await request(app)
      .post(`/api/v1/ocorrencias/${ocorrencia.body.ocorrencia.id}/anexos/blob`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({
        nome_original: 'foto.pdf',
        mime_type: 'application/pdf',
        tamanho_bytes: 1024,
        caminho_arquivo: 'https://exemplo.com/foto.pdf',
      })

    expect(r.status).toBe(422)
    expect(r.body.erro.mensagem).toContain('não configurado')
  })

  it('baixa anexo de ocorrência pela rota dedicada', async () => {
    const ocorrencia = await request(app)
      .post('/api/v1/ocorrencias')
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({
        obra_id: obraId,
        titulo: 'Trinca na laje',
        descricao: 'Trinca visível no apoio da laje do segundo pavimento.',
        local: 'Bloco A - 2º pavimento',
        responsavel_id: usuarioDono.id,
        data: '2026-10-20',
        prioridade: 'ALTA',
        status: 'ABERTA',
      })

    expect(ocorrencia.status).toBe(201)

    const envio = await request(app)
      .post(`/api/v1/ocorrencias/${ocorrencia.body.ocorrencia.id}/anexos`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .attach('arquivos', PDF, { filename: 'foto.pdf', contentType: 'application/pdf' })

    expect(envio.status).toBe(201)
    const anexo = envio.body.anexos[0]

    const download = await request(app)
      .get(`/api/v1/ocorrencias/anexos/${anexo.id}/download`)
      .set('Authorization', `Bearer ${tokenDono}`)

    expect(download.status).toBe(200)
    expect(Buffer.from(download.body).equals(PDF)).toBe(true)
  })
})
