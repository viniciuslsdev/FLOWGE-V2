import request from 'supertest'
import { app } from '../src/app'

describe('GET /api/v1/saude', () => {
  it('responde 200 com { ok: true }', async () => {
    const resposta = await request(app).get('/api/v1/saude')

    expect(resposta.status).toBe(200)
    expect(resposta.body).toEqual({ ok: true })
  })

  it('não expõe cabeçalho X-Powered-By', async () => {
    const resposta = await request(app).get('/api/v1/saude')

    expect(resposta.headers['x-powered-by']).toBeUndefined()
  })

  it('retorna 404 no formato padrão para rota inexistente', async () => {
    const resposta = await request(app).get('/api/v1/rota-que-nao-existe')

    expect(resposta.status).toBe(404)
    expect(resposta.body).toEqual({
      erro: {
        codigo: 'NAO_ENCONTRADO',
        mensagem: 'Rota não encontrada.',
      },
    })
  })
})
