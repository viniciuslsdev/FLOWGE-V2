import { documentoRepository } from '../repositories/documento.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { env } from '../config/env'
import { NotFoundError, BusinessRuleError } from '../errors'
import type { UsuarioPublico } from '../dtos/usuario.dto'
import type { RegistrarBlobInput, TokenUploadInput } from '../dtos/documento.dto'
import {
  LIMITE_BLOB_BYTES,
  LIMITE_SERVIDOR_BYTES,
  LIMITE_VERCEL_BYTES,
  TIPOS_ARQUIVO,
  blobConfigurado,
  caminhoLocal,
  excluirArquivo,
  extensaoDoMime,
  gerarPathname,
  gerarTokenUploadBlob,
  verificarBlob,
} from './armazenamento.service'
import { nomeArquivoSeguro, validarAssinaturaArquivo } from '../utils/arquivo'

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

    if (dados.tamanho_bytes > LIMITE_BLOB_BYTES) throw new BusinessRuleError('Arquivo maior que 25 MB.')

    const pathname = gerarPathname(`documentos/${dados.obra_id}/`, dados.mime_type)
    const clientToken = await gerarTokenUploadBlob(pathname, dados.mime_type)

    return { clientToken, pathname }
  },

  async registrarBlob(usuario: UsuarioPublico, dados: RegistrarBlobInput) {
    await validarObra(usuario, dados.obra_id)

    const jaRegistrado = await documentoRepository.buscarPorCaminho(dados.caminho_arquivo)
    if (jaRegistrado) return jaRegistrado

    const info = await verificarBlob(
      dados.caminho_arquivo,
      `documentos/${dados.obra_id}/`,
      dados.mime_type,
      dados.tamanho_bytes,
    )

    const nomeOriginal = nomeArquivoSeguro(dados.nome_original)
    return documentoRepository.criar({
      obra: { connect: { id: dados.obra_id } },
      nome: nomeArquivoSeguro(dados.nome || nomeOriginal),
      categoria: null,
      caminho_arquivo: info.url,
      nome_original: nomeOriginal,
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
    if (!validarAssinaturaArquivo(arquivo.buffer, arquivo.mimetype)) {
      throw new BusinessRuleError('O conteúdo do arquivo não corresponde ao tipo informado.')
    }

    const nomeOriginal = nomeArquivoSeguro(arquivo.originalname)
    const nomeArquivo = `${randomUUID()}.${extensao}`
    const caminho = caminhoLocal(nomeArquivo)
    fs.writeFileSync(caminho, arquivo.buffer)
    try {
      return await documentoRepository.criar({
        obra: { connect: { id: obraId } },
        nome: nomeArquivoSeguro(nome || nomeOriginal),
        categoria,
        caminho_arquivo: nomeArquivo,
        nome_original: nomeOriginal,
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
