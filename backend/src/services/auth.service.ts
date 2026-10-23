/** Regras de negócio de autenticação e perfil. Não depende do Express. */

import bcrypt from 'bcrypt'
import { usuarioRepository, paraPublico } from '../repositories/usuario.repository'
import { gerarToken } from '../utils/jwt'
import { ConflictError, NotFoundError, UnauthorizedError } from '../errors'
import type {
  AtualizarPerfilInput,
  LoginInput,
  RegistrarInput,
} from '../dtos/auth.dto'
import type { UsuarioPublico } from '../dtos/usuario.dto'

const CUSTO_BCRYPT = 10

export interface Sessao {
  usuario: UsuarioPublico
  token: string
}

export class AuthService {
  /** Cria a conta. O cadastro próprio sempre começa ENGENHEIRO/FREE. */
  async registrar(dados: RegistrarInput): Promise<Sessao> {
    const existente = await usuarioRepository.buscarPorEmail(dados.email)
    if (existente) {
      throw new ConflictError('Já existe uma conta cadastrada com este e-mail.')
    }

    const usuario = await usuarioRepository.criar({
      nome: dados.nome,
      email: dados.email,
      senha_hash: await bcrypt.hash(dados.senha, CUSTO_BCRYPT),
      profissao: dados.profissao,
      papel: 'ENGENHEIRO',
      plano: 'FREE',
    })

    return { usuario: paraPublico(usuario), token: gerarToken(usuario) }
  }

  /** Autentica por e-mail e senha. */
  async login(dados: LoginInput): Promise<Sessao> {
    const usuario = await usuarioRepository.buscarPorEmail(dados.email)
    if (!usuario) throw new UnauthorizedError('E-mail ou senha incorretos.')

    const confere = await bcrypt.compare(dados.senha, usuario.senha_hash)
    if (!confere) throw new UnauthorizedError('E-mail ou senha incorretos.')

    if (!usuario.ativo) {
      throw new UnauthorizedError('Esta conta está desativada. Fale com o administrador.')
    }

    return { usuario: paraPublico(usuario), token: gerarToken(usuario) }
  }

  /** Sessão do usuário autenticado. */
  async obterSessao(usuarioId: string): Promise<UsuarioPublico> {
    const usuario = await usuarioRepository.buscarPorId(usuarioId)
    if (!usuario) throw new UnauthorizedError('Sessão inválida. Faça login novamente.')
    if (!usuario.ativo) throw new UnauthorizedError('Esta conta está desativada. Fale com o administrador.')
    return paraPublico(usuario)
  }

  /** Atualiza apenas nome e profissão: papel e plano não mudam pelo próprio usuário. */
  async atualizarPerfil(usuarioId: string, dados: AtualizarPerfilInput): Promise<UsuarioPublico> {
    const usuario = await usuarioRepository.buscarPorId(usuarioId)
    if (!usuario) throw new NotFoundError('Usuário')

    const atualizado = await usuarioRepository.atualizarPerfil(usuarioId, {
      ...(dados.nome !== undefined ? { nome: dados.nome } : {}),
      ...(dados.profissao !== undefined ? { profissao: dados.profissao } : {}),
    })

    return paraPublico(atualizado)
  }

  async obterPreferencias(usuarioId: string): Promise<unknown> {
    const usuario = await usuarioRepository.buscarPorId(usuarioId)
    if (!usuario) throw new NotFoundError('Usuário')
    return usuario.preferencias ?? {}
  }

  async atualizarPreferencias(usuarioId: string, preferencias: unknown): Promise<unknown> {
    const usuario = await usuarioRepository.buscarPorId(usuarioId)
    if (!usuario) throw new NotFoundError('Usuário')
    const atualizado = await usuarioRepository.atualizarPerfil(usuarioId, { preferencias })
    return atualizado.preferencias ?? {}
  }
}

export const authService = new AuthService()