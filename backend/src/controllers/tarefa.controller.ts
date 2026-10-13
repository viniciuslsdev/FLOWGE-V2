/** Converte req/res em chamadas ao service de tarefas. */

import type { Request, Response } from 'express'
import { tarefaService } from '../services/tarefa.service'
import { param } from '../utils/param'
import { atualizarTarefaSchema, criarTarefaSchema, moverStatusSchema } from '../dtos/tarefa.dto'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('Requisição sem usuário autenticado.')
  return u
}

export class TarefaController {
  async criar(req: Request, res: Response): Promise<void> {
    const dados = criarTarefaSchema.parse(req.body)
    const tarefa = await tarefaService.criar(usuario(req), dados)
    res.status(201).json({ tarefa })
  }

  async listar(req: Request, res: Response): Promise<void> {
    const filtro: Record<string, unknown> = {}
    if (typeof req.query.obraId === 'string') filtro.obraId = req.query.obraId
    if (typeof req.query.responsavelId === 'string') filtro.responsavelId = req.query.responsavelId
    if (typeof req.query.status === 'string') filtro.status = req.query.status
    if (typeof req.query.prioridade === 'string') filtro.prioridade = req.query.prioridade
    if (req.query.atrasadas === 'true') filtro.atrasadas = true
    if (typeof req.query.busca === 'string') filtro.busca = req.query.busca
    if (typeof req.query.pagina === 'string') filtro.pagina = Number(req.query.pagina)
    if (typeof req.query.limite === 'string') filtro.limite = Number(req.query.limite)

    const resultado = await tarefaService.listar(usuario(req), filtro as never)
    res.status(200).json(resultado)
  }

  async buscarPorId(req: Request, res: Response): Promise<void> {
    const tarefa = await tarefaService.buscarPorId(usuario(req), param(req, 'id'))
    res.status(200).json({ tarefa })
  }

  async atualizar(req: Request, res: Response): Promise<void> {
    const dados = atualizarTarefaSchema.parse(req.body)
    const tarefa = await tarefaService.atualizar(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ tarefa })
  }

  async moverStatus(req: Request, res: Response): Promise<void> {
    const dados = moverStatusSchema.parse(req.body)
    const tarefa = await tarefaService.moverStatus(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ tarefa })
  }

  async excluir(req: Request, res: Response): Promise<void> {
    await tarefaService.excluir(usuario(req), param(req, 'id'))
    res.status(204).send()
  }
}

export const tarefaController = new TarefaController()