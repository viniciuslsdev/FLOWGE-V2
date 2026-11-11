/** Página de login. */

import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, Eye, EyeOff, KeyRound, Mail } from 'lucide-react'

import { estaAutenticado, useAuth } from '../contexts/auth'
import { AuthShell, LinkAcesso } from '../components/layout/auth-shell'

export function LoginPage() {
  const { login, usuario } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (usuario && estaAutenticado()) navigate({ to: '/dashboard' })
  }, [usuario, navigate])

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      await login(email, senha)
      navigate({ to: '/dashboard' })
    } catch (err) {
      const mensagem = (err as { mensagem?: string }).mensagem
      setErro(mensagem ?? 'Falha ao entrar. Verifique seus dados.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <AuthShell
      titulo="Entrar na prancheta"
      subtitulo="Use suas credenciais para retomar a operação."
      rodape={
        <>
          Ainda não tem conta? <LinkAcesso to="/registrar">Criar conta</LinkAcesso>
        </>
      }
    >
      {erro && (
        <div className="aviso aviso-erro mb-4" role="alert">
          {erro}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="campo-rotulo">
            E-mail
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="campo campo-icone"
              placeholder="seu@email.com.br"
            />
          </div>
        </div>

        <div>
          <label htmlFor="senha" className="campo-rotulo">
            Senha
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
            <input
              id="senha"
              type={mostrarSenha ? 'text' : 'password'}
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              className="campo campo-icone-acao"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setMostrarSenha((v) => !v)}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--cor-texto-fraco)] transition-colors hover:bg-[var(--cor-hover)] hover:text-[var(--cor-texto)]"
              aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
            >
              {mostrarSenha ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={carregando} className="botao-primario w-full">
          {carregando ? 'Entrando…' : 'Entrar'}
          {!carregando && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </AuthShell>
  )
}
