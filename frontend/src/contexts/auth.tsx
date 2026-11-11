/** Contexto de autenticação: sessão, token e ações de login/logout. */

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import { api, definirToken, limparToken, obterToken } from '../services/api'

export interface Usuario {
  id: string
  nome: string
  email: string
  profissao: string
  papel: string
  plano: string
  criado_em: string
}

interface AuthContextValue {
  usuario: Usuario | null
  carregando: boolean
  login: (email: string, senha: string) => Promise<void>
  registrar: (dados: { nome: string; email: string; senha: string; profissao: string }) => Promise<void>
  logout: () => void
  atualizarUsuario: (dados: Partial<Usuario>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const CHAVE_USUARIO = 'flowge_usuario'

function tokenExpirado(token: string): boolean {
  try {
    const payload = token.split('.')[1]
    if (!payload) return true
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return typeof json.exp === 'number' && json.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

function limparSessaoLocal(): void {
  limparToken()
  if (typeof window !== 'undefined') window.localStorage.removeItem(CHAVE_USUARIO)
}

function lerUsuarioSalvo(): Usuario | null {
  if (typeof window === 'undefined') return null
  const token = obterToken()
  if (!token || tokenExpirado(token)) {
    limparSessaoLocal()
    return null
  }
  const salvo = window.localStorage.getItem(CHAVE_USUARIO)
  if (!salvo) return null
  try {
    return JSON.parse(salvo) as Usuario
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => lerUsuarioSalvo())
  const [carregando] = useState(false)

  useEffect(() => {
    const aoExpirar = () => {
      setUsuario(null)
      window.localStorage.removeItem(CHAVE_USUARIO)
    }
    window.addEventListener('flowge:sessao-expirada', aoExpirar)
    return () => window.removeEventListener('flowge:sessao-expirada', aoExpirar)
  }, [])

  const salvarSessao = useCallback((u: Usuario, t: string) => {
    setUsuario(u)
    definirToken(t)
    window.localStorage.setItem(CHAVE_USUARIO, JSON.stringify(u))
  }, [])

  const login = useCallback(
    async (email: string, senha: string) => {
      const resposta = await api.post<{ usuario: Usuario; token: string }>('/auth/login', {
        email,
        senha,
      })
      salvarSessao(resposta.usuario, resposta.token)
    },
    [salvarSessao],
  )

  const registrar = useCallback(
    async (dados: { nome: string; email: string; senha: string; profissao: string }) => {
      const resposta = await api.post<{ usuario: Usuario; token: string }>('/auth/registrar', dados)
      salvarSessao(resposta.usuario, resposta.token)
    },
    [salvarSessao],
  )

  const logout = useCallback(() => {
    setUsuario(null)
    limparToken()
    window.localStorage.removeItem(CHAVE_USUARIO)
  }, [])

  const atualizarUsuario = useCallback((dados: Partial<Usuario>) => {
    setUsuario((atual) => {
      if (!atual) return atual
      const novo = { ...atual, ...dados }
      window.localStorage.setItem(CHAVE_USUARIO, JSON.stringify(novo))
      return novo
    })
  }, [])

  return (
    <AuthContext.Provider value={{ usuario, carregando, login, registrar, logout, atualizarUsuario }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return contexto
}

export function estaAutenticado(): boolean {
  if (typeof window === 'undefined') return false
  const token = obterToken()
  if (!token) return false
  if (tokenExpirado(token)) {
    limparSessaoLocal()
    return false
  }
  return true
}