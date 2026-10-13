/** Schemas Zod de entrada para tarefas. */

import { z } from 'zod'

export const criarTarefaSchema = z.object({
  obra_id: z.string().uuid('ID de obra inválido.'),
  titulo: z.string().trim().min(2, 'Informe o título.').max(200),
  descricao: z.string().trim().max(2000).optional(),
  responsavel_id: z.string().uuid('ID de responsável inválido.'),
  prioridade: z.enum(['BAIXA', 'MEDIA', 'ALTA']).default('MEDIA'),
  status: z.enum(['A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDA']).default('A_FAZER'),
  prazo: z.string().nullable().optional(),
})

export type CriarTarefaInput = z.infer<typeof criarTarefaSchema>

export const atualizarTarefaSchema = criarTarefaSchema.partial()

export type AtualizarTarefaInput = z.infer<typeof atualizarTarefaSchema>

export const moverStatusSchema = z.object({
  status: z.enum(['A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDA']),
})

export type MoverStatusInput = z.infer<typeof moverStatusSchema>