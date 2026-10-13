import type { Request, Response } from 'express'
import { quadroService } from '../services/quadro.service'
import { param } from '../utils/param'

function usuario(req: Request) { const u=req.usuario; if(!u) throw new Error('sem usuário'); return u }

export class QuadroController {
  async listar(req: Request, res: Response) { res.status(200).json({ quadros: await quadroService.listar(usuario(req)) }) }
  async criar(req: Request, res: Response) { res.status(201).json({ quadro: await quadroService.criar(usuario(req), req.body) }) }
  async buscar(req: Request, res: Response) { res.status(200).json(await quadroService.buscar(usuario(req), param(req,'id'))) }
  async atualizar(req: Request, res: Response) { res.status(200).json({ quadro: await quadroService.atualizar(usuario(req), param(req,'id'), req.body) }) }
  async excluir(req: Request, res: Response) { await quadroService.excluir(usuario(req), param(req,'id')); res.status(204).send() }

  async criarColuna(req: Request, res: Response) { res.status(201).json({ coluna: await quadroService.criarColuna(usuario(req), param(req,'id'), req.body) }) }
  async atualizarColuna(req: Request, res: Response) { res.status(200).json({ coluna: await quadroService.atualizarColuna(usuario(req), param(req,'id'), req.body) }) }
  async excluirColuna(req: Request, res: Response) { await quadroService.excluirColuna(usuario(req), param(req,'id')); res.status(204).send() }

  async criarCartao(req: Request, res: Response) { res.status(201).json({ cartao: await quadroService.criarCartao(usuario(req), param(req,'id'), req.body) }) }
  async atualizarCartao(req: Request, res: Response) { res.status(200).json({ cartao: await quadroService.atualizarCartao(usuario(req), param(req,'id'), req.body) }) }
  async excluirCartao(req: Request, res: Response) { await quadroService.excluirCartao(usuario(req), param(req,'id')); res.status(204).send() }

  async criarEtiqueta(req: Request, res: Response) { res.status(201).json({ etiqueta: await quadroService.criarEtiqueta(usuario(req), param(req,'id'), req.body) }) }
  async associarEtiqueta(req: Request, res: Response) { res.status(200).json(await quadroService.associarEtiqueta(usuario(req), param(req,'cartaoId'), req.body.etiqueta_id ?? param(req,'etiquetaId'))) }
  async removerEtiqueta(req: Request, res: Response) { await quadroService.removerEtiqueta(usuario(req), param(req,'cartaoId'), param(req,'etiquetaId')); res.status(204).send() }

  async associarResponsavel(req: Request, res: Response) { res.status(200).json(await quadroService.associarResponsavel(usuario(req), param(req,'cartaoId'), req.body.usuario_id)) }
  async removerResponsavel(req: Request, res: Response) { await quadroService.removerResponsavel(usuario(req), param(req,'cartaoId'), param(req,'usuarioId')); res.status(204).send() }

  async criarChecklistItem(req: Request, res: Response) { res.status(201).json({ item: await quadroService.criarChecklistItem(usuario(req), param(req,'cartaoId'), req.body.texto) }) }
  async atualizarChecklistItem(req: Request, res: Response) { res.status(200).json({ item: await quadroService.atualizarChecklistItem(usuario(req), param(req,'id'), req.body) }) }
  async excluirChecklistItem(req: Request, res: Response) { await quadroService.excluirChecklistItem(usuario(req), param(req,'id')); res.status(204).send() }
}
export const quadroController = new QuadroController()
