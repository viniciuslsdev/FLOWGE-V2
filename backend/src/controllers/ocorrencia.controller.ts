/** Converte req/res em chamadas ao service de ocorrências. */

import type { Request, Response } from 'express'
import { ocorrenciaService } from '../services/ocorrencia.service'
import { param } from '../utils/param'
import { abrirArquivo } from '../services/armazenamento.service'
import { atualizarOcorrenciaSchema, criarOcorrenciaSchema } from '../dtos/ocorrencia.dto'
import { metadadosArquivoSchema } from '../dtos/arquivo.dto'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('Requisição sem usuário autenticado.')
  return u
}

export class OcorrenciaController {
  async criar(req: Request, res: Response): Promise<void> {
    const dados = criarOcorrenciaSchema.parse(req.body)
    const ocorrencia = await ocorrenciaService.criar(usuario(req), dados)
    res.status(201).json({ ocorrencia })
  }

  async listar(req: Request, res: Response): Promise<void> {
    const filtro: Record<string, unknown> = {}
    if (typeof req.query.obraId === 'string') filtro.obraId = req.query.obraId
    if (typeof req.query.responsavelId === 'string') filtro.responsavelId = req.query.responsavelId
    if (typeof req.query.status === 'string') filtro.status = req.query.status
    if (typeof req.query.prioridade === 'string') filtro.prioridade = req.query.prioridade
    if (typeof req.query.pagina === 'string') filtro.pagina = Number(req.query.pagina)
    if (typeof req.query.limite === 'string') filtro.limite = Number(req.query.limite)

    const resultado = await ocorrenciaService.listar(usuario(req), filtro as never)
    res.status(200).json(resultado)
  }

  async buscarPorId(req: Request, res: Response): Promise<void> {
    const ocorrencia = await ocorrenciaService.buscarPorId(usuario(req), param(req, 'id'))
    res.status(200).json({ ocorrencia })
  }

  async atualizar(req: Request, res: Response): Promise<void> {
    const dados = atualizarOcorrenciaSchema.parse(req.body)
    const ocorrencia = await ocorrenciaService.atualizar(usuario(req), param(req, 'id'), dados)
    res.status(200).json({ ocorrencia })
  }

  async excluir(req: Request, res: Response): Promise<void> {
    await ocorrenciaService.excluir(usuario(req), param(req, 'id'))
    res.status(204).send()
  }

  async adicionarAnexos(req: Request, res: Response): Promise<void> {
    const arquivos = (req.files as Express.Multer.File[]) ?? []
    const anexos = await ocorrenciaService.adicionarAnexos(usuario(req), param(req, 'id'), arquivos)
    res.status(201).json({ anexos })
  }

  async downloadAnexo(req: Request, res: Response): Promise<void> {
    const anexo = await ocorrenciaService.buscarAnexo(usuario(req), param(req, 'id'))
    const arquivo = await abrirArquivo(anexo.caminho_arquivo)
    if (!arquivo) {
      res.status(404).json({ erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'Arquivo não encontrado no armazenamento.' } })
      return
    }
    res.setHeader('Content-Type', anexo.mime_type)
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(anexo.nome_original)}`,
    )
    res.setHeader('Content-Length', String(arquivo.tamanho))
    arquivo.stream.pipe(res)
  }

  async adicionarAnexoBlob(req: Request, res: Response): Promise<void> {
    const dados = metadadosArquivoSchema.parse(req.body)
    const anexo = await ocorrenciaService.adicionarAnexoBlob(usuario(req), param(req, 'id'), dados)
    res.status(201).json({ anexo })
  }

  async excluirAnexo(req: Request, res: Response): Promise<void> {
    await ocorrenciaService.excluirAnexo(usuario(req), param(req, 'anexoId'))
    res.status(204).send()
  }
}

export const ocorrenciaController = new OcorrenciaController()