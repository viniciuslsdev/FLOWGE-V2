/** Schemas Zod de entrada para lançamentos financeiros. */

import { z } from 'zod'

export const criarLancamentoSchema = z.object({
  obra_id: z.string().uuid('ID de obra inválido.'),
  tipo: z.enum(['RECEITA', 'DESPESA']),
  descricao: z.string().trim().min(2, 'Informe a descrição.').max(300),
  categoria: z.string().trim().max(120).optional(),
  valor: z.coerce.number().positive('O valor deve ser positivo.'),
  data: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida.'),
})

export type CriarLancamentoInput = z.infer<typeof criarLancamentoSchema>

export const atualizarLancamentoSchema = criarLancamentoSchema.partial()

export type AtualizarLancamentoInput = z.infer<typeof atualizarLancamentoSchema>