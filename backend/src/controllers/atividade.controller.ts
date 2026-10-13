/** Converte req/res em chamadas ao service de atividades. */

import type { Request, Response } from 'express'
import { atividadeService } from '../services/atividade.service'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('Requisição sem usuário autenticado.')
  return u
}

export class AtividadeController {
  async listar(req: Request, res: Response): Promise<void> {
    const filtro: { obraId?: string; limite?: number } = {}
    if (typeof req.query.obraId === 'string') filtro.obraId = req.query.obraId
    if (typeof req.query.limite === 'string') filtro.limite = Number(req.query.limite)

    const atividades = await atividadeService.listar(usuario(req), filtro)
    res.status(200).json({ atividades })
  }
}

export const atividadeController = new AtividadeController()