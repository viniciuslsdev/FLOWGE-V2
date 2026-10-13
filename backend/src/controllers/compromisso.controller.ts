import type { Request, Response } from 'express'
import { compromissoService } from '../services/compromisso.service'
import { param } from '../utils/param'
import { criarCompromissoSchema } from '../dtos/compromisso.dto'

function usuario(req: Request) { const u=req.usuario; if(!u) throw new Error('sem usuário'); return u }

export class CompromissoController {
  async criar(req: Request, res: Response) { res.status(201).json({ compromisso: await compromissoService.criar(usuario(req), criarCompromissoSchema.parse(req.body)) }) }
  async listar(req: Request, res: Response) {
    if (typeof req.query.obraId === 'string') {
      res.status(200).json({ compromissos: await compromissoService.listarPorObra(usuario(req), req.query.obraId) })
    } else {
      const inicio = typeof req.query.inicio === 'string' ? req.query.inicio : new Date(Date.now()-30*86400000).toISOString()
      const fim = typeof req.query.fim === 'string' ? req.query.fim : new Date(Date.now()+30*86400000).toISOString()
      res.status(200).json({ compromissos: await compromissoService.listarEntre(usuario(req), inicio, fim) })
    }
  }
  async excluir(req: Request, res: Response) { await compromissoService.excluir(usuario(req), param(req,'id')); res.status(204).send() }
}
export const compromissoController = new CompromissoController()
