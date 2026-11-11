/** Página de cadastro. */

import { useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, Briefcase, Eye, EyeOff, KeyRound, Mail, UserRound } from 'lucide-react'

import { useAuth } from '../contexts/auth'
import { AuthShell, LinkAcesso } from '../components/layout/auth-shell'

export function RegistrarPage() {
  const { registrar } = useAuth()
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [profissao, setProfissao] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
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
    <AuthShell
      titulo="Abrir nova prancheta"
      subtitulo="Crie sua conta e comece a organizar suas obras."
      rodape={
        <>
          Já tem conta? <LinkAcesso to="/">Entrar</LinkAcesso>
        </>
      }
    >
      {erro && (
        <div className="aviso aviso-erro mb-4" role="alert">
          {erro}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="nome" className="campo-rotulo">
            Nome completo
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
            <input
              id="nome"
              autoComplete="name"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
              className="campo campo-icone"
              placeholder="Seu nome"
            />
          </div>
        </div>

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

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="profissao" className="campo-rotulo">
              Profissão
            </label>
            <div className="relative">
              <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
              <input
                id="profissao"
                autoComplete="organization-title"
                value={profissao}
                onChange={(e) => setProfissao(e.target.value)}
                required
                className="campo campo-icone"
                placeholder="Engenharia Civil"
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
                autoComplete="new-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                minLength={8}
                className="campo campo-icone-acao"
                placeholder="Mín. 8 caracteres"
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
        </div>

        <p className="campo-ajuda">
          A senha deve ter ao menos 8 caracteres. Você poderá alterá-la depois em Configurações.
        </p>

        <button type="submit" disabled={carregando} className="botao-primario w-full">
          {carregando ? 'Criando conta…' : 'Criar conta'}
          {!carregando && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </AuthShell>
  )
}
