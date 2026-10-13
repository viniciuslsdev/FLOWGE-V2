/** Emissão e verificação dos tokens JWT da sessão. */

import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import { UnauthorizedError } from '../errors'

export interface CargaJwt {
  sub: string
}

export function gerarToken(usuario: { id: string }): string {
  return jwt.sign({ sub: usuario.id }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions)
}

export function verificarToken(token: string): CargaJwt {
  try {
    const carga = jwt.verify(token, env.JWT_SECRET)
    if (typeof carga === 'string' || typeof carga.sub !== 'string' || !carga.sub) {
      throw new UnauthorizedError('Token inválido.')
    }
    return { sub: carga.sub }
  } catch (erro) {
    if (erro instanceof UnauthorizedError) throw erro
    throw new UnauthorizedError('Token inválido ou expirado.')
  }
}