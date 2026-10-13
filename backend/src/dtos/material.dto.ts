import { z } from 'zod'

export const criarFornecedorSchema = z.object({
  obra_id: z.string().uuid(),
  nome: z.string().trim().min(2).max(200),
  tipo: z.string().trim().max(120).optional(),
  contato: z.string().trim().max(200).optional(),
  email: z.string().trim().email().optional().or(z.literal('')),
  telefone: z.string().trim().max(40).optional(),
  cnpj: z.string().trim().max(18).optional(),
})
export type CriarFornecedorInput = z.infer<typeof criarFornecedorSchema>
export const atualizarFornecedorSchema = criarFornecedorSchema.partial()
export type AtualizarFornecedorInput = z.infer<typeof atualizarFornecedorSchema>

export const criarMaterialSchema = z.object({
  obra_id: z.string().uuid(),
  nome: z.string().trim().min(2).max(200),
  unidade: z.string().trim().min(1).max(40),
  quantidade_estoque: z.coerce.number().min(0),
  quantidade_minima: z.coerce.number().min(0).default(0),
  preco_unitario: z.coerce.number().min(0).optional(),
  fornecedor_id: z.string().uuid().optional(),
})
export type CriarMaterialInput = z.infer<typeof criarMaterialSchema>
export const atualizarMaterialSchema = criarMaterialSchema.partial()
export type AtualizarMaterialInput = z.infer<typeof atualizarMaterialSchema>
