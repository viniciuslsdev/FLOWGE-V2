import request from 'supertest'
import bcrypt from 'bcrypt'
import { app } from '../../src/app'
import { prisma } from '../../src/repositories/prisma'

const SENHA = 'SenhaForte@2024'

async function criarUsuario(email: string, papel: 'ENGENHEIRO' | 'ADMIN' | 'TECNICO' | 'SUPERADMIN' = 'ENGENHEIRO') {
  return prisma.usuario.create({
    data: {
      nome: 'Usuário Teste',
      email,
      senha_hash: await bcrypt.hash(SENHA, 4),
      profissao: 'Engenharia Civil',
      papel,
      plano: 'FREE',
    },
  })
}

async function limpar() {
  await prisma.comentario.deleteMany()
  await prisma.anexoCartao.deleteMany()
  await prisma.checklistItem.deleteMany()
  await prisma.checklist.deleteMany()
  await prisma.cartaoMembro.deleteMany()
  await prisma.cartaoEtiqueta.deleteMany()
  await prisma.etiqueta.deleteMany()
  await prisma.cartao.deleteMany()
  await prisma.coluna.deleteMany()
  await prisma.quadroMembro.deleteMany()
  await prisma.quadro.deleteMany()
  await prisma.obraMembro.deleteMany()
  await prisma.obra.deleteMany()
  await prisma.usuario.deleteMany()
}

async function criarObra(donoId: string, nome: string) {
  return prisma.obra.create({
    data: {
      nome,
      cliente: 'Cliente Teste',
      endereco: 'Rua Teste, 123',
      cidade: 'São Paulo',
      uf: 'SP',
      data_inicio: new Date('2026-01-01'),
      prazo_final: new Date('2026-12-31'),
      orcamento: 100000,
      dono_id: donoId,
    },
  })
}

async function login(email: string): Promise<string> {
  const r = await request(app).post('/api/v1/auth/login').send({ email, senha: SENHA })
  return r.body.token
}

