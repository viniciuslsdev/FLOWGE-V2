/** Converte req/res em chamadas ao service de lançamentos financeiros. */

import type { Request, Response } from 'express'
import { lancamentoService } from '../services/lancamento.service'
import { param } from '../utils/param'
import { atualizarLancamentoSchema, criarLancamentoSchema } from '../dtos/lancamento.dto'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('Requisição sem usuário autenticado.')
  return u
}

export class LancamentoController {
  async criar(req: Request, res: Response): Promise<void> {
    const dados = criarLancamentoSchema.parse(req.body)
    const lancamento = await lancamentoService.criar(usuario(req), dados)
    res.status(201).json({ lancamento })
  }

  async listarPorObra(req: Request, res: Response): Promise<void> {
    const lancamentos = await lancamentoService.listarPorObra(usuario(req), param(req, 'obraId'))
    res.status(200).json({ lancamentos })
  }

  async atualizar(req: Request, res: Response): Promise<void> {
    const dados = atualizarLancamentoSchema.parse(req.body)
    const lancamento = await lancamentoService.atualizar(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ lancamento })
  }

  async excluir(req: Request, res: Response): Promise<void> {
    await lancamentoService.excluir(usuario(req), param(req, 'id'))
    res.status(204).send()
  }
}

export const lancamentoController = new LancamentoController()