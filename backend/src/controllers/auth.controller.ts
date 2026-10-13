/** Converte req/res em chamadas ao service. Não contém regra de negócio. */

import type { Request, Response } from 'express'
import { authService } from '../services/auth.service'
import {
  atualizarPerfilSchema,
  loginSchema,
  registrarSchema,
} from '../dtos/auth.dto'

function usuarioId(req: Request): string {
  const id = req.usuario?.id
  if (!id) throw new Error('Requisição sem usuário autenticado.')
  return id
}

export class AuthController {
  async registrar(req: Request, res: Response): Promise<void> {
    const dados = registrarSchema.parse(req.body)
    const sessao = await authService.registrar(dados)
    res.status(201).json(sessao)
  }

  async login(req: Request, res: Response): Promise<void> {
    const dados = loginSchema.parse(req.body)
    const sessao = await authService.login(dados)
    res.status(200).json(sessao)
  }

  async me(req: Request, res: Response): Promise<void> {
    const usuario = await authService.obterSessao(usuarioId(req))
    res.status(200).json({ usuario })
  }

  async atualizarMe(req: Request, res: Response): Promise<void> {
    const dados = atualizarPerfilSchema.parse(req.body)
    const usuario = await authService.atualizarPerfil(usuarioId(req), dados)
    res.status(200).json({ usuario })
  }
}

export const authController = new AuthController()