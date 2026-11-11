/** Schemas Zod de entrada para o módulo de quadros (estilo Trello). */

import { z } from 'zod'

export const coresEtiqueta = [
  'VERDE',
  'AMARELO',
  'LARANJA',
  'VERMELHO',
  'ROXO',
  'AZUL',
  'LIMA',
  'ROSA',
  'CEU',
  'CINZA',
] as const

export const criarQuadroSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome do quadro.').max(200),
  fundo: z.string().trim().min(1).max(50).default('azul-1'),
  obra_id: z.string().uuid('Informe a obra do quadro.'),
})

export type CriarQuadroInput = z.infer<typeof criarQuadroSchema>

export const atualizarQuadroSchema = z.object({
  nome: z.string().trim().min(1).max(200).optional(),
  fundo: z.string().trim().min(1).max(50).optional(),
  favorito: z.boolean().optional(),
})

export type AtualizarQuadroInput = z.infer<typeof atualizarQuadroSchema>

export const criarColunaSchema = z.object({
  titulo: z.string().trim().min(1, 'Informe o título da lista.').max(200),
})

export type CriarColunaInput = z.infer<typeof criarColunaSchema>

export const atualizarColunaSchema = z.object({
  titulo: z.string().trim().min(1).max(200).optional(),
})

export type AtualizarColunaInput = z.infer<typeof atualizarColunaSchema>

export const moverColunaSchema = z.object({
  colunaAnteriorId: z.string().uuid().nullable().optional(),
  colunaSeguinteId: z.string().uuid().nullable().optional(),
})

export type MoverColunaInput = z.infer<typeof moverColunaSchema>

export const criarCartaoSchema = z.object({
  titulo: z.string().trim().min(1, 'Informe o título do cartão.').max(500),
})

export type CriarCartaoInput = z.infer<typeof criarCartaoSchema>

export const atualizarCartaoSchema = z.object({
  titulo: z.string().trim().min(1).max(500).optional(),
  descricao: z.string().max(20000).nullable().optional(),
  data_entrega: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Data de entrega inválida.')
    .nullable()
    .optional(),
  concluido: z.boolean().optional(),
})

export type AtualizarCartaoInput = z.infer<typeof atualizarCartaoSchema>

export const moverCartaoSchema = z.object({
  colunaDestinoId: z.string().uuid('Informe a coluna de destino.'),
  cartaoAnteriorId: z.string().uuid().nullable().optional(),
  cartaoSeguinteId: z.string().uuid().nullable().optional(),
})

export type MoverCartaoInput = z.infer<typeof moverCartaoSchema>

export const criarEtiquetaSchema = z.object({
  nome: z.string().trim().max(100).nullable().optional(),
  cor: z.enum(coresEtiqueta),
})

export type CriarEtiquetaInput = z.infer<typeof criarEtiquetaSchema>

export const atualizarEtiquetaSchema = z.object({
  nome: z.string().trim().max(100).nullable().optional(),
  cor: z.enum(coresEtiqueta).optional(),
})

export type AtualizarEtiquetaInput = z.infer<typeof atualizarEtiquetaSchema>

export const criarChecklistSchema = z.object({
  titulo: z.string().trim().min(1, 'Informe o título do checklist.').max(200),
})

export type CriarChecklistInput = z.infer<typeof criarChecklistSchema>

export const atualizarChecklistSchema = z.object({
  titulo: z.string().trim().min(1).max(200).optional(),
})

export type AtualizarChecklistInput = z.infer<typeof atualizarChecklistSchema>

export const criarItemChecklistSchema = z.object({
  texto: z.string().trim().min(1, 'Informe o texto do item.').max(1000),
})

export type CriarItemChecklistInput = z.infer<typeof criarItemChecklistSchema>

export const atualizarItemChecklistSchema = z.object({
  texto: z.string().trim().min(1).max(1000).optional(),
  concluido: z.boolean().optional(),
})

export type AtualizarItemChecklistInput = z.infer<typeof atualizarItemChecklistSchema>

export const adicionarMembroQuadroSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
})

export type AdicionarMembroQuadroInput = z.infer<typeof adicionarMembroQuadroSchema>

export const criarComentarioSchema = z.object({
  texto: z.string().trim().min(1, 'O comentário não pode ser vazio.').max(2000),
})

export type CriarComentarioInput = z.infer<typeof criarComentarioSchema>

export const atualizarComentarioSchema = z.object({
  texto: z.string().trim().min(1, 'O comentário não pode ser vazio.').max(2000),
})

export type AtualizarComentarioInput = z.infer<typeof atualizarComentarioSchema>
