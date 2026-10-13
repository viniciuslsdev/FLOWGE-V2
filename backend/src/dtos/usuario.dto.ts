/** Contratos de saída do usuário (nunca inclui senha_hash). */

import type { Papel, Plano } from '../generated/prisma/client'

export interface UsuarioPublico {
  id: string
  nome: string
  email: string
  profissao: string
  papel: Papel
  plano: Plano
  criado_em: Date
  preferencias?: unknown
}