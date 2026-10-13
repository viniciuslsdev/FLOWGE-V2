import type { Request, Response } from 'express'
import { documentoService } from '../services/documento.service'
import { param } from '../utils/param'
import fs from 'node:fs'
import path from 'node:path'
import { env } from '../config/env'

function usuario(req: Request) { const u=req.usuario; if(!u) throw new Error('sem usuário'); return u }

export class DocumentoController {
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
  async excluir(req: Request, res: Response) { await documentoService.excluir(usuario(req), param(req,'id')); res.status(204).send() }
  async download(req: Request, res: Response) {
    const doc = await documentoService.buscar(usuario(req), param(req,'id'))
    const caminho = path.resolve(env.UPLOAD_DIR, doc.caminho_arquivo)
    if (!fs.existsSync(caminho)) { res.status(404).end(); return }
    res.setHeader('Content-Type', doc.mime_type)
    res.setHeader('Content-Disposition', `attachment; filename="${doc.nome_original}"`)
    fs.createReadStream(caminho).pipe(res)
  }
}
export const documentoController = new DocumentoController()
