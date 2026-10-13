import request from 'supertest'
import bcrypt from 'bcrypt'
import { app } from '../src/app'
import { prisma } from '../src/repositories/prisma'

const SENHA = 'SenhaForte@2024'

async function criarUsuario(dados: { email: string; papel?: 'ENGENHEIRO' | 'ADMIN' | 'TECNICO' | 'SUPERADMIN' }) {
  await prisma.usuario.create({
    data: {
      nome: 'Usuário Teste',
      email: dados.email,
      senha_hash: await bcrypt.hash(SENHA, 4),
      profissao: 'Engenharia Civil',
      papel: dados.papel ?? 'ENGENHEIRO',
      plano: 'FREE',
    },
  })
}

async function limpar() {
  await prisma.atividade.deleteMany()
  await prisma.anexo.deleteMany()
  await prisma.ocorrenciaEtapa.deleteMany()
  await prisma.ocorrencia.deleteMany()
  await prisma.tarefa.deleteMany()
  await prisma.etapa.deleteMany()
  await prisma.lancamentoFinanceiro.deleteMany()
  await prisma.obraMembro.deleteMany()
  await prisma.obra.deleteMany()
  await prisma.usuario.deleteMany()
}

async function login(email: string): Promise<string> {
  const r = await request(app).post('/api/v1/auth/login').send({ email, senha: SENHA })
  return r.body.token
}

