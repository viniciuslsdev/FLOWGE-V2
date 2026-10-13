/** Página de configurações do usuário. */

import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/auth'
import { ROTULOS_PAPEL, ROTULOS_PLANO } from '../lib/constantes'

export function ConfiguracoesPage() {
  const { usuario, atualizarUsuario } = useAuth()
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ calendario: true, financeiro: true, materiais: true, relatorios: true })

  useEffect(() => {
    api.get<{ preferencias: Record<string, boolean> | null }>('/auth/preferences').then((r) => {
      if (r.preferencias) setPrefs((p) => ({ ...p, ...(r.preferencias as Record<string, boolean>) }))
    }).catch(() => {})
  }, [])
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [profissao, setProfissao] = useState(usuario?.profissao ?? '')
  const [senhaAtual, setSenhaAtual] = useState('')
  const [senhaNova, setSenhaNova] = useState('')
  const [msg, setMsg] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function salvarPerfil(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setMsg('')
    setErro('')
    try {
      await api.patch('/auth/perfil', { nome, profissao })
      atualizarUsuario({ nome, profissao })
      setMsg('Perfil atualizado com sucesso.')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao atualizar perfil.')
    } finally {
      setSalvando(false)
    }
  }

  async function alterarSenha(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setMsg('')
    setErro('')
    try {
      await api.patch('/auth/senha', { senha_atual: senhaAtual, senha_nova: senhaNova })
      setSenhaAtual('')
      setSenhaNova('')
      setMsg('Senha alterada com sucesso.')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao alterar senha.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-sm text-[var(--cor-texto-suave)]">Gerencie seu perfil e preferências</p>
      </div>

      {msg && <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}
      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <h2 className="mb-1 text-sm font-semibold">Informações da conta</h2>
        <p className="mb-4 text-xs text-[var(--cor-texto-suave)]">
          Papel e plano são definidos pela administração e não podem ser alterados por você.
        </p>
        <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-xs text-[var(--cor-texto-suave)]">E-mail</div>
            <div className="font-medium">{usuario?.email}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--cor-texto-suave)]">Papel</div>
            <div className="font-medium">{ROTULOS_PAPEL[usuario?.papel ?? ''] ?? usuario?.papel}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--cor-texto-suave)]">Plano</div>
            <div className="font-medium">{ROTULOS_PLANO[usuario?.plano ?? ''] ?? usuario?.plano}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--cor-texto-suave)]">Membro desde</div>
            <div className="font-medium">
              {usuario?.criado_em ? new Date(usuario.criado_em).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—'}
            </div>
          </div>
        </div>

        <form onSubmit={salvarPerfil} className="space-y-3 border-t border-[var(--cor-borda)] pt-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Nome</label>
            <input value={nome} onChange={(e) => setNome(e.target.value)} required className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Profissão</label>
            <input value={profissao} onChange={(e) => setProfissao(e.target.value)} className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
          </div>
          <button type="submit" disabled={salvando} className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50">
            {salvando ? 'Salvando…' : 'Salvar perfil'}
          </button>
        </form>
      </div>

      <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <h2 className="mb-4 text-sm font-semibold">Alterar senha</h2>
        <form onSubmit={alterarSenha} className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Senha atual</label>
            <input type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} required className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Nova senha</label>
            <input type="password" value={senhaNova} onChange={(e) => setSenhaNova(e.target.value)} required minLength={8} className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
          </div>
          <button type="submit" disabled={salvando} className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50">
            {salvando ? 'Alterando…' : 'Alterar senha'}
          </button>
        </form>
      </div>
      <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <h2 className="mb-4 text-sm font-semibold">Preferências e módulos</h2>
        <div className="space-y-3">
          {Object.entries(prefs).map(([chave, valor]) => (
            <label key={chave} className="flex items-center justify-between rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2">
              <span className="text-sm capitalize">{chave}</span>
              <input
                type="checkbox"
                checked={valor}
                onChange={(e) => {
                  const novo = { ...prefs, [chave]: e.target.checked }
                  setPrefs(novo)
                  api.put('/auth/preferences', { preferencias: novo }).catch(() => {})
                }}
                className="h-4 w-4"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}