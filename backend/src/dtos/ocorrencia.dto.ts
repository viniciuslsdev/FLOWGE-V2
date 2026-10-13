/** Schemas Zod de entrada para ocorrências. */

import { z } from 'zod'

export const criarOcorrenciaSchema = z.object({
  obra_id: z.string().uuid('ID de obra inválido.'),
  titulo: z.string().trim().min(2, 'Informe o título.').max(200),
  descricao: z.string().trim().min(2, 'Informe a descrição.').max(5000),
  local: z.string().trim().min(2, 'Informe o local.').max(200),
  responsavel_id: z.string().uuid('ID de responsável inválido.'),
  data: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida.'),
  prioridade: z.enum(['MEDIA', 'ALTA', 'URGENTE']).default('MEDIA'),
  status: z.enum(['ABERTA', 'EM_ANALISE', 'RESOLVIDA']).default('ABERTA'),
  etapas_afetadas: z.array(z.string().uuid()).default([]),
})

export type CriarOcorrenciaInput = z.infer<typeof criarOcorrenciaSchema>

export const atualizarOcorrenciaSchema = criarOcorrenciaSchema.partial()

export type AtualizarOcorrenciaInput = z.infer<typeof atualizarOcorrenciaSchema>