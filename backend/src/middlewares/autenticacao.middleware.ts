/** Valida o JWT e anexa o usuário autenticado à requisição. */

import type { RequestHandler } from 'express'
import { verificarToken } from '../utils/jwt'
import { usuarioRepository, paraPublico } from '../repositories/usuario.repository'
import { UnauthorizedError, ForbiddenError } from '../errors'
import type { Papel } from '../generated/prisma/client'

export const autenticar: RequestHandler = async (req, _res, next) => {
  try {
    const cabecalho = req.headers.authorization
    if (!cabecalho || !cabecalho.startsWith('Bearer ')) {
      throw new UnauthorizedError()
    }

    const token = cabecalho.slice('Bearer '.length).trim()
    if (!token) throw new UnauthorizedError()

    const { sub, versao } = verificarToken(token)
    const usuario = await usuarioRepository.buscarPorId(sub)
    if (!usuario) throw new UnauthorizedError('Sessão inválida. Faça login novamente.')
    if (!usuario.ativo) throw new UnauthorizedError('Esta conta está desativada. Fale com o administrador.')
    if (usuario.token_version !== versao) {
      throw new UnauthorizedError('Sessão encerrada. Faça login novamente.')
    }

    req.usuario = paraPublico(usuario)
    next()
  } catch (erro) {
    next(erro)
  }
}

/** Exige que o usuário autenticado tenha um dos papéis informados. */
export function exigirPapel(...papeis: Papel[]): RequestHandler {
  return (req, _res, next) => {
    const papel = req.usuario?.papel
    if (!papel) return next(new UnauthorizedError())
    if (!papeis.includes(papel)) {
      return next(new ForbiddenError('Seu perfil não permite esta ação.'))
    }
    return next()
  }
}