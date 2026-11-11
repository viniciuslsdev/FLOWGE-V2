/** Página de login. */

import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { estaAutenticado, useAuth } from '../contexts/auth'

export function LoginPage() {
  const { login, usuario } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (usuario && estaAutenticado()) navigate({ to: '/dashboard' })
  }, [usuario, navigate])
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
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
    <div className="grade-tecnica flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[10px] bg-[var(--cor-primaria)] text-xl font-bold text-white">
            F
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">FlowGE</h1>
          <p className="mt-1 text-sm text-[var(--cor-texto-suave)]">
            Gestão profissional para engenharia civil
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Entrar</h2>

          {erro && (
            <div className="mb-4 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {erro}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] focus:ring-1 focus:ring-[var(--cor-primaria)]"
                placeholder="seu@email.com.br"
              />
            </div>

            <div>
              <label htmlFor="senha" className="mb-1 block text-sm font-medium">
                Senha
              </label>
              <input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] focus:ring-1 focus:ring-[var(--cor-primaria)]"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50"
            >
              {carregando ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-[var(--cor-texto-suave)]">
            Não tem conta?{' '}
            <a href="/registrar" className="font-medium text-[var(--cor-primaria)] no-underline hover:underline">
              Cadastre-se
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}