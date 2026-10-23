import request from 'supertest'
import bcrypt from 'bcrypt'
import { app } from '../../src/app'
import { prisma } from '../../src/repositories/prisma'

const SENHA = 'SenhaForte@2024'
const SUFIXO = `${Date.now()}.admin`

async function criarUsuario(
  email: string,
  papel: 'ENGENHEIRO' | 'ADMIN' | 'TECNICO' | 'SUPERADMIN' = 'ENGENHEIRO',
) {
  return prisma.usuario.create({
    data: {
      nome: 'Usuário Admin Teste',
      email,
      senha_hash: await bcrypt.hash(SENHA, 4),
      profissao: 'Engenharia Civil',
      papel,
      plano: 'FREE',
    },
  })
}

async function login(email: string, senha = SENHA): Promise<string> {
  const r = await request(app).post('/api/v1/auth/login').send({ email, senha })
  return r.body.token
}

describe('Aceitação: painel administrativo', () => {
  const emailSuper = `super.${SUFIXO}@exemplo.com.br`
  const emailOutro = `outro.${SUFIXO}@exemplo.com.br`
  const emailNovo = `novo.${SUFIXO}@exemplo.com.br`

  let tokenSuper: string
  let idSuper: string
  let idOutro: string
  let idNovo: string

  beforeAll(async () => {
    const superadmin = await criarUsuario(emailSuper, 'SUPERADMIN')
    const outro = await criarUsuario(emailOutro)
    const novo = await criarUsuario(emailNovo, 'TECNICO')
    idSuper = superadmin.id
    idOutro = outro.id
    idNovo = novo.id
    tokenSuper = await login(emailSuper)
  })

  afterAll(async () => {
    await prisma.usuario.deleteMany({
      where: { email: { in: [emailSuper, emailOutro, emailNovo] } },
    })
  })

  it('bloqueia acesso de quem não é SUPERADMIN', async () => {
    const token = await login(emailOutro)
    const r = await request(app)
      .get('/api/v1/admin/resumo')
      .set('Authorization', `Bearer ${token}`)
    expect(r.status).toBe(403)
  })

  it('retorna resumo com totais e distribuições', async () => {
    const r = await request(app)
      .get('/api/v1/admin/resumo')
      .set('Authorization', `Bearer ${tokenSuper}`)

    expect(r.status).toBe(200)
    expect(r.body.totais.usuarios).toBeGreaterThanOrEqual(3)
    expect(r.body.totais.usuariosAtivos).toBeGreaterThanOrEqual(3)
    expect(r.body.porPapel.SUPERADMIN).toBeGreaterThanOrEqual(1)
    expect(Array.isArray(r.body.recentes)).toBe(true)
  })

  it('filtra usuários por busca, papel e status', async () => {
    const busca = await request(app)
      .get(`/api/v1/admin/usuarios?busca=${encodeURIComponent(SUFIXO)}`)
      .set('Authorization', `Bearer ${tokenSuper}`)
    expect(busca.status).toBe(200)
    expect(busca.body.usuarios).toHaveLength(3)

    const tecnicos = await request(app)
      .get('/api/v1/admin/usuarios?papel=TECNICO')
      .set('Authorization', `Bearer ${tokenSuper}`)
    expect(tecnicos.body.usuarios.every((u: { papel: string }) => u.papel === 'TECNICO')).toBe(true)

    const inativos = await request(app)
      .get('/api/v1/admin/usuarios?status=inativo')
      .set('Authorization', `Bearer ${tokenSuper}`)
    expect(inativos.body.usuarios.every((u: { ativo: boolean }) => u.ativo === false)).toBe(true)
  })

  it('altera papel e plano do usuário', async () => {
    const papel = await request(app)
      .patch(`/api/v1/admin/usuarios/${idOutro}/papel`)
      .set('Authorization', `Bearer ${tokenSuper}`)
      .send({ papel: 'ADMIN' })
    expect(papel.status).toBe(200)
    expect(papel.body.usuario.papel).toBe('ADMIN')

    const plano = await request(app)
      .patch(`/api/v1/admin/usuarios/${idOutro}/plano`)
      .set('Authorization', `Bearer ${tokenSuper}`)
      .send({ plano: 'PRO' })
    expect(plano.status).toBe(200)
    expect(plano.body.usuario.plano).toBe('PRO')
  })

  it('desativa a conta e impede login até reativar', async () => {
    const desativar = await request(app)
      .patch(`/api/v1/admin/usuarios/${idNovo}/status`)
      .set('Authorization', `Bearer ${tokenSuper}`)
      .send({ ativo: false })
    expect(desativar.status).toBe(200)
    expect(desativar.body.usuario.ativo).toBe(false)

    const bloqueado = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: emailNovo, senha: SENHA })
    expect(bloqueado.status).toBe(401)

    const reativar = await request(app)
      .patch(`/api/v1/admin/usuarios/${idNovo}/status`)
      .set('Authorization', `Bearer ${tokenSuper}`)
      .send({ ativo: true })
    expect(reativar.status).toBe(200)

    const liberado = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: emailNovo, senha: SENHA })
    expect(liberado.status).toBe(200)
  })

  it('impede o admin de desativar a própria conta', async () => {
    const r = await request(app)
      .patch(`/api/v1/admin/usuarios/${idSuper}/status`)
      .set('Authorization', `Bearer ${tokenSuper}`)
      .send({ ativo: false })
    expect(r.status).toBe(403)
  })

  it('gera senha temporária e permite entrar com ela', async () => {
    const r = await request(app)
      .post(`/api/v1/admin/usuarios/${idNovo}/senha`)
      .set('Authorization', `Bearer ${tokenSuper}`)
    expect(r.status).toBe(200)
    expect(typeof r.body.senha_temporaria).toBe('string')

    const loginNovo = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: emailNovo, senha: r.body.senha_temporaria })
    expect(loginNovo.status).toBe(200)
  })

  it('protege exclusão da própria conta e exclui conta sem vínculos', async () => {
    const propria = await request(app)
      .delete(`/api/v1/admin/usuarios/${idSuper}`)
      .set('Authorization', `Bearer ${tokenSuper}`)
    expect(propria.status).toBe(403)

    const excluir = await request(app)
      .delete(`/api/v1/admin/usuarios/${idNovo}`)
      .set('Authorization', `Bearer ${tokenSuper}`)
    expect(excluir.status).toBe(204)

    const conferir = await prisma.usuario.findUnique({ where: { id: idNovo } })
    expect(conferir).toBeNull()
  })

  it('expõe atividades recentes e saúde do sistema', async () => {
    const atividades = await request(app)
      .get('/api/v1/admin/atividades?limite=10')
      .set('Authorization', `Bearer ${tokenSuper}`)
    expect(atividades.status).toBe(200)
    expect(Array.isArray(atividades.body.atividades)).toBe(true)

    const sistema = await request(app)
      .get('/api/v1/admin/sistema')
      .set('Authorization', `Bearer ${tokenSuper}`)
    expect(sistema.status).toBe(200)
    expect(sistema.body.status).toBe('operacional')
    expect(sistema.body.banco.latencia_ms).toBeGreaterThanOrEqual(0)
  })
})
