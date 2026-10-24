/** Schemas Zod de entrada para documentos. */

import { z } from 'zod'

export const tokenUploadSchema = z.object({
  obra_id: z.string().uuid('ID de obra inválido.'),
  mime_type: z.string().trim().min(1, 'Informe o tipo do arquivo.'),
  tamanho_bytes: z.coerce.number().int().positive('Tamanho inválido.'),
})

export const registrarBlobSchema = z.object({
  obra_id: z.string().uuid('ID de obra inválido.'),
  nome: z.string().trim().min(1, 'Informe o nome.').max(255),
  nome_original: z.string().trim().min(1, 'Informe o nome do arquivo.').max(255),
  mime_type: z.string().trim().min(1, 'Informe o tipo do arquivo.'),
  tamanho_bytes: z.coerce.number().int().positive('Tamanho inválido.'),
  caminho_arquivo: z.string().url('URL do arquivo inválida.'),
})

export type TokenUploadInput = z.infer<typeof tokenUploadSchema>
export type RegistrarBlobInput = z.infer<typeof registrarBlobSchema>
