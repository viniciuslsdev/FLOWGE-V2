/** Schemas Zod para upload direto de arquivos ao Vercel Blob. */

import { z } from 'zod'

export const tokenArquivoSchema = z.object({
  escopo: z.enum(['documento', 'ocorrencia', 'cartao']),
  referencia_id: z.string().uuid('ID de referência inválido.'),
  mime_type: z.string().trim().min(1, 'Informe o tipo do arquivo.').max(255),
  tamanho_bytes: z.coerce.number().int().positive('Tamanho inválido.').max(25 * 1024 * 1024, 'Arquivo maior que 25 MB.'),
  nome_original: z.string().trim().max(255).optional(),
})

export const metadadosArquivoSchema = z.object({
  nome_original: z.string().trim().min(1, 'Informe o nome do arquivo.').max(255),
  mime_type: z.string().trim().min(1, 'Informe o tipo do arquivo.').max(255),
  tamanho_bytes: z.coerce.number().int().positive('Tamanho inválido.').max(25 * 1024 * 1024, 'Arquivo maior que 25 MB.'),
  caminho_arquivo: z.string().url('URL do arquivo inválida.'),
})

export type TokenArquivoInput = z.infer<typeof tokenArquivoSchema>
export type MetadadosArquivoInput = z.infer<typeof metadadosArquivoSchema>
