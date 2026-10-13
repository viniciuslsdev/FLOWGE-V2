/** Contexto de autenticação: sessão, token e ações de login/logout. */

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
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

function lerUsuarioSalvo(): Usuario | null {
  if (typeof window === 'undefined') return null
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
  return obterToken() !== null
}