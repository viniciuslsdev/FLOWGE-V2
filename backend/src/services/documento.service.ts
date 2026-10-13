import { documentoRepository } from '../repositories/documento.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { env } from '../config/env'
import { NotFoundError, ForbiddenError, BusinessRuleError } from '../errors'
import type { UsuarioPublico } from '../dtos/usuario.dto'

const EXTENSOES: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
}

async function verificarAcesso(usuario: UsuarioPublico, obraId: string, donoId: string) {
  if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return
  if (donoId === usuario.id) return
  const membro = await obraMembroRepository.buscar(obraId, usuario.id)
  if (!membro) throw new NotFoundError('Obra')
}

export const documentoService = {
  async listar(usuario: UsuarioPublico, obraId: string) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await verificarAcesso(usuario, obraId, obra.dono_id)
    return documentoRepository.listarPorObra(obraId)
  },
  async upload(usuario: UsuarioPublico, obraId: string, arquivo: Express.Multer.File, nome?: string, categoria?: string) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await verificarAcesso(usuario, obraId, obra.dono_id)
    if (!arquivo) throw new BusinessRuleError('Envie um arquivo.')
    const ext = EXTENSOES[arquivo.mimetype]
    if (!ext) throw new BusinessRuleError(`Tipo não suportado: ${arquivo.mimetype}`)
    if (arquivo.size > 10 * 1024 * 1024) throw new BusinessRuleError('Arquivo maior que 10 MB.')

    const nomeArquivo = `${randomUUID()}.${ext}`
    const caminho = path.resolve(env.UPLOAD_DIR, nomeArquivo)
    fs.writeFileSync(caminho, arquivo.buffer)
    try {
      return await documentoRepository.criar({
        obra: { connect: { id: obraId } },
        nome: nome || arquivo.originalname,
        categoria,
        caminho_arquivo: nomeArquivo,
        nome_original: arquivo.originalname,
        mime_type: arquivo.mimetype,
        tamanho_bytes: arquivo.size,
      })
    } catch (e) {
      if (fs.existsSync(caminho)) fs.unlinkSync(caminho)
      throw e
    }
  },
  async excluir(usuario: UsuarioPublico, id: string) {
    const doc = await documentoRepository.buscarPorId(id)
    if (!doc) throw new NotFoundError('Documento')
    const obra = await obraRepository.buscarPorId(doc.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await verificarAcesso(usuario, doc.obra_id, obra.dono_id)
    const caminho = path.resolve(env.UPLOAD_DIR, doc.caminho_arquivo)
    if (fs.existsSync(caminho)) fs.unlinkSync(caminho)
    await documentoRepository.excluir(id)
  },
  async buscar(usuario: UsuarioPublico, id: string) {
    const doc = await documentoRepository.buscarPorId(id)
    if (!doc) throw new NotFoundError('Documento')
    const obra = await obraRepository.buscarPorId(doc.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await verificarAcesso(usuario, doc.obra_id, obra.dono_id)
    return doc
  },
}