describe('Fluxo integrado: obras → tarefas → ocorrências → financeiro', () => {
  let tokenEng: string
  let tokenAdmin: string
  let emailEng: string
  let emailAdmin: string
  let obraId: string

  beforeAll(async () => {
    await limpar()
    emailEng = `eng.${Date.now()}@exemplo.com.br`
    emailAdmin = `admin.${Date.now()}@exemplo.com.br`
    await criarUsuario({ email: emailEng, papel: 'ENGENHEIRO' })
    await criarUsuario({ email: emailAdmin, papel: 'ADMIN' })
    tokenEng = await login(emailEng)
    tokenAdmin = await login(emailAdmin)
  })

  afterAll(async () => {
    await limpar()
    await prisma.$disconnect()
  })

  it('exige autenticação (401 sem token)', async () => {
    const r = await request(app).get('/api/v1/obras')
    expect(r.status).toBe(401)
  })

  it('cria uma obra (201)', async () => {
    const r = await request(app)
      .post('/api/v1/obras')
      .set('Authorization', `Bearer ${tokenEng}`)
      .send({
        nome: 'Obra Teste',
        cliente: 'Cliente Teste',
        endereco: 'Rua Teste, 123',
        cidade: 'São Paulo',
        uf: 'sp',
        data_inicio: '2026-10-01',
        prazo_final: '2026-12-31',
        orcamento: 100000,
      })
    expect(r.status).toBe(201)
    expect(r.body.obra).toMatchObject({ nome: 'Obra Teste', cidade: 'São Paulo', uf: 'SP' })
    obraId = r.body.obra.id
  })

  it('lista obras do usuário', async () => {
    const r = await request(app).get('/api/v1/obras').set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(200)
    expect(Array.isArray(r.body.obras)).toBe(true)
    expect(r.body.obras.length).toBe(1)
  })

  it('busca obra por id', async () => {
    const r = await request(app).get(`/api/v1/obras/${obraId}`).set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(200)
    expect(r.body.obra.id).toBe(obraId)
  })

  it('atualiza obra', async () => {
    const r = await request(app)
      .put(`/api/v1/obras/${obraId}`)
      .set('Authorization', `Bearer ${tokenEng}`)
      .send({ nome: 'Obra Teste Atualizada' })
    expect(r.status).toBe(200)
    expect(r.body.obra.nome).toBe('Obra Teste Atualizada')
  })

  it('cria etapa', async () => {
    const r = await request(app)
      .post(`/api/v1/obras/${obraId}/etapas`)
      .set('Authorization', `Bearer ${tokenEng}`)
      .send({ nome: 'Etapa 1', ordem: 1, data_prevista: '2026-10-15' })
    expect(r.status).toBe(201)
    expect(r.body.etapa).toMatchObject({ nome: 'Etapa 1', ordem: 1 })
  })

  it('lista etapas', async () => {
    const r = await request(app).get(`/api/v1/obras/${obraId}/etapas`).set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(200)
    expect(Array.isArray(r.body.etapas)).toBe(true)
    expect(r.body.etapas.length).toBe(1)
  })

  it('resumo da obra contém etapas/membros/contagens', async () => {
    const r = await request(app).get(`/api/v1/obras/${obraId}/resumo`).set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(200)
    expect(r.body).toHaveProperty('obra')
    expect(r.body).toHaveProperty('etapas')
    expect(r.body).toHaveProperty('contagens')
  })

  it('cria tarefa', async () => {
    const r = await request(app)
      .post('/api/v1/tarefas')
      .set('Authorization', `Bearer ${tokenEng}`)
      .send({
        obra_id: obraId,
        titulo: 'Tarefa Teste',
        responsavel_id: (await prisma.usuario.findUnique({ where: { email: emailEng } }))!.id,
        prioridade: 'MEDIA',
        prazo: '2026-10-20',
      })
    expect(r.status).toBe(201)
    expect(r.body.tarefa).toMatchObject({ titulo: 'Tarefa Teste', status: 'A_FAZER' })
  })

  it('lista tarefas paginadas', async () => {
    const r = await request(app).get('/api/v1/tarefas').set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(200)
    expect(r.body).toHaveProperty('dados')
    expect(r.body).toHaveProperty('paginacao')
    expect(r.body.dados.length).toBe(1)
  })

  it('muda status da tarefa', async () => {
    const r = await request(app)
      .patch(`/api/v1/tarefas/${(await request(app).get('/api/v1/tarefas').set('Authorization', `Bearer ${tokenEng}`)).body.dados[0].id}/status`)
      .set('Authorization', `Bearer ${tokenEng}`)
      .send({ status: 'EM_ANDAMENTO' })
    expect(r.status).toBe(200)
    expect(r.body.tarefa.status).toBe('EM_ANDAMENTO')
  })

  it('cria ocorrência', async () => {
    const r = await request(app)
      .post('/api/v1/ocorrencias')
      .set('Authorization', `Bearer ${tokenEng}`)
      .send({
        obra_id: obraId,
        titulo: 'Ocorrência Teste',
        descricao: 'Descrição detalhada da ocorrência de teste.',
        local: 'Térreo',
        responsavel_id: (await prisma.usuario.findUnique({ where: { email: emailEng } }))!.id,
        data: '2026-10-10',
        prioridade: 'MEDIA',
      })
    expect(r.status).toBe(201)
    expect(r.body.ocorrencia).toMatchObject({ titulo: 'Ocorrência Teste', status: 'ABERTA' })
  })

  it('lista ocorrências', async () => {
    const r = await request(app).get('/api/v1/ocorrencias').set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(200)
    expect(r.body).toHaveProperty('dados')
    expect(r.body.dados.length).toBe(1)
  })

  it('atualiza status da ocorrência', async () => {
    const id = (await request(app).get('/api/v1/ocorrencias').set('Authorization', `Bearer ${tokenEng}`)).body.dados[0].id
    const r = await request(app)
      .put(`/api/v1/ocorrencias/${id}`)
      .set('Authorization', `Bearer ${tokenEng}`)
      .send({ status: 'EM_ANALISE' })
    expect(r.status).toBe(200)
    expect(r.body.ocorrencia.status).toBe('EM_ANALISE')
  })

  it('cria lançamento financeiro', async () => {
    const r = await request(app)
      .post('/api/v1/lancamentos')
      .set('Authorization', `Bearer ${tokenEng}`)
      .send({
        obra_id: obraId,
        tipo: 'DESPESA',
        descricao: 'Compra de material',
        categoria: 'MATERIAL',
        valor: 5000,
        data: '2026-10-12',
      })
    expect(r.status).toBe(201)
    expect(r.body.lancamento).toMatchObject({ tipo: 'DESPESA', descricao: 'Compra de material' })
  })

  it('lista lançamentos por obra', async () => {
    const r = await request(app).get(`/api/v1/lancamentos/obra/${obraId}`).set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(200)
    expect(Array.isArray(r.body.lancamentos)).toBe(true)
    expect(r.body.lancamentos.length).toBe(1)
  })

  it('dashboard responde 200 com contagens', async () => {
    const r = await request(app).get('/api/v1/dashboard').set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(200)
    expect(r.body).toHaveProperty('contagens')
    expect(r.body.contagens).toHaveProperty('obrasAtivas')
  })

  it('admin enxerga obras (ADMIN)', async () => {
    const r = await request(app).get('/api/v1/obras').set('Authorization', `Bearer ${tokenAdmin}`)
    expect(r.status).toBe(200)
    // admin vê a obra criada
    expect(r.body.obras.length).toBeGreaterThanOrEqual(1)
  })

  it('exclui a obra (após testes)', async () => {
    const r = await request(app).delete(`/api/v1/obras/${obraId}`).set('Authorization', `Bearer ${tokenEng}`)
    expect(r.status).toBe(204)
  })
})
