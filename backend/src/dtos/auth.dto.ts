/** Schemas Zod de entrada para autenticação e perfil. */

import { z } from 'zod'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(5, 'Informe um e-mail válido.')
  .max(160, 'E-mail muito longo.')
  .refine((valor) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor), 'Informe um e-mail válido.')

const senhaForte = z
  .string()
  .min(12, 'A senha deve ter pelo menos 12 caracteres.')
  .max(72, 'Senha muito longa.')
  .regex(/[a-z]/, 'A senha deve conter ao menos uma letra minúscula.')
  .regex(/[A-Z]/, 'A senha deve conter ao menos uma letra maiúscula.')
  .regex(/[0-9]/, 'A senha deve conter ao menos um número.')
  .regex(/[^A-Za-z0-9]/, 'A senha deve conter ao menos um caractere especial.')

export const registrarSchema = z.object({
  nome: z.string().trim().min(2, 'Informe seu nome.').max(120, 'Nome muito longo.'),
  email,
  senha: senhaForte,
  profissao: z.string().trim().min(2, 'Informe sua profissão.').max(80, 'Profissão muito longa.'),
})

export type RegistrarInput = z.infer<typeof registrarSchema>

export const loginSchema = z.object({
  email,
  senha: z.string().min(1, 'Informe a senha.').max(72, 'Senha muito longa.'),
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

export const alterarSenhaSchema = z.object({
  senha_atual: z.string().min(1, 'Informe a senha atual.').max(72, 'Senha muito longa.'),
  senha_nova: senhaForte,
})

export type AlterarSenhaInput = z.infer<typeof alterarSenhaSchema>

export const preferenciasSchema = z
  .record(z.string().max(64), z.unknown())
  .refine((valor) => {
    try {
      return JSON.stringify(valor).length <= 10_000
    } catch {
      return false
    }
  }, 'Preferências muito grandes.')

export type PreferenciasInput = z.infer<typeof preferenciasSchema>
