/** Limites de requisição e proteções HTTP transversais. */

import type { RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../config/env'

const emTestes = () => env.NODE_ENV === 'test'

function respostaLimite(mensagem: string) {
  return {
    erro: {
      codigo: 'MUITAS_TENTATIVAS',
      mensagem,
    },
  }
}

export const limitadorGlobal = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  skip: emTestes,
  message: respostaLimite('Muitas requisições. Aguarde alguns minutos e tente novamente.'),
})

export const limitadorLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: emTestes,
  message: respostaLimite('Muitas tentativas de login. Aguarde 15 minutos e tente novamente.'),
})

export const limitadorRegistro = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: emTestes,
  message: respostaLimite('Muitas contas criadas a partir deste endereço. Tente novamente mais tarde.'),
})

export const limitadorUpload = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: emTestes,
  message: respostaLimite('Limite de envios de arquivos atingido. Tente novamente mais tarde.'),
})

export const cabecalhosSeguranca: RequestHandler = (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  next()
}
