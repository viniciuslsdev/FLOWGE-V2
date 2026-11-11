/** Converte req/res em chamadas ao service de quadros. */

import type { Request, Response } from 'express'
import { quadroService } from '../services/quadro.service'
import { param } from '../utils/param'
import { abrirArquivo } from '../services/armazenamento.service'
import { metadadosArquivoSchema } from '../dtos/arquivo.dto'
import {
  criarQuadroSchema,
  atualizarQuadroSchema,
  criarColunaSchema,
  atualizarColunaSchema,
  moverColunaSchema,
  criarCartaoSchema,
  atualizarCartaoSchema,
  moverCartaoSchema,
  criarEtiquetaSchema,
  atualizarEtiquetaSchema,
  criarChecklistSchema,
  atualizarChecklistSchema,
  criarItemChecklistSchema,
  atualizarItemChecklistSchema,
  adicionarMembroQuadroSchema,
  criarComentarioSchema,
  atualizarComentarioSchema,
} from '../dtos/quadro.dto'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('Requisição sem usuário autenticado.')
  return u
}

export class QuadroController {
  // ---------------------------------------------------------------- quadros

  async listar(req: Request, res: Response): Promise<void> {
    const obraId = typeof req.query.obraId === 'string' ? req.query.obraId : undefined
    const quadros = await quadroService.listar(usuario(req), obraId)
    res.status(200).json({ quadros })
  }

  async criar(req: Request, res: Response): Promise<void> {
    const dados = criarQuadroSchema.parse(req.body)
    const quadro = await quadroService.criar(usuario(req), dados)
    res.status(201).json({ quadro })
  }

  async buscar(req: Request, res: Response): Promise<void> {
    const quadro = await quadroService.buscar(usuario(req), param(req, 'id'))
    res.status(200).json({ quadro })
  }

