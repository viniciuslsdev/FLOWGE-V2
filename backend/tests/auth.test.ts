import request from 'supertest'
import bcrypt from 'bcrypt'
import { app } from '../src/app'
import { prisma } from '../src/repositories/prisma'

let sequencia = 0
function emailUnico(prefixo = 'auth'): string {
  sequencia += 1
  return `${prefixo}.${Date.now()}.${sequencia}@exemplo.com.br`
}

const SENHA = 'SenhaForte@2024'

async function criarUsuarioDireto(dados: {
  nome?: string
  email: string
  senha?: string
  papel?: 'ENGENHEIRO' | 'ADMIN' | 'TECNICO' | 'SUPERADMIN'
}) {
  return prisma.usuario.create({
    data: {
      nome: dados.nome ?? 'Usuário Direto',
      email: dados.email,
      senha_hash: await bcrypt.hash(dados.senha ?? SENHA, 4),
      profissao: 'Engenharia Civil',
      papel: dados.papel ?? 'ENGENHEIRO',
      plano: 'FREE',
    },
  })
}

beforeAll(async () => {
  await prisma.usuario.deleteMany()
})

afterAll(async () => {
  await prisma.usuario.deleteMany()
  await prisma.$disconnect()
})

describe('POST /api/v1/auth/registrar', () => {
  it('cria a conta e devolve token + usuário', async () => {
    const email = emailUnico('registrar')
    const resposta = await request(app)
      .post('/api/v1/auth/registrar')
      .send({ nome: 'Novo Usuário', email, senha: SENHA, profissao: 'Engenharia Civil' })

    expect(resposta.status).toBe(201)
    expect(resposta.body).toHaveProperty('token')
    expect(resposta.body.usuario).toMatchObject({
      nome: 'Novo Usuário',
      email,
      profissao: 'Engenharia Civil',
      papel: 'ENGENHEIRO',
      plano: 'FREE',
    })
    expect(resposta.body.usuario).not.toHaveProperty('senha_hash')
  })

  it('rejeita e-mail duplicado com 409', async () => {
    const email = emailUnico('duplicado')
    await request(app)
      .post('/api/v1/auth/registrar')
      .send({ nome: 'Usuário 1', email, senha: SENHA, profissao: 'Engenharia Civil' })

    const resposta = await request(app)
      .post('/api/v1/auth/registrar')
      .send({ nome: 'Usuário 2', email, senha: SENHA, profissao: 'Arquitetura' })

    expect(resposta.status).toBe(409)
    expect(resposta.body.erro.codigo).toBe('CONFLITO')
  })

  it('valida entrada obrigatória (400)', async () => {
    const resposta = await request(app)
      .post('/api/v1/auth/registrar')
      .send({ nome: '', email: 'invalido', senha: '123', profissao: '' })

    expect(resposta.status).toBe(400)
    expect(resposta.body.erro.codigo).toBe('VALIDACAO_INVALIDA')
  })
})

describe('POST /api/v1/auth/login', () => {
  const email = emailUnico('login')

  beforeAll(async () => {
    await criarUsuarioDireto({ email, senha: SENHA })
  })

  it('autentica e devolve token', async () => {
    const resposta = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, senha: SENHA })

    expect(resposta.status).toBe(200)
    expect(resposta.body).toHaveProperty('token')
    expect(resposta.body.usuario.email).toBe(email)
  })

  it('rejeita senha incorreta com 401', async () => {
    const resposta = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, senha: 'SenhaErrada@123' })

    expect(resposta.status).toBe(401)
    expect(resposta.body.erro.codigo).toBe('NAO_AUTENTICADO')
  })

  it('rejeita e-mail inexistente com 401 (não revela existência)', async () => {
    const resposta = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'naoexiste@exemplo.com.br', senha: SENHA })

    expect(resposta.status).toBe(401)
    expect(resposta.body.erro.codigo).toBe('NAO_AUTENTICADO')
  })
})

describe('GET /api/v1/auth/me', () => {
  let token: string
  let usuarioId: string

  beforeAll(async () => {
    const email = emailUnico('me')
    const resp = await request(app)
      .post('/api/v1/auth/registrar')
      .send({ nome: 'Para Me', email, senha: SENHA, profissao: 'Engenharia Civil' })
    token = resp.body.token
    usuarioId = resp.body.usuario.id
  })

  it('exige token (401 sem header)', async () => {
    const resposta = await request(app).get('/api/v1/auth/me')
    expect(resposta.status).toBe(401)
    expect(resposta.body.erro.codigo).toBe('NAO_AUTENTICADO')
  })

  it('rejeita token malformado (401)', async () => {
    const resposta = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer token-invalido')
    expect(resposta.status).toBe(401)
  })

  it('retorna usuário autenticado (200)', async () => {
    const resposta = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)

    expect(resposta.status).toBe(200)
    expect(resposta.body.usuario).toMatchObject({
      id: usuarioId,
      email: expect.any(String),
      papel: 'ENGENHEIRO',
      plano: 'FREE',
    })
    expect(resposta.body.usuario).not.toHaveProperty('senha_hash')
  })

  it('token de usuário deletado → 401', async () => {
    const email = emailUnico('deletado')
    const resp = await request(app)
      .post('/api/v1/auth/registrar')
      .send({ nome: 'Deletado', email, senha: SENHA, profissao: 'Engenharia Civil' })
    const tokenDel = resp.body.token
    await prisma.usuario.delete({ where: { email } })

    const resposta = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenDel}`)

    expect(resposta.status).toBe(401)
    expect(resposta.body.erro.codigo).toBe('NAO_AUTENTICADO')
  })
})

describe('PUT /api/v1/auth/me', () => {
  let token: string
  let email: string

  beforeAll(async () => {
    email = emailUnico('atualizar')
    const resp = await request(app)
      .post('/api/v1/auth/registrar')
      .send({ nome: 'Original', email, senha: SENHA, profissao: 'Engenharia Civil' })
    token = resp.body.token
  })

  it('atualiza nome e profissão', async () => {
    const resposta = await request(app)
      .put('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Nome Atualizado', profissao: 'Arquitetura e Urbanismo' })

    expect(resposta.status).toBe(200)
    expect(resposta.body.usuario.nome).toBe('Nome Atualizado')
    expect(resposta.body.usuario.profissao).toBe('Arquitetura e Urbanismo')
  })

  it('não altera papel nem plano (campos extras são ignorados)', async () => {
    await request(app)
      .put('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Nome', profissao: 'Prof', papel: 'ADMIN', plano: 'PRO' })

    const usuario = await prisma.usuario.findUnique({ where: { email } })
    expect(usuario?.papel).toBe('ENGENHEIRO')
    expect(usuario?.plano).toBe('FREE')
  })

  it('rejeita body vazio (400)', async () => {
    const resposta = await request(app)
      .put('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({})

    expect(resposta.status).toBe(400)
    expect(resposta.body.erro.codigo).toBe('VALIDACAO_INVALIDA')
  })
})