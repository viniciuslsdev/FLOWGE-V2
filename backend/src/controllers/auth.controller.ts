/** Converte req/res em chamadas ao service. Não contém regra de negócio. */

import type { Request, Response } from 'express'
import { authService } from '../services/auth.service'
import {
  alterarSenhaSchema,
  atualizarPerfilSchema,
  loginSchema,
  preferenciasSchema,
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

  async preferencias(req: Request, res: Response): Promise<void> {
    const preferencias = await authService.obterPreferencias(usuarioId(req))
    res.status(200).json({ preferencias })
  }

  async atualizarPreferencias(req: Request, res: Response): Promise<void> {
    const dados = preferenciasSchema.parse(req.body?.preferencias ?? req.body)
    const preferencias = await authService.atualizarPreferencias(usuarioId(req), dados)
    res.status(200).json({ preferencias })
  }

  async alterarSenha(req: Request, res: Response): Promise<void> {
    const dados = alterarSenhaSchema.parse(req.body)
    await authService.alterarSenha(usuarioId(req), dados)
    res.status(204).send()
  }

  async atualizarMe(req: Request, res: Response): Promise<void> {
    const dados = atualizarPerfilSchema.parse(req.body)
    const usuario = await authService.atualizarPerfil(usuarioId(req), dados)
    res.status(200).json({ usuario })
  }
}

export const authController = new AuthController()