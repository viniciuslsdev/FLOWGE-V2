/** Armazenamento de arquivos: Vercel Blob em produção e disco local em desenvolvimento. */

import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { randomUUID } from 'node:crypto'
import { del, get, head } from '@vercel/blob'
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client'
import { env } from '../config/env'
import { BusinessRuleError, ForbiddenError } from '../errors'

export const LIMITE_BLOB_BYTES = 25 * 1024 * 1024
export const LIMITE_SERVIDOR_BYTES = 10 * 1024 * 1024
export const LIMITE_VERCEL_BYTES = 4 * 1024 * 1024

/** Tipos aceitos e extensão usada no armazenamento. */
export const TIPOS_ARQUIVO: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/gif': 'gif',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
}

export function blobConfigurado(): boolean {
  return Boolean(env.BLOB_READ_WRITE_TOKEN)
}

export function extensaoDoMime(mime: string): string | null {
  return TIPOS_ARQUIVO[mime] ?? null
}

export function ehUrlExterna(caminho: string): boolean {
  return /^https?:\/\//i.test(caminho)
}

function resolverCaminhoLocal(nomeArquivo: string): string {
  const diretorio = path.resolve(env.UPLOAD_DIR)
  const local = path.resolve(diretorio, nomeArquivo)
  if (local !== diretorio && !local.startsWith(`${diretorio}${path.sep}`)) {
    throw new ForbiddenError('Caminho de arquivo inválido.')
  }
  return local
}

export function caminhoLocal(nomeArquivo: string): string {
  const diretorio = path.resolve(env.UPLOAD_DIR)
  fs.mkdirSync(diretorio, { recursive: true })
  return resolverCaminhoLocal(nomeArquivo)
}

export function extensaoDoNome(nome: string): string | null {
  const extensao = nome.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10)
  return extensao || null
}

export function gerarPathname(prefixo: string, mime: string, nomeOriginal?: string): string {
  const extensao = extensaoDoMime(mime) ?? extensaoDoNome(nomeOriginal ?? '') ?? 'bin'
  return `${prefixo}${randomUUID()}.${extensao}`
}

export async function gerarTokenUploadBlob(pathname: string, mime: string): Promise<string> {
  if (!blobConfigurado()) {
    throw new BusinessRuleError('Armazenamento externo de arquivos não configurado neste ambiente.')
  }
  return generateClientTokenFromReadWriteToken({
    token: env.BLOB_READ_WRITE_TOKEN,
    pathname,
    allowedContentTypes: [mime],
    maximumSizeInBytes: LIMITE_BLOB_BYTES,
    validUntil: Date.now() + 10 * 60 * 1000,
  })
}

export async function verificarBlob(
  url: string,
  prefixo: string,
  mime: string,
  tamanho: number,
  validarTipo = true,
) {
  if (!blobConfigurado()) {
    throw new BusinessRuleError('Armazenamento externo de arquivos não configurado neste ambiente.')
  }

  let info
  try {
    info = await head(url, { token: env.BLOB_READ_WRITE_TOKEN })
  } catch {
    throw new BusinessRuleError('Arquivo enviado não encontrado no armazenamento.')
  }

  if (!info.pathname.startsWith(prefixo)) {
    throw new ForbiddenError('O arquivo enviado não pertence a este registro.')
  }
  if (info.size !== tamanho) {
    throw new BusinessRuleError('O tamanho do arquivo enviado não confere.')
  }

  if (validarTipo) {
    const extensao = extensaoDoMime(mime)
    if (!extensao || !info.pathname.toLowerCase().endsWith(`.${extensao}`)) {
      throw new BusinessRuleError(`Tipo não suportado: ${mime}`)
    }
    if (info.contentType && info.contentType.split(';')[0] !== mime) {
      throw new BusinessRuleError('O tipo do arquivo enviado não confere.')
    }
  }

  return info
}

export async function excluirArquivo(caminho: string): Promise<void> {
  if (ehUrlExterna(caminho)) {
    await del(caminho, { token: env.BLOB_READ_WRITE_TOKEN })
    return
  }
  const local = resolverCaminhoLocal(caminho)
  if (fs.existsSync(local)) fs.unlinkSync(local)
}

export async function abrirArquivo(caminho: string) {
  if (ehUrlExterna(caminho)) {
    const resultado = await get(caminho, { access: 'private', token: env.BLOB_READ_WRITE_TOKEN })
    if (!resultado || resultado.statusCode !== 200) return null
    const info = await head(caminho, { token: env.BLOB_READ_WRITE_TOKEN })
    return {
      stream: Readable.fromWeb(resultado.stream as never),
      tamanho: info.size,
      contentType: resultado.blob.contentType ?? info.contentType,
    }
  }

  const local = resolverCaminhoLocal(caminho)
  if (!fs.existsSync(local)) return null
  return {
    stream: fs.createReadStream(local),
    tamanho: fs.statSync(local).size,
    contentType: undefined,
  }
}