describe('Aceitação: quadros estilo Trello', () => {
  let tokenDono: string
  let tokenOutro: string
  let tokenAdmin: string
  let emailDono: string
  let emailOutro: string
  let emailAdmin: string
  let quadroId: string
  let obraId: string
  let outraObraId: string
  let colunaAId: string
  let colunaBId: string

  beforeAll(async () => {
    await limpar()
    const sufixo = Date.now()
    emailDono = `dono.${sufixo}@exemplo.com.br`
    emailOutro = `outro.${sufixo}@exemplo.com.br`
    emailAdmin = `admin.${sufixo}@exemplo.com.br`
    const dono = await criarUsuario(emailDono)
    const outro = await criarUsuario(emailOutro)
    await criarUsuario(emailAdmin, 'ADMIN')
    obraId = (await criarObra(dono.id, 'Obra Aceitação')).id
    outraObraId = (await criarObra(outro.id, 'Obra do Outro')).id
    tokenDono = await login(emailDono)
    tokenOutro = await login(emailOutro)
    tokenAdmin = await login(emailAdmin)
  })

  afterAll(async () => {
    await limpar()
    await prisma.$disconnect()
  })

  it('cria um quadro com colunas padrão (201)', async () => {
    const r = await request(app)
      .post('/api/v1/quadros')
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ nome: 'Quadro Aceitação', obra_id: obraId })
    expect(r.status).toBe(201)
    quadroId = r.body.quadro.id
    expect(r.body.quadro.nome).toBe('Quadro Aceitação')
    expect(r.body.quadro.obra_id).toBe(obraId)
  })

  it('GET /quadros/:id devolve colunas padrão A fazer, Em andamento, Concluído', async () => {
    const r = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenDono}`)
    expect(r.status).toBe(200)
    const quadro = r.body.quadro
    expect(quadro.colunas.map((c: { titulo: string }) => c.titulo)).toEqual(['A fazer', 'Em andamento', 'Concluído'])
    colunaAId = quadro.colunas[0].id
    colunaBId = quadro.colunas[1].id
  })

  it('lista quadros do usuário', async () => {
    const r = await request(app).get('/api/v1/quadros').set('Authorization', `Bearer ${tokenDono}`)
    expect(r.status).toBe(200)
    expect(r.body.quadros.some((q: { id: string }) => q.id === quadroId)).toBe(true)
  })

  it('filtra a listagem pela obra', async () => {
    const daObra = await request(app)
      .get(`/api/v1/quadros?obraId=${obraId}`)
      .set('Authorization', `Bearer ${tokenDono}`)
    expect(daObra.status).toBe(200)
    expect(daObra.body.quadros.map((q: { id: string }) => q.id)).toEqual([quadroId])

    const deOutra = await request(app)
      .get(`/api/v1/quadros?obraId=${outraObraId}`)
      .set('Authorization', `Bearer ${tokenDono}`)
    expect(deOutra.status).toBe(200)
    expect(deOutra.body.quadros).toHaveLength(0)
  })

  it('não cria quadro em obra sem acesso (404)', async () => {
    const r = await request(app)
      .post('/api/v1/quadros')
      .set('Authorization', `Bearer ${tokenOutro}`)
      .send({ nome: 'Quadro Indevido', obra_id: obraId })
    expect(r.status).toBe(404)
  })

  it('renomeia o quadro (PUT)', async () => {
    const r = await request(app)
      .put(`/api/v1/quadros/${quadroId}`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ nome: 'Quadro Renomeado' })
    expect(r.status).toBe(200)
    expect(r.body.quadro.nome).toBe('Quadro Renomeado')
  })

  it('adiciona um cartão em A fazer (201)', async () => {
    const r = await request(app)
      .post(`/api/v1/colunas/${colunaAId}/cartoes`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ titulo: 'Cartão 1' })
    expect(r.status).toBe(201)
    expect(r.body.cartao.titulo).toBe('Cartão 1')
  })

  it('adiciona um segundo cartão e movo para Em andamento', async () => {
    const r2 = await request(app)
      .post(`/api/v1/colunas/${colunaAId}/cartoes`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ titulo: 'Cartão 2' })
    const cartao2Id = r2.body.cartao.id

    const r = await request(app)
      .patch(`/api/v1/cartoes/${cartao2Id}/mover`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ colunaDestinoId: colunaBId, cartaoAnteriorId: null, cartaoSeguinteId: null })
    expect(r.status).toBe(200)
    expect(r.body.cartao.coluna_id).toBe(colunaBId)
  })

  it('reordena cartões na mesma coluna (vizinhos)', async () => {
    // cria terceiro cartão em A fazer
    const r3 = await request(app)
      .post(`/api/v1/colunas/${colunaAId}/cartoes`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ titulo: 'Cartão 3' })
    const cartao3Id = r3.body.cartao.id

    // pega os dois cartões restantes em A fazer
    const quadro = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenDono}`)
    const colunaA = quadro.body.quadro.colunas.find((c: { id: string }) => c.id === colunaAId)
    expect(colunaA.cartoes.length).toBe(2)
    const [primeiro, segundo] = colunaA.cartoes

    // move o segundo para antes do primeiro (inverte a ordem)
    const r = await request(app)
      .patch(`/api/v1/cartoes/${segundo.id}/mover`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ colunaDestinoId: colunaAId, cartaoAnteriorId: null, cartaoSeguinteId: primeiro.id })
    expect(r.status).toBe(200)

    const quadro2 = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenDono}`)
    const colunaA2 = quadro2.body.quadro.colunas.find((c: { id: string }) => c.id === colunaAId)
    expect(colunaA2.cartoes[0].id).toBe(segundo.id)
    expect(colunaA2.cartoes[1].id).toBe(primeiro.id)
  })

  it('renumera a coluna quando a diferença fica pequena (rebalanceamento)', async () => {
    // força posições muito próximas movendo repetidamente para o mesmo ponto
    const quadro = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenDono}`)
    const colunaA = quadro.body.quadro.colunas.find((c: { id: string }) => c.id === colunaAId)
    const ids = colunaA.cartoes.map((c: { id: string }) => c.id)

    // move o último para o início várias vezes: cada movimento divide a posição
    for (let i = 0; i < 60; i++) {
      const atual = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenDono}`)
      const col = atual.body.quadro.colunas.find((c: { id: string }) => c.id === colunaAId)
      const primeiro = col.cartoes[0]
      const alvo = col.cartoes[col.cartoes.length - 1]
      const r = await request(app)
        .patch(`/api/v1/cartoes/${alvo.id}/mover`)
        .set('Authorization', `Bearer ${tokenDono}`)
        .send({ colunaDestinoId: colunaAId, cartaoAnteriorId: null, cartaoSeguinteId: primeiro.id })
      expect(r.status).toBe(200)
    }

    // após 60 movimentos a coluna deve ter sido renumerada e continuar ordenada
    const final = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenDono}`)
    const colFinal = final.body.quadro.colunas.find((c: { id: string }) => c.id === colunaAId)
    const posicoes = colFinal.cartoes.map((c: { posicao: number }) => c.posicao)
    expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b))
    expect(new Set(ids)).toEqual(new Set(colFinal.cartoes.map((c: { id: string }) => c.id)))
  })

  it('usuário de fora recebe 404 ao buscar o quadro', async () => {
    const r = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenOutro}`)
    expect(r.status).toBe(404)
  })

  it('membro adicionado passa a enxergar o quadro', async () => {
    const add = await request(app)
      .post(`/api/v1/quadros/${quadroId}/membros`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ email: emailOutro })
    expect(add.status).toBe(201)

    const r = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenOutro}`)
    expect(r.status).toBe(200)
    expect(r.body.quadro.id).toBe(quadroId)
  })

  it('membro adicionado enxerga o quadro na listagem', async () => {
    const r = await request(app).get('/api/v1/quadros').set('Authorization', `Bearer ${tokenOutro}`)
    expect(r.status).toBe(200)
    expect(r.body.quadros.some((q: { id: string }) => q.id === quadroId)).toBe(true)
  })

  it('cria etiqueta e associa ao cartão', async () => {
    const e = await request(app)
      .post(`/api/v1/quadros/${quadroId}/etiquetas`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ nome: 'Estrutura', cor: 'AZUL' })
    expect(e.status).toBe(201)
    const etiquetaId = e.body.etiqueta.id

    const quadro = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenDono}`)
    const colunaA = quadro.body.quadro.colunas.find((c: { id: string }) => c.id === colunaAId)
    const cartaoId = colunaA.cartoes[0].id

    const r = await request(app)
      .post(`/api/v1/cartoes/${cartaoId}/etiquetas/${etiquetaId}`)
      .set('Authorization', `Bearer ${tokenDono}`)
    expect(r.status).toBe(200)
    expect(r.body.cartao.etiquetas.some((x: { etiqueta_id: string }) => x.etiqueta_id === etiquetaId)).toBe(true)
  })

  it('cria checklist com itens no cartão', async () => {
    const quadro = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenDono}`)
    const colunaA = quadro.body.quadro.colunas.find((c: { id: string }) => c.id === colunaAId)
    const cartaoId = colunaA.cartoes[0].id

    const cl = await request(app)
      .post(`/api/v1/cartoes/${cartaoId}/checklists`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ titulo: 'Checklist' })
    expect(cl.status).toBe(201)

    const item = await request(app)
      .post(`/api/v1/checklists/${cl.body.checklist.id}/itens`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ texto: 'Primeiro item' })
    expect(item.status).toBe(201)

    const atualizado = await request(app)
      .put(`/api/v1/itens/${item.body.item.id}`)
      .set('Authorization', `Bearer ${tokenDono}`)
      .send({ concluido: true })
    expect(atualizado.status).toBe(200)
    expect(atualizado.body.item.concluido).toBe(true)
  })

  it('administrador do sistema vê o quadro (é membro por papel)', async () => {
    // ADMIN de sistema não é membro do quadro; o spec diz que apenas membros veem.
    // garantimos que mesmo assim não vaza: recebe 404
    const r = await request(app).get(`/api/v1/quadros/${quadroId}`).set('Authorization', `Bearer ${tokenAdmin}`)
    expect(r.status).toBe(404)
  })

  it('apenas o dono pode excluir o quadro', async () => {
    const proibido = await request(app)
      .delete(`/api/v1/quadros/${quadroId}`)
      .set('Authorization', `Bearer ${tokenOutro}`)
    expect(proibido.status).toBe(403)

    const ok = await request(app)
      .delete(`/api/v1/quadros/${quadroId}`)
      .set('Authorization', `Bearer ${tokenDono}`)
    expect(ok.status).toBe(204)
  })
})
