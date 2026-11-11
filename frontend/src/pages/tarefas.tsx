/** Página de tarefas com visão de lista. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/auth'
import { ROTULOS_STATUS_TAREFA, ROTULOS_PRIORIDADE, COR_STATUS_TAREFA, COR_PRIORIDADE } from '../lib/constantes'
import { formatarData } from '../lib/format'
import { Plus, ListTodo } from 'lucide-react'
import type { MembroObra } from '../types/obras'

interface Obra { id: string; nome: string }
interface Responsavel { id: string; nome: string }

interface Tarefa {
  id: string
  titulo: string
  descricao: string
  status: string
  prioridade: string
  prazo: string | null
  obra: Obra
  responsavel: Responsavel | null
}

interface RespostaTarefas {
  dados: Tarefa[]
  paginacao: { pagina: number; limite: number; total: number; totalPaginas: number }
}

export function TarefasPage({ obraId }: { obraId?: string }) {
  const obraFixa = obraId ?? ''
  const { usuario } = useAuth()
  const [tarefas, setTarefas] = useState<Tarefa[]>([])
  const [obras, setObras] = useState<Obra[]>([])
  const [membros, setMembros] = useState<MembroObra[]>([])
  const [filtroObra, setFiltroObra] = useState(obraFixa)
  const [filtroStatus, setFiltroStatus] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [visao, setVisao] = useState<'lista' | 'kanban'>('lista')
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')
  const [form, setForm] = useState({ titulo: '', descricao: '', obraId: obraFixa, responsavelId: '', prioridade: 'MEDIA', prazo: '' })

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const params = new URLSearchParams()
      if (filtroObra) params.set('obraId', filtroObra)
      if (filtroStatus) params.set('status', filtroStatus)
      const qs = params.toString()
      const resposta = await api.get<RespostaTarefas>(`/tarefas${qs ? `?${qs}` : ''}`)
      setTarefas(resposta.dados)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar tarefas.')
    } finally {
      setCarregando(false)
    }
  }, [filtroObra, filtroStatus])

  useEffect(() => {
    carregar()
  }, [carregar])

  useEffect(() => {
    if (obraId) return
    api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {})
  }, [obraId])

  const obraSelecionada = form.obraId || obraFixa

  useEffect(() => {
    let ativo = true
    if (!obraSelecionada) {
      setMembros([])
      return
    }
    api.get<{ membros: MembroObra[] }>(`/obras/${obraSelecionada}/membros`)
      .then((r) => {
        if (!ativo) return
        setMembros(r.membros)
        setForm((f) => {
          if (f.responsavelId && r.membros.some((m) => m.usuario_id === f.responsavelId)) return f
          const padrao = r.membros.find((m) => m.usuario_id === usuario?.id)?.usuario_id ?? r.membros[0]?.usuario_id ?? ''
          return { ...f, responsavelId: padrao }
        })
      })
      .catch(() => {
        if (ativo) setMembros([])
      })
    return () => {
      ativo = false
    }
  }, [obraSelecionada, usuario?.id])

  const responsavelPadrao =
    membros.find((m) => m.usuario_id === usuario?.id)?.usuario_id ?? membros[0]?.usuario_id ?? ''

  async function handleCriar(e: FormEvent) {
    e.preventDefault()
    if (!obraSelecionada) {
      setErroForm('Selecione a obra.')
      return
    }
    if (!form.responsavelId) {
      setErroForm('Selecione o responsável.')
      return
    }
    setSalvando(true)
    setErroForm('')
    try {
      await api.post('/tarefas', {
        titulo: form.titulo,
        descricao: form.descricao || undefined,
        obra_id: obraSelecionada,
        responsavel_id: form.responsavelId,
        prioridade: form.prioridade,
        prazo: form.prazo || undefined,
      })
      setMostrarForm(false)
      setForm({ titulo: '', descricao: '', obraId: obraFixa, responsavelId: responsavelPadrao, prioridade: 'MEDIA', prazo: '' })
      carregar()
    } catch (err) {
      setErroForm((err as { mensagem?: string }).mensagem ?? 'Erro ao criar tarefa.')
    } finally {
      setSalvando(false)
    }
  }

  async function mudarStatus(id: string, status: string) {
    try {
      await api.patch(`/tarefas/${id}/status`, { status })
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao mover tarefa.')
    }
  }

  async function excluir(id: string) {
    if (!confirm('Excluir esta tarefa?')) return
    try {
      await api.delete(`/tarefas/${id}`)
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao excluir tarefa.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tarefas</h1>
          <p className="text-sm text-[var(--cor-texto-suave)]">{tarefas.length} tarefa{tarefas.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setMostrarForm(!mostrarForm)} className="flex items-center gap-2 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]">
          <Plus className="h-4 w-4" /> Nova tarefa
        </button>
      </div>

      {mostrarForm && (
        <form onSubmit={handleCriar} className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          {erroForm && <div className="mb-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erroForm}</div>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required placeholder="Título *" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            {!obraId && (
              <select required value={form.obraId} onChange={(e) => setForm({ ...form, obraId: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
                <option value="">Selecione a obra *</option>
                {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
              </select>
            )}
            <select required value={form.responsavelId} onChange={(e) => setForm({ ...form, responsavelId: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
              <option value="">Selecione o responsável *</option>
              {membros.map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.usuario.nome}</option>)}
            </select>
            <input placeholder="Descrição" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] sm:col-span-2" />
            <select value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
              {Object.entries(ROTULOS_PRIORIDADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input type="date" value={form.prazo} onChange={(e) => setForm({ ...form, prazo: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
          </div>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={salvando} className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50">
              {salvando ? 'Salvando…' : 'Criar tarefa'}
            </button>
            <button type="button" onClick={() => setMostrarForm(false)} className="rounded-[8px] border border-[var(--cor-borda)] px-4 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]">Cancelar</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {!obraId && (
          <select value={filtroObra} onChange={(e) => setFiltroObra(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
            <option value="">Todas as obras</option>
            {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        )}
        <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
          <option value="">Todos os status</option>
          {Object.entries(ROTULOS_STATUS_TAREFA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      <div className="flex gap-2">
        <button onClick={() => setVisao('lista')} className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium ${visao === 'lista' ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]' : 'border-[var(--cor-borda)] bg-[var(--cor-superficie)] text-[var(--cor-texto-suave)]'}`}>Lista</button>
        <button onClick={() => setVisao('kanban')} className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium ${visao === 'kanban' ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]' : 'border-[var(--cor-borda)] bg-[var(--cor-superficie)] text-[var(--cor-texto-suave)]'}`}>Kanban</button>
      </div>

      {carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : tarefas.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cor-borda)] py-16">
          <ListTodo className="mb-3 h-10 w-10 text-[var(--cor-texto-fraco)]" />
          <p className="text-sm text-[var(--cor-texto-suave)]">Nenhuma tarefa encontrada.</p>
        </div>
      ) : visao === 'kanban' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(['A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDA'] as const).map((status) => (
            <div key={status} className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-3">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold">{ROTULOS_STATUS_TAREFA[status]}</h3>
                <span className="rounded-full bg-[var(--cor-fundo)] px-2 py-0.5 text-xs text-[var(--cor-texto-suave)]">
                  {tarefas.filter((t) => t.status === status).length}
                </span>
              </div>
              <div className="space-y-2">
                {tarefas.filter((t) => t.status === status).map((t) => (
                  <div key={t.id} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] p-2.5">
                    <div className="text-sm font-medium">{t.titulo}</div>
                    <div className="text-xs text-[var(--cor-texto-fraco)]">{t.obra.nome}</div>
                    {t.responsavel && <div className="text-xs text-[var(--cor-texto-fraco)]">{t.responsavel.nome}</div>}
                    {t.prazo && <div className="text-xs text-[var(--cor-texto-suave)]">{formatarData(t.prazo)}</div>}
                    <div className="mt-2 flex gap-1">
                      {(['A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDA'] as const)
                        .filter((s) => s !== status)
                        .map((s) => (
                          <button key={s} onClick={() => mudarStatus(t.id, s)} className="rounded-[6px] bg-[var(--cor-primaria-suave)] px-2 py-0.5 text-[10px] font-medium text-[var(--cor-primaria)] hover:bg-[var(--cor-primaria)] hover:text-white">
                            → {ROTULOS_STATUS_TAREFA[s]}
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          <ul className="divide-y divide-[var(--cor-borda)]">
            {tarefas.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{t.titulo}</div>
                  <div className="text-xs text-[var(--cor-texto-fraco)]">
                    {t.obra.nome} {t.responsavel && `· ${t.responsavel.nome}`} {t.prazo && `· ${formatarData(t.prazo)}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_PRIORIDADE[t.prioridade] ?? ''}`}>
                    {ROTULOS_PRIORIDADE[t.prioridade] ?? t.prioridade}
                  </span>
                  <select
                    value={t.status}
                    onChange={(e) => mudarStatus(t.id, e.target.value)}
                    className={`rounded-full border-0 px-2 py-0.5 text-xs font-medium ${COR_STATUS_TAREFA[t.status] ?? ''}`}
                  >
                    {Object.entries(ROTULOS_STATUS_TAREFA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <button onClick={() => excluir(t.id)} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600">
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}