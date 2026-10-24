/** Upload direto de arquivos para o Vercel Blob (com fallback para a API). */

import { put } from '@vercel/blob/client'
import { api } from './api'

export interface CapacidadesArquivos {
  modo: 'blob' | 'servidor'
  limite_bytes: number
  tipos: string[]
}

export type EscopoArquivo = 'documento' | 'ocorrencia' | 'cartao'

const EXT_PARA_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  gif: 'image/gif',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

export const EXTENSOES_ACEITAS = Object.keys(EXT_PARA_MIME).map((ext) => `.${ext}`).join(',')

export function tipoDoArquivo(arquivo: File): string {
  if (arquivo.type) return arquivo.type
  const extensao = arquivo.name.split('.').pop()?.toLowerCase() ?? ''
  return EXT_PARA_MIME[extensao] ?? 'application/octet-stream'
}

export function formatarTamanho(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
  return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`
}

export function obterCapacidadesArquivos(): Promise<CapacidadesArquivos> {
  return api.get<CapacidadesArquivos>('/arquivos/capacidades')
}

export function validarArquivo(
  arquivo: File,
  capacidades: CapacidadesArquivos | null,
  ignorarTipo = false,
): string | null {
  const mime = tipoDoArquivo(arquivo)
  if (!ignorarTipo && (!mime || (capacidades && !capacidades.tipos.includes(mime)))) {
    return 'Tipo de arquivo não suportado. Use PDF, imagem, Word ou Excel.'
  }
  const limite = capacidades?.limite_bytes ?? 4 * 1024 * 1024
  if (arquivo.size > limite) {
    return `Arquivo maior que o limite de ${formatarTamanho(limite)}.`
  }
  return null
}

export async function enviarArquivoBlob(
  arquivo: File,
  escopo: EscopoArquivo,
  referenciaId: string,
  aoProgredir?: (percentual: number) => void,
): Promise<{ url: string; mime: string; tamanho: number; nome: string }> {
  const mime = tipoDoArquivo(arquivo)
  const { clientToken, pathname } = await api.post<{ clientToken: string; pathname: string }>(
    '/arquivos/token',
    {
      escopo,
      referencia_id: referenciaId,
      mime_type: mime,
      tamanho_bytes: arquivo.size,
      nome_original: arquivo.name,
    },
  )

  const blob = await put(pathname, arquivo, {
    access: 'private',
    token: clientToken,
    contentType: mime,
    onUploadProgress: ({ percentage }) => aoProgredir?.(Math.round(percentage)),
  })

  return { url: blob.url, mime, tamanho: arquivo.size, nome: arquivo.name }
}
