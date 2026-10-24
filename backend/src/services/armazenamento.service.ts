/** Armazenamento de arquivos: Vercel Blob em produção e disco local em desenvolvimento. */

import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { del, get, head } from '@vercel/blob'
import { env } from '../config/env'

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

export function caminhoLocal(nomeArquivo: string): string {
  const diretorio = path.resolve(env.UPLOAD_DIR)
  fs.mkdirSync(diretorio, { recursive: true })
  return path.resolve(diretorio, nomeArquivo)
}

export async function infoBlob(url: string) {
  return head(url, { token: env.BLOB_READ_WRITE_TOKEN })
}

export async function excluirArquivo(caminho: string): Promise<void> {
  if (ehUrlExterna(caminho)) {
    await del(caminho, { token: env.BLOB_READ_WRITE_TOKEN })
    return
  }
  const local = path.resolve(env.UPLOAD_DIR, caminho)
  if (fs.existsSync(local)) fs.unlinkSync(local)
}

export async function abrirArquivo(caminho: string) {
  if (ehUrlExterna(caminho)) {
    const resultado = await get(caminho, { access: 'private', token: env.BLOB_READ_WRITE_TOKEN })
    if (!resultado || resultado.statusCode !== 200) return null
    return {
      stream: Readable.fromWeb(resultado.stream as never),
      tamanho: resultado.blob.size,
      contentType: resultado.blob.contentType,
    }
  }

  const local = path.resolve(env.UPLOAD_DIR, caminho)
  if (!fs.existsSync(local)) return null
  return {
    stream: fs.createReadStream(local),
    tamanho: fs.statSync(local).size,
    contentType: undefined,
  }
}
