import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { corsOrigins } from './config/env'
import { apiRouter } from './routes'
import { errorHandler, naoEncontrado } from './middlewares/error.middleware'

export function criarApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  )
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true, limit: '1mb' }))

  app.get('/', (_req, res) => {
    res.json({
      servico: 'FlowGE API',
      versao: 'v1',
      saude: '/api/v1/saude',
    })
  })

  app.use('/api/v1', apiRouter)

  app.use(naoEncontrado)
  app.use(errorHandler)

  return app
}

export const app = criarApp()
