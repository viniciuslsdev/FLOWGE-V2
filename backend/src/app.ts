import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import hpp from 'hpp'
import { randomUUID } from 'node:crypto'
import { corsOrigins, env } from './config/env'
import { apiRouter } from './routes'
import { errorHandler, naoEncontrado } from './middlewares/error.middleware'
import {
  cabecalhosSeguranca,
  limitadorGlobal,
  limitadorLogin,
  limitadorRegistro,
} from './middlewares/seguranca.middleware'
import { ForbiddenError } from './errors'

export function criarApp() {
  const app = express()

  app.set('trust proxy', 1)
  app.disable('x-powered-by')

  app.use((_req, res, next) => {
    res.setHeader('X-Request-Id', randomUUID())
    next()
  })

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          scriptSrc: ["'none'"],
          styleSrc: ["'none'"],
          imgSrc: ["'none'"],
          connectSrc: ["'none'"],
          fontSrc: ["'none'"],
          manifestSrc: ["'none'"],
          mediaSrc: ["'none'"],
          workerSrc: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      referrerPolicy: { policy: 'no-referrer' },
      hsts:
        env.NODE_ENV === 'production'
          ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
          : false,
    }),
  )

  app.use(cabecalhosSeguranca)

  app.use(
    cors({
      origin(origem, callback) {
        if (!origem || corsOrigins.includes(origem)) {
          callback(null, true)
          return
        }
        callback(new ForbiddenError('Origem não autorizada.'))
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type'],
      exposedHeaders: ['Content-Disposition', 'X-Request-Id', 'RateLimit', 'RateLimit-Policy'],
      maxAge: 600,
      optionsSuccessStatus: 204,
    }),
  )

  app.use(limitadorGlobal)
  app.use(express.json({ limit: '512kb', strict: true }))
  app.use(express.urlencoded({ extended: false, limit: '512kb' }))
  app.use(hpp())

  app.use('/api/v1/auth/login', limitadorLogin)
  app.use('/api/v1/auth/registrar', limitadorRegistro)

  app.get('/', (_req, res) => {
    res.redirect(302, env.SITE_URL)
  })

  app.use('/api/v1', apiRouter)

  app.use(naoEncontrado)
  app.use(errorHandler)

  return app
}

export const app = criarApp()
