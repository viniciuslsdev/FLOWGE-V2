/** Schemas Zod de entrada para obras. */

import { z } from 'zod'

export const criarObraSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da obra.').max(200),
  cliente: z.string().trim().min(2, 'Informe o cliente.').max(200),
  endereco: z.string().trim().min(2, 'Informe o endereço.').max(300),
  cidade: z.string().trim().min(2, 'Informe a cidade.').max(100),
  uf: z.string().trim().length(2, 'Informe a UF com 2 letras.').toUpperCase(),
  descricao: z.string().trim().max(2000).optional(),
  status: z.enum(['PLANEJAMENTO', 'EM_ANDAMENTO', 'CONCLUIDA', 'PAUSADA']).default('PLANEJAMENTO'),
  data_inicio: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data de início inválida.'),
  prazo_final: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Prazo final inválido.'),
  orcamento: z.coerce.number().min(0, 'Orçamento não pode ser negativo.'),
})

export type CriarObraInput = z.infer<typeof criarObraSchema>

export const atualizarObraSchema = criarObraSchema.partial()

export type AtualizarObraInput = z.infer<typeof atualizarObraSchema>

export const criarEtapaSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da etapa.').max(200),
  ordem: z.coerce.number().int().min(1),
  data_prevista: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida.'),
  status: z.enum(['PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA']).default('PENDENTE'),
})

export type CriarEtapaInput = z.infer<typeof criarEtapaSchema>

export const atualizarEtapaSchema = criarEtapaSchema.partial()

export type AtualizarEtapaInput = z.infer<typeof atualizarEtapaSchema>

export const criarMembroSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
  funcao: z.string().trim().min(2, 'Informe a função.').max(120),
})

export type CriarMembroInput = z.infer<typeof criarMembroSchema>