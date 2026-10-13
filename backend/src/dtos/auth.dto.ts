/** Schemas Zod de entrada para autenticação e perfil. */

import { z } from 'zod'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(5, 'Informe um e-mail válido.')
  .max(160, 'E-mail muito longo.')
  .refine((valor) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor), 'Informe um e-mail válido.')

export const registrarSchema = z.object({
  nome: z.string().trim().min(2, 'Informe seu nome.').max(120, 'Nome muito longo.'),
  email,
  senha: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.').max(72, 'Senha muito longa.'),
  profissao: z.string().trim().min(2, 'Informe sua profissão.').max(80, 'Profissão muito longa.'),
})

export type RegistrarInput = z.infer<typeof registrarSchema>

export const loginSchema = z.object({
  email,
  senha: z.string().min(1, 'Informe a senha.'),
})

export type LoginInput = z.infer<typeof loginSchema>

export const atualizarPerfilSchema = z
  .object({
    nome: z.string().trim().min(2, 'Informe seu nome.').max(120, 'Nome muito longo.').optional(),
    profissao: z.string().trim().min(2, 'Informe sua profissão.').max(80, 'Profissão muito longa.').optional(),
  })
  .refine((dados) => dados.nome !== undefined || dados.profissao !== undefined, {
    message: 'Informe ao menos um campo para atualizar.',
  })

export type AtualizarPerfilInput = z.infer<typeof atualizarPerfilSchema>