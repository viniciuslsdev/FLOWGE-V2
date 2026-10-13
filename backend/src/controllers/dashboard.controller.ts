/** Converte req/res em chamadas ao service de dashboard. */

import type { Request, Response } from 'express'
import { dashboardService } from '../services/dashboard.service'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('Requisição sem usuário autenticado.')
  return u
}

export class DashboardController {
  async resumo(req: Request, res: Response): Promise<void> {
    const opcoes: { obras?: number; tarefas?: number; atividades?: number } = {}
    if (typeof req.query.obras === 'string') opcoes.obras = Number(req.query.obras)
    if (typeof req.query.tarefas === 'string') opcoes.tarefas = Number(req.query.tarefas)
    if (typeof req.query.atividades === 'string') opcoes.atividades = Number(req.query.atividades)

    const resultado = await dashboardService.resumo(usuario(req), opcoes)
    res.status(200).json(resultado)
  }
}

export const dashboardController = new DashboardController()