import type { Request, Response } from 'express'
import { quadroService } from '../services/quadro.service'
import { param } from '../utils/param'

function usuario(req: Request) { const u=req.usuario; if(!u) throw new Error('sem usuário'); return u }

export class QuadroController {
  async listar(req: Request, res: Response) { res.status(200).json({ quadros: await (quadroService as any).listar(usuario(req)) }) }
  async criar(req: Request, res: Response) { res.status(201).json({ quadro: await (quadroService as any).criar(usuario(req), req.body) }) }
  async buscar(req: Request, res: Response) { res.status(200).json(await (quadroService as any).buscar(usuario(req), param(req,'id'))) }
  async atualizar(req: Request, res: Response) { res.status(200).json({ quadro: await (quadroService as any).atualizar(usuario(req), param(req,'id'), req.body) }) }
  async excluir(req: Request, res: Response) { await (quadroService as any).excluir(usuario(req), param(req,'id')); res.status(204).send() }

  async criarColuna(req: Request, res: Response) { res.status(201).json({ coluna: await (quadroService as any).criarColuna(usuario(req), param(req,'id'), req.body) }) }
  async atualizarColuna(req: Request, res: Response) { res.status(200).json({ coluna: await (quadroService as any).atualizarColuna(usuario(req), param(req,'id'), req.body) }) }
  async excluirColuna(req: Request, res: Response) { await (quadroService as any).excluirColuna(usuario(req), param(req,'id')); res.status(204).send() }

  async criarCartao(req: Request, res: Response) { res.status(201).json({ cartao: await (quadroService as any).criarCartao(usuario(req), param(req,'id'), req.body) }) }
  async atualizarCartao(req: Request, res: Response) { res.status(200).json({ cartao: await (quadroService as any).atualizarCartao(usuario(req), param(req,'id'), req.body) }) }
  async excluirCartao(req: Request, res: Response) { await (quadroService as any).excluirCartao(usuario(req), param(req,'id')); res.status(204).send() }

  async criarEtiqueta(req: Request, res: Response) { res.status(201).json({ etiqueta: await (quadroService as any).criarEtiqueta(usuario(req), param(req,'id'), req.body) }) }
  async associarEtiqueta(req: Request, res: Response) { res.status(200).json(await (quadroService as any).associarEtiqueta(usuario(req), param(req,'cartaoId'), req.body.etiqueta_id ?? param(req,'etiquetaId'))) }
  async removerEtiqueta(req: Request, res: Response) { await (quadroService as any).removerEtiqueta(usuario(req), param(req,'cartaoId'), param(req,'etiquetaId')); res.status(204).send() }

  async associarResponsavel(req: Request, res: Response) { res.status(200).json(await (quadroService as any).associarResponsavel(usuario(req), param(req,'cartaoId'), req.body.usuario_id)) }
  async removerResponsavel(req: Request, res: Response) { await (quadroService as any).removerResponsavel(usuario(req), param(req,'cartaoId'), param(req,'usuarioId')); res.status(204).send() }

  async criarChecklistItem(req: Request, res: Response) { res.status(201).json({ item: await (quadroService as any).criarChecklistItem(usuario(req), param(req,'cartaoId'), req.body.texto) }) }
  async atualizarChecklistItem(req: Request, res: Response) { res.status(200).json({ item: await (quadroService as any).atualizarChecklistItem(usuario(req), param(req,'id'), req.body) }) }
  async excluirChecklistItem(req: Request, res: Response) { await (quadroService as any).excluirChecklistItem(usuario(req), param(req,'id')); res.status(204).send() }
  async arquivarCartao(req: Request, res: Response) { res.status(200).json({ cartao: await (quadroService as any).arquivarCartao(usuario(req), param(req,'id'), Boolean(req.body?.arquivado)) }) }
  async duplicarCartao(req: Request, res: Response) { res.status(201).json({ cartao: await (quadroService as any).duplicarCartao(usuario(req), param(req,'id')) }) }
  async listarComentarios(req: Request, res: Response) { res.status(200).json({ comentarios: await (quadroService as any).listarComentarios(usuario(req), param(req,'cartaoId')) }) }
  async criarComentario(req: Request, res: Response) { res.status(201).json({ comentario: await (quadroService as any).criarComentario(usuario(req), param(req,'cartaoId'), req.body.texto) }) }
  async excluirComentario(req: Request, res: Response) { await (quadroService as any).excluirComentario(usuario(req), param(req,'id')); res.status(204).send() }
  async listarArquivados(req: Request, res: Response) { res.status(200).json({ cartoes: await (quadroService as any).listarArquivados(usuario(req), param(req,'id')) }) }

}
export const quadroController = new QuadroController()
