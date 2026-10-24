import type { Request, Response } from 'express'
import { documentoService } from '../services/documento.service'
import { abrirArquivo } from '../services/armazenamento.service'
import { param } from '../utils/param'
import { registrarBlobSchema, tokenUploadSchema } from '../dtos/documento.dto'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('sem usuário')
  return u
}

export class DocumentoController {
  async capacidades(_req: Request, res: Response) {
    res.status(200).json(documentoService.capacidades())
  }
  async tokenUpload(req: Request, res: Response) {
    const dados = tokenUploadSchema.parse(req.body)
    res.status(201).json(await documentoService.gerarTokenUpload(usuario(req), dados))
  }
  async registrarBlob(req: Request, res: Response) {
    const dados = registrarBlobSchema.parse(req.body)
    const documento = await documentoService.registrarBlob(usuario(req), dados)
    res.status(201).json({ documento })
  }
  async listar(req: Request, res: Response) {
    const obraId = typeof req.query.obraId === 'string' ? req.query.obraId : ''
    res.status(200).json({ documentos: await documentoService.listar(usuario(req), obraId) })
  }
  async upload(req: Request, res: Response) {
    const obraId = typeof req.body.obra_id === 'string' ? req.body.obra_id : (typeof req.query.obraId === 'string' ? req.query.obraId : '')
    const arquivo = (req.file as Express.Multer.File) || (Array.isArray(req.files) ? (req.files as Express.Multer.File[])[0] : undefined)
    const doc = await documentoService.upload(usuario(req), obraId, arquivo!, req.body.nome, req.body.categoria)
    res.status(201).json({ documento: doc })
  }
  async excluir(req: Request, res: Response) {
    await documentoService.excluir(usuario(req), param(req, 'id'))
    res.status(204).send()
  }
  async download(req: Request, res: Response) {
    const doc = await documentoService.buscar(usuario(req), param(req, 'id'))
    const arquivo = await abrirArquivo(doc.caminho_arquivo)
    if (!arquivo) {
      res.status(404).json({ erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'Arquivo não encontrado no armazenamento.' } })
      return
    }
    res.setHeader('Content-Type', doc.mime_type)
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(doc.nome_original)}`,
    )
    res.setHeader('Content-Length', String(arquivo.tamanho))
    arquivo.stream.pipe(res)
  }
}
export const documentoController = new DocumentoController()