  async atualizar(req: Request, res: Response): Promise<void> {
    const dados = atualizarQuadroSchema.parse(req.body)
    const quadro = await quadroService.atualizar(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ quadro })
  }

  async excluir(req: Request, res: Response): Promise<void> {
    await quadroService.excluir(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  // ----------------------------------------------------------------- membros

  async listarMembros(req: Request, res: Response): Promise<void> {
    const membros = await quadroService.listarMembros(usuario(req), param(req, 'id'))
    res.status(200).json({ membros })
  }

  async adicionarMembro(req: Request, res: Response): Promise<void> {
    const dados = adicionarMembroQuadroSchema.parse(req.body)
    const membro = await quadroService.adicionarMembro(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ membro })
  }

  async removerMembro(req: Request, res: Response): Promise<void> {
    await quadroService.removerMembro(usuario(req), param(req, 'id'), param(req, 'usuarioId'))
    res.status(204).send()
  }

  // ----------------------------------------------------------------- colunas

  async criarColuna(req: Request, res: Response): Promise<void> {
    const dados = criarColunaSchema.parse(req.body)
    const coluna = await quadroService.criarColuna(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ coluna })
  }

  async atualizarColuna(req: Request, res: Response): Promise<void> {
    const dados = atualizarColunaSchema.parse(req.body)
    const coluna = await quadroService.atualizarColuna(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ coluna })
  }

  async excluirColuna(req: Request, res: Response): Promise<void> {
    await quadroService.excluirColuna(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  async moverColuna(req: Request, res: Response): Promise<void> {
    const dados = moverColunaSchema.parse(req.body)
    const coluna = await quadroService.moverColuna(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ coluna })
  }

  // ----------------------------------------------------------------- cartões

  async criarCartao(req: Request, res: Response): Promise<void> {
    const dados = criarCartaoSchema.parse(req.body)
    const cartao = await quadroService.criarCartao(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ cartao })
  }

  async buscarCartao(req: Request, res: Response): Promise<void> {
    const cartao = await quadroService.buscarCartao(usuario(req), param(req, 'id'))
    res.status(200).json({ cartao })
  }

  async atualizarCartao(req: Request, res: Response): Promise<void> {
    const dados = atualizarCartaoSchema.parse(req.body)
    const cartao = await quadroService.atualizarCartao(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ cartao })
  }

  async excluirCartao(req: Request, res: Response): Promise<void> {
    await quadroService.excluirCartao(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  async moverCartao(req: Request, res: Response): Promise<void> {
    const dados = moverCartaoSchema.parse(req.body)
    const cartao = await quadroService.moverCartao(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ cartao })
  }

  // --------------------------------------------------------------- etiquetas

  async criarEtiqueta(req: Request, res: Response): Promise<void> {
    const dados = criarEtiquetaSchema.parse(req.body)
    const etiqueta = await quadroService.criarEtiqueta(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ etiqueta })
  }

  async atualizarEtiqueta(req: Request, res: Response): Promise<void> {
    const dados = atualizarEtiquetaSchema.parse(req.body)
    const etiqueta = await quadroService.atualizarEtiqueta(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ etiqueta })
  }

  async excluirEtiqueta(req: Request, res: Response): Promise<void> {
    await quadroService.excluirEtiqueta(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  async associarEtiqueta(req: Request, res: Response): Promise<void> {
    const cartao = await quadroService.associarEtiqueta(
      usuario(req),
      param(req, 'id'),
      param(req, 'etiquetaId'),
    )
    res.status(200).json({ cartao })
  }

  async desassociarEtiqueta(req: Request, res: Response): Promise<void> {
    const cartao = await quadroService.desassociarEtiqueta(
      usuario(req),
      param(req, 'id'),
      param(req, 'etiquetaId'),
    )
    res.status(200).json({ cartao })
  }

  // ---------------------------------------------------------- membros de cartão

  async associarMembroCartao(req: Request, res: Response): Promise<void> {
    const cartao = await quadroService.associarMembroCartao(
      usuario(req),
      param(req, 'id'),
      param(req, 'usuarioId'),
    )
    res.status(200).json({ cartao })
  }

  async desassociarMembroCartao(req: Request, res: Response): Promise<void> {
    const cartao = await quadroService.desassociarMembroCartao(
      usuario(req),
      param(req, 'id'),
      param(req, 'usuarioId'),
    )
    res.status(200).json({ cartao })
  }

  // -------------------------------------------------------------- checklists

  async criarChecklist(req: Request, res: Response): Promise<void> {
    const dados = criarChecklistSchema.parse(req.body)
    const checklist = await quadroService.criarChecklist(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ checklist })
  }

  async atualizarChecklist(req: Request, res: Response): Promise<void> {
    const dados = atualizarChecklistSchema.parse(req.body)
    const checklist = await quadroService.atualizarChecklist(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ checklist })
  }

  async excluirChecklist(req: Request, res: Response): Promise<void> {
    await quadroService.excluirChecklist(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  async criarItemChecklist(req: Request, res: Response): Promise<void> {
    const dados = criarItemChecklistSchema.parse(req.body)
    const item = await quadroService.criarItemChecklist(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ item })
  }

  async atualizarItemChecklist(req: Request, res: Response): Promise<void> {
    const dados = atualizarItemChecklistSchema.parse(req.body)
    const item = await quadroService.atualizarItemChecklist(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ item })
  }

  async excluirItemChecklist(req: Request, res: Response): Promise<void> {
    await quadroService.excluirItemChecklist(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  // -------------------------------------------------------------- anexos de cartão

  async criarAnexo(req: Request, res: Response): Promise<void> {
    const arquivo = (req.file as Express.Multer.File) || undefined
    const anexo = await quadroService.criarAnexo(usuario(req), param(req, 'id'), arquivo!)
    res.status(201).json({ anexo })
  }

  async criarAnexoBlob(req: Request, res: Response): Promise<void> {
    const dados = metadadosArquivoSchema.parse(req.body)
    const anexo = await quadroService.criarAnexoBlob(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ anexo })
  }

  async buscarAnexoDownload(req: Request, res: Response): Promise<void> {
    const anexo = await quadroService.buscarAnexo(usuario(req), param(req, 'id'))
    const arquivo = await abrirArquivo(anexo.caminho_arquivo)
    if (!arquivo) {
      res.status(404).json({ erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'Arquivo não encontrado no armazenamento.' } })
      return
    }
    res.setHeader('Content-Type', anexo.mime_type)
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(anexo.nome_original)}`)
    res.setHeader('Content-Length', String(arquivo.tamanho))
    arquivo.stream.pipe(res)
  }

  async excluirAnexo(req: Request, res: Response): Promise<void> {
    await quadroService.excluirAnexo(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  // -------------------------------------------------------------- comentários de cartão

  async listarComentarios(req: Request, res: Response): Promise<void> {
    const comentarios = await quadroService.listarComentarios(usuario(req), param(req, 'id'))
    res.status(200).json({ comentarios })
  }

  async criarComentario(req: Request, res: Response): Promise<void> {
    const dados = criarComentarioSchema.parse(req.body)
    const comentario = await quadroService.criarComentario(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ comentario })
  }

  async atualizarComentario(req: Request, res: Response): Promise<void> {
    const dados = atualizarComentarioSchema.parse(req.body)
    const comentario = await quadroService.atualizarComentario(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ comentario })
  }

  async excluirComentario(req: Request, res: Response): Promise<void> {
    await quadroService.excluirComentario(usuario(req), param(req, 'id'))
    res.status(204).send()
  }
}

export const quadroController = new QuadroController()
