/** Regras de negócio de autenticação e perfil. Não depende do Express. */

import bcrypt from 'bcrypt'
import { usuarioRepository, paraPublico } from '../repositories/usuario.repository'
import { prisma } from '../repositories/prisma'
import { gerarToken } from '../utils/jwt'
import {
  ConflictError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../errors'
import type {
  AlterarSenhaInput,
  AtualizarPerfilInput,
  LoginInput,
  PreferenciasInput,
  RegistrarInput,
} from '../dtos/auth.dto'
import type { UsuarioPublico } from '../dtos/usuario.dto'

const CUSTO_BCRYPT = 12
const MAX_TENTATIVAS_LOGIN = 5
const BLOQUEIO_LOGIN_MS = 15 * 60 * 1000

/** Hash descartável para igualar o custo do bcrypt quando o e-mail não existe. */
const HASH_FICTICIO = '$2b$12$f5Xt6GGpZ2muQ.Qx6Sia7ufsleko87W1hie4i/rjPHt8XelrASte.'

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

  /** Autentica por e-mail e senha, com bloqueio temporário por conta. */
  async login(dados: LoginInput): Promise<Sessao> {
    const usuario = await usuarioRepository.buscarPorEmail(dados.email)
    if (!usuario) {
      await bcrypt.compare(dados.senha, HASH_FICTICIO)
      throw new UnauthorizedError('E-mail ou senha incorretos.')
    }

    const agora = new Date()
    if (usuario.bloqueado_ate && usuario.bloqueado_ate > agora) {
      throw new TooManyRequestsError()
    }

    if (usuario.bloqueado_ate && usuario.bloqueado_ate <= agora) {
      await usuarioRepository.limparFalhasLogin(usuario.id)
      usuario.tentativas_login = 0
      usuario.bloqueado_ate = null
    }

    const confere = await bcrypt.compare(dados.senha, usuario.senha_hash)
    if (!confere) {
      const tentativas = usuario.tentativas_login + 1
      const bloquear = tentativas >= MAX_TENTATIVAS_LOGIN
      await usuarioRepository.registrarFalhaLogin(
        usuario.id,
        tentativas,
        bloquear ? new Date(agora.getTime() + BLOQUEIO_LOGIN_MS) : null,
      )

      if (bloquear) throw new TooManyRequestsError()
      throw new UnauthorizedError('E-mail ou senha incorretos.')
    }

    if (!usuario.ativo) {
      throw new UnauthorizedError('Esta conta está desativada. Fale com o administrador.')
    }

    await usuarioRepository.limparFalhasLogin(usuario.id)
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

  async atualizarPreferencias(usuarioId: string, preferencias: PreferenciasInput): Promise<unknown> {
    const usuario = await usuarioRepository.buscarPorId(usuarioId)
    if (!usuario) throw new NotFoundError('Usuário')
    const atualizado = await usuarioRepository.atualizarPerfil(usuarioId, { preferencias })
    return atualizado.preferencias ?? {}
  }

  /** Troca a senha e invalida todas as sessões antigas da conta. */
  async alterarSenha(usuarioId: string, dados: AlterarSenhaInput): Promise<void> {
    const usuario = await usuarioRepository.buscarPorId(usuarioId)
    if (!usuario) throw new NotFoundError('Usuário')

    const confere = await bcrypt.compare(dados.senha_atual, usuario.senha_hash)
    if (!confere) throw new UnauthorizedError('Senha atual incorreta.')

    const mesmaSenha = await bcrypt.compare(dados.senha_nova, usuario.senha_hash)
    if (mesmaSenha) throw new ConflictError('A nova senha deve ser diferente da senha atual.')

    await usuarioRepository.atualizarPerfil(usuarioId, {
      senha_hash: await bcrypt.hash(dados.senha_nova, CUSTO_BCRYPT),
    })
    await usuarioRepository.limparFalhasLogin(usuarioId)
    await prisma.usuario.update({
      where: { id: usuarioId },
      data: { token_version: { increment: 1 } },
    })
  }
}

export const authService = new AuthService()