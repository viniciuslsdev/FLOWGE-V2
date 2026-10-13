/** Página de cadastro. */

import { useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from '../contexts/auth'

export function RegistrarPage() {
  const { registrar } = useAuth()
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [profissao, setProfissao] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      await registrar({ nome, email, senha, profissao })
      navigate({ to: '/dashboard' })
    } catch (err) {
      const mensagem = (err as { mensagem?: string }).mensagem
      setErro(mensagem ?? 'Falha ao criar conta.')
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
          <h1 className="text-2xl font-semibold tracking-tight">Criar conta</h1>
          <p className="mt-1 text-sm text-[var(--cor-texto-suave)]">
            Comece a gerenciar suas obras hoje
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 shadow-sm">
          {erro && (
            <div className="mb-4 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {erro}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="nome" className="mb-1 block text-sm font-medium">Nome completo</label>
              <input
                id="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] focus:ring-1 focus:ring-[var(--cor-primaria)]"
                placeholder="Seu nome"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium">E-mail</label>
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
              <label htmlFor="profissao" className="mb-1 block text-sm font-medium">Profissão</label>
              <input
                id="profissao"
                value={profissao}
                onChange={(e) => setProfissao(e.target.value)}
                required
                className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] focus:ring-1 focus:ring-[var(--cor-primaria)]"
                placeholder="Engenharia Civil"
              />
            </div>

            <div>
              <label htmlFor="senha" className="mb-1 block text-sm font-medium">Senha</label>
              <input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                minLength={8}
                className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] focus:ring-1 focus:ring-[var(--cor-primaria)]"
                placeholder="Mínimo 8 caracteres"
              />
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50"
            >
              {carregando ? 'Criando conta…' : 'Criar conta'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-[var(--cor-texto-suave)]">
            Já tem conta?{' '}
            <a href="/" className="font-medium text-[var(--cor-primaria)] no-underline hover:underline">
              Entrar
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}