/** Único ponto de acesso aos registros de usuário. */

import type { Papel, Plano, Usuario } from '../generated/prisma/client'
import { prisma } from './prisma'
import type { UsuarioPublico } from '../dtos/usuario.dto'

/** Remove o hash da senha antes de qualquer saída da API. */
export function paraPublico(usuario: Usuario): UsuarioPublico {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    profissao: usuario.profissao,
    papel: usuario.papel,
    plano: usuario.plano,
    criado_em: usuario.criado_em,
    preferencias: usuario.preferencias,
  }
}

export interface NovoUsuario {
  nome: string
  email: string
  senha_hash: string
  profissao: string
  papel: Papel
  plano: Plano
}

export class UsuarioRepository {
  async criar(dados: NovoUsuario): Promise<Usuario> {
    return prisma.usuario.create({ data: dados })
  }

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    return prisma.usuario.findUnique({ where: { email } })
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    return prisma.usuario.findUnique({ where: { id } })
  }

  async atualizarPerfil(id: string, dados: { nome?: string; profissao?: string; preferencias?: any }): Promise<Usuario> {
    return prisma.usuario.update({ where: { id }, data: dados })
  }
}

export const usuarioRepository = new UsuarioRepository()