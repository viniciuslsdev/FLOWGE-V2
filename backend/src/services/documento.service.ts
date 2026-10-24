import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client'
import { documentoRepository } from '../repositories/documento.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { env } from '../config/env'
import { NotFoundError, ForbiddenError, BusinessRuleError } from '../errors'
import type { UsuarioPublico } from '../dtos/usuario.dto'
import type { RegistrarBlobInput, TokenUploadInput } from '../dtos/documento.dto'
import {
  LIMITE_BLOB_BYTES,
  LIMITE_SERVIDOR_BYTES,
  LIMITE_VERCEL_BYTES,
  TIPOS_ARQUIVO,
  blobConfigurado,
  caminhoLocal,
  ehUrlExterna,
  excluirArquivo,
  extensaoDoMime,
  infoBlob,
} from './armazenamento.service'

async function verificarAcesso(usuario: UsuarioPublico, obraId: string, donoId: string) {
  if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return
  if (donoId === usuario.id) return
  const membro = await obraMembroRepository.buscar(obraId, usuario.id)
  if (!membro) throw new NotFoundError('Obra')
}

async function validarObra(usuario: UsuarioPublico, obraId: string) {
  const obra = await obraRepository.buscarPorId(obraId)
  if (!obra) throw new NotFoundError('Obra')
  await verificarAcesso(usuario, obraId, obra.dono_id)
}

export const documentoService = {
  capacidades() {
    const blob = blobConfigurado()
    return {
      modo: blob ? 'blob' : 'servidor',
      limite_bytes: blob
        ? LIMITE_BLOB_BYTES
        : env.NODE_ENV === 'production'
          ? LIMITE_VERCEL_BYTES
          : LIMITE_SERVIDOR_BYTES,
      tipos: Object.keys(TIPOS_ARQUIVO),
    }
  },

  async gerarTokenUpload(usuario: UsuarioPublico, dados: TokenUploadInput) {
    if (!blobConfigurado()) {
      throw new BusinessRuleError('Armazenamento externo de arquivos não configurado neste ambiente.')
    }

    await validarObra(usuario, dados.obra_id)

    const extensao = extensaoDoMime(dados.mime_type)
    if (!extensao) throw new BusinessRuleError(`Tipo não suportado: ${dados.mime_type}`)
    if (dados.tamanho_bytes > LIMITE_BLOB_BYTES) throw new BusinessRuleError('Arquivo maior que 25 MB.')

    const pathname = `documentos/${dados.obra_id}/${randomUUID()}.${extensao}`
    const clientToken = await generateClientTokenFromReadWriteToken({
      token: env.BLOB_READ_WRITE_TOKEN,
      pathname,
      allowedContentTypes: [dados.mime_type],
      maximumSizeInBytes: LIMITE_BLOB_BYTES,
      validUntil: Date.now() + 10 * 60 * 1000,
    })

    return { clientToken, pathname }
  },

  async registrarBlob(usuario: UsuarioPublico, dados: RegistrarBlobInput) {
    if (!blobConfigurado()) {
      throw new BusinessRuleError('Armazenamento externo de arquivos não configurado neste ambiente.')
    }
    if (!ehUrlExterna(dados.caminho_arquivo)) throw new BusinessRuleError('URL do arquivo inválida.')

    await validarObra(usuario, dados.obra_id)

    const jaRegistrado = await documentoRepository.buscarPorCaminho(dados.caminho_arquivo)
    if (jaRegistrado) return jaRegistrado

    let info
    try {
      info = await infoBlob(dados.caminho_arquivo)
    } catch {
      throw new BusinessRuleError('Arquivo enviado não encontrado no armazenamento.')
    }

    if (!info.pathname.startsWith(`documentos/${dados.obra_id}/`)) {
      throw new ForbiddenError('O arquivo enviado não pertence a esta obra.')
    }
    if (info.size !== dados.tamanho_bytes) {
      throw new BusinessRuleError('O tamanho do arquivo enviado não confere.')
    }

    const extensao = extensaoDoMime(dados.mime_type)
    if (!extensao || !info.pathname.toLowerCase().endsWith(`.${extensao}`)) {
      throw new BusinessRuleError(`Tipo não suportado: ${dados.mime_type}`)
    }
    if (info.contentType && info.contentType.split(';')[0] !== dados.mime_type) {
      throw new BusinessRuleError('O tipo do arquivo enviado não confere.')
    }

    return documentoRepository.criar({
      obra: { connect: { id: dados.obra_id } },
      nome: dados.nome || dados.nome_original,
      categoria: null,
      caminho_arquivo: info.url,
      nome_original: dados.nome_original,
      mime_type: dados.mime_type,
      tamanho_bytes: info.size,
    })
  },

  async listar(usuario: UsuarioPublico, obraId: string) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await verificarAcesso(usuario, obraId, obra.dono_id)
    return documentoRepository.listarPorObra(obraId)
  },

  async upload(usuario: UsuarioPublico, obraId: string, arquivo: Express.Multer.File, nome?: string, categoria?: string) {
    await validarObra(usuario, obraId)
    if (!arquivo) throw new BusinessRuleError('Envie um arquivo.')

    const extensao = extensaoDoMime(arquivo.mimetype)
    if (!extensao) throw new BusinessRuleError(`Tipo não suportado: ${arquivo.mimetype}`)
    if (arquivo.size > LIMITE_SERVIDOR_BYTES) throw new BusinessRuleError('Arquivo maior que 10 MB.')

    const nomeArquivo = `${randomUUID()}.${extensao}`
    const caminho = caminhoLocal(nomeArquivo)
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
    await excluirArquivo(doc.caminho_arquivo)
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
