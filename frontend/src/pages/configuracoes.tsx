/** Página de configurações do usuário. */

import { useEffect, useState, type FormEvent } from 'react'
import { BadgeCheck, CalendarDays, KeyRound, ShieldCheck, SlidersHorizontal, UserRound } from 'lucide-react'

import { api } from '../services/api'
import { useAuth } from '../contexts/auth'
import { ROTULOS_PAPEL, ROTULOS_PLANO } from '../lib/constantes'

const PREFS_PADRAO = { calendario: true, financeiro: true, materiais: true, relatorios: true }

const ROTULOS_PREF: Record<string, string> = {
  calendario: 'Calendário',
  financeiro: 'Financeiro',
  materiais: 'Materiais',
  relatorios: 'Relatórios',
}

export function ConfiguracoesPage() {
  const { usuario, atualizarUsuario } = useAuth()
  const [prefs, setPrefs] = useState<Record<string, boolean>>(PREFS_PADRAO)

  useEffect(() => {
    api
      .get<{ preferencias: Record<string, boolean> | null }>('/auth/preferences')
      .then((r) => {
        if (r.preferencias) setPrefs((p) => ({ ...p, ...(r.preferencias as Record<string, boolean>) }))
      })
      .catch(() => {})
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
      setMsg('Senha alterada com sucesso. Suas outras sessões foram encerradas.')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao alterar senha.')
    } finally {
      setSalvando(false)
    }
  }

  const iniciais = (usuario?.nome ?? '?')
    .split(' ')
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase()

  return (
    <div className="max-w-5xl space-y-6">
      <header>
        <div className="rotulo-tecnico">Sistema · Conta</div>
        <h1 className="titulo-pagina mt-1">Configurações</h1>
        <p className="subtitulo-pagina">Perfil, segurança e preferências de visualização.</p>
      </header>

      {msg && (
        <div className="aviso aviso-sucesso" role="status">
          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {erro && (
        <div className="aviso aviso-erro" role="alert">
          <span>{erro}</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <section className="painel overflow-hidden">
            <div className="painel-cabecalho">
              <div className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-[var(--cor-primaria)]" />
                <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Informações da conta</h2>
              </div>
              <span className="rotulo-tecnico text-[8.5px]">Ficha do usuário</span>
            </div>
            <div className="p-4 sm:p-5">
              <div className="mb-5 flex items-center gap-3 border-b border-[var(--cor-borda)] pb-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--cor-primaria)] font-[var(--fonte-mono)] text-[12px] font-semibold text-white">
                  {iniciais}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-[var(--cor-texto)]">{usuario?.nome}</div>
                  <div className="truncate text-[11px] text-[var(--cor-texto-fraco)]">{usuario?.email}</div>
                </div>
                <span className="ml-auto rounded-full bg-[var(--cor-sucesso-suave)] px-2 py-0.5 font-[var(--fonte-mono)] text-[8px] font-semibold uppercase tracking-[0.08em] text-[var(--cor-sucesso)]">
                  {ROTULOS_PLANO[usuario?.plano ?? ''] ?? usuario?.plano}
                </span>
              </div>

              <form onSubmit={salvarPerfil} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="perfil-nome" className="campo-rotulo">Nome</label>
                    <input
                      id="perfil-nome"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      required
                      className="campo"
                    />
                  </div>
                  <div>
                    <label htmlFor="perfil-profissao" className="campo-rotulo">Profissão</label>
                    <input
                      id="perfil-profissao"
                      value={profissao}
                      onChange={(e) => setProfissao(e.target.value)}
                      className="campo"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={salvando} className="botao-primario">
                    {salvando ? 'Salvando…' : 'Salvar perfil'}
                  </button>
                </div>
              </form>
            </div>
          </section>

          <section className="painel overflow-hidden">
            <div className="painel-cabecalho">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[var(--cor-acento)]" />
                <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Alterar senha</h2>
              </div>
              <span className="rotulo-tecnico text-[8.5px]">Segurança</span>
            </div>
            <form onSubmit={alterarSenha} className="p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="senha-atual" className="campo-rotulo">Senha atual</label>
                  <input
                    id="senha-atual"
                    type="password"
                    autoComplete="current-password"
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    required
                    className="campo"
                  />
                </div>
                <div>
                  <label htmlFor="senha-nova" className="campo-rotulo">Nova senha</label>
                  <input
                    id="senha-nova"
                    type="password"
                    autoComplete="new-password"
                    value={senhaNova}
                    onChange={(e) => setSenhaNova(e.target.value)}
                    required
                    minLength={8}
                    className="campo"
                  />
                </div>
              </div>
              <p className="campo-ajuda mt-2">
                Ao alterar a senha, os demais tokens de acesso são invalidados automaticamente.
              </p>
              <div className="mt-4 flex justify-end">
                <button type="submit" disabled={salvando} className="botao-secundario">
                  {salvando ? 'Alterando…' : 'Alterar senha'}
                </button>
              </div>
            </form>
          </section>
        </div>

        <div className="space-y-4">
          <section className="painel overflow-hidden">
            <div className="painel-cabecalho">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--cor-acento)]" />
                <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Acesso</h2>
              </div>
            </div>
            <dl className="divide-y divide-[var(--cor-borda)]">
              <Info rotulo="Papel" valor={ROTULOS_PAPEL[usuario?.papel ?? ''] ?? usuario?.papel ?? '—'} />
              <Info rotulo="Plano" valor={ROTULOS_PLANO[usuario?.plano ?? ''] ?? usuario?.plano ?? '—'} />
              <Info
                rotulo="Membro desde"
                valor={
                  usuario?.criado_em
                    ? new Date(usuario.criado_em).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
                    : '—'
                }
              />
            </dl>
            <p className="border-t border-[var(--cor-borda)] px-4 py-3 text-[10.5px] leading-relaxed text-[var(--cor-texto-fraco)]">
              Papel e plano são definidos pela administração e não podem ser alterados por aqui.
            </p>
          </section>

          <section className="painel overflow-hidden">
            <div className="painel-cabecalho">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[var(--cor-primaria)]" />
                <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Módulos visíveis</h2>
              </div>
            </div>
            <div className="p-3">
              <div className="space-y-1.5">
                {Object.entries(prefs).map(([chave, valor]) => (
                  <label
                    key={chave}
                    className="flex cursor-pointer items-center justify-between rounded-[8px] px-2.5 py-2 transition-colors hover:bg-[var(--cor-hover)]"
                  >
                    <span className="flex items-center gap-2 text-[12px] text-[var(--cor-texto)]">
                      <CalendarDays className="h-3.5 w-3.5 text-[var(--cor-texto-fraco)]" />
                      {ROTULOS_PREF[chave] ?? chave}
                    </span>
                    <input
                      type="checkbox"
                      checked={valor}
                      onChange={(e) => {
                        const novo = { ...prefs, [chave]: e.target.checked }
                        setPrefs(novo)
                        api.put('/auth/preferences', { preferencias: novo }).catch(() => {})
                      }}
                      className="h-4 w-4 accent-[var(--cor-primaria)]"
                    />
                  </label>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

function Info({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
      <dt className="font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.1em] text-[var(--cor-texto-fraco)]">
        {rotulo}
      </dt>
      <dd className="text-right text-[11.5px] font-medium text-[var(--cor-texto)]">{valor}</dd>
    </div>
  )
}
