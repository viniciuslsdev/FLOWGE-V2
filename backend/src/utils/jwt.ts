/** Emissão e verificação dos tokens JWT da sessão. */

import jwt from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import { env } from '../config/env'
import { UnauthorizedError } from '../errors'

export interface CargaJwt {
  sub: string
  versao: number
}

const ALGORITMO = 'HS256' as const

export function gerarToken(usuario: { id: string; token_version: number }): string {
  return jwt.sign({ sub: usuario.id, versao: usuario.token_version }, env.JWT_SECRET, {
    algorithm: ALGORITMO,
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    jwtid: randomUUID(),
  })
}

export function verificarToken(token: string): CargaJwt {
  try {
    const carga = jwt.verify(token, env.JWT_SECRET, {
      algorithms: [ALGORITMO],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      clockTolerance: 5,
      complete: false,
    })

    if (
      typeof carga === 'string' ||
      typeof carga.sub !== 'string' ||
      !carga.sub ||
      typeof carga.versao !== 'number' ||
      !Number.isInteger(carga.versao)
    ) {
      throw new UnauthorizedError('Token inválido.')
    }

    return { sub: carga.sub, versao: carga.versao }
  } catch (erro) {
    if (erro instanceof UnauthorizedError) throw erro
    throw new UnauthorizedError('Token inválido ou expirado.')
  }
}
