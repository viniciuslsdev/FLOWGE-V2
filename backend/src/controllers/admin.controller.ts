/** Converte req/res em chamadas ao service administrativo. */

import type { Request, Response } from 'express'
import { adminService } from '../services/admin.service'
import { param } from '../utils/param'
import { z } from 'zod'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('Requisição sem usuário autenticado.')
  return u
}

export class AdminController {
  async resumo(_req: Request, res: Response): Promise<void> {
    const resumo = await adminService.resumo()
    res.status(200).json(resumo)
  }

  async listarUsuarios(req: Request, res: Response): Promise<void> {
    const busca = typeof req.query.busca === 'string' ? req.query.busca : undefined
    const papel = typeof req.query.papel === 'string' ? adminService.validarPapel(req.query.papel) : undefined
    const plano = typeof req.query.plano === 'string' ? adminService.validarPlano(req.query.plano) : undefined
    const usuarios = await adminService.listarUsuarios({ busca, papel, plano })
    res.status(200).json({ usuarios })
  }

  async alterarPapel(req: Request, res: Response): Promise<void> {
    const schema = z.object({ papel: z.enum(['SUPERADMIN', 'ADMIN', 'ENGENHEIRO', 'TECNICO']) })
    const { papel } = schema.parse(req.body)
    const usuarioAtualizado = await adminService.alterarPapel(param(req, 'id'), papel)
    res.status(200).json({ usuario: usuarioAtualizado })
  }

  async alterarPlano(req: Request, res: Response): Promise<void> {
    const schema = z.object({ plano: z.enum(['FREE', 'PRO']) })
    const { plano } = schema.parse(req.body)
    const usuarioAtualizado = await adminService.alterarPlano(param(req, 'id'), plano)
    res.status(200).json({ usuario: usuarioAtualizado })
  }
}

export const adminController = new AdminController()
