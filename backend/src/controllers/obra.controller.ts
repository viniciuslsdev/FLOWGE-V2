/** Converte req/res em chamadas ao service de obras. */

import type { Request, Response } from 'express'
import { obraService } from '../services/obra.service'
import { param } from '../utils/param'
import {
  atualizarEtapaSchema,
  atualizarObraSchema,
  criarEtapaSchema,
  criarMembroSchema,
  criarObraSchema,
} from '../dtos/obra.dto'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('Requisição sem usuário autenticado.')
  return u
}

export class ObraController {
  async criar(req: Request, res: Response): Promise<void> {
    const dados = criarObraSchema.parse(req.body)
    const obra = await obraService.criar(usuario(req), dados)
    res.status(201).json({ obra })
  }

  async listar(req: Request, res: Response): Promise<void> {
    const busca = typeof req.query.busca === 'string' ? req.query.busca : undefined
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const obras = await obraService.listar(usuario(req), { busca, status })
    res.status(200).json({ obras })
  }

  async buscarPorId(req: Request, res: Response): Promise<void> {
    const obra = await obraService.buscarPorId(usuario(req), param(req, 'id'))
    res.status(200).json({ obra })
  }

  async atualizar(req: Request, res: Response): Promise<void> {
    const dados = atualizarObraSchema.parse(req.body)
    const obra = await obraService.atualizar(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ obra })
  }

  async excluir(req: Request, res: Response): Promise<void> {
    await obraService.excluir(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  async resumo(req: Request, res: Response): Promise<void> {
    const resultado = await obraService.resumo(usuario(req), param(req, 'id'))
    res.status(200).json(resultado)
  }

  async criarEtapa(req: Request, res: Response): Promise<void> {
    const dados = criarEtapaSchema.parse(req.body)
    const etapa = await obraService.criarEtapa(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ etapa })
  }

  async listarEtapas(req: Request, res: Response): Promise<void> {
    const etapas = await obraService.listarEtapas(usuario(req), param(req, 'id'))
    res.status(200).json({ etapas })
  }

  async atualizarEtapa(req: Request, res: Response): Promise<void> {
    const dados = atualizarEtapaSchema.parse(req.body)
    const etapa = await obraService.atualizarEtapa(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ etapa })
  }

  async excluirEtapa(req: Request, res: Response): Promise<void> {
    await obraService.excluirEtapa(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  async adicionarMembro(req: Request, res: Response): Promise<void> {
    const dados = criarMembroSchema.parse(req.body)
    const membro = await obraService.adicionarMembro(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ membro })
  }

  async listarMembros(req: Request, res: Response): Promise<void> {
    const membros = await obraService.listarMembros(usuario(req), param(req, 'id'))
    res.status(200).json({ membros })
  }

  async removerMembro(req: Request, res: Response): Promise<void> {
    await obraService.removerMembro(usuario(req), param(req, 'id'), param(req, 'usuarioId'))
    res.status(204).send()
  }
}

export const obraController = new ObraController()