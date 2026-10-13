/** Página de ocorrências. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { api } from '../services/api'
import { ROTULOS_STATUS_OCORRENCIA, ROTULOS_PRIORIDADE, COR_STATUS_OCORRENCIA, COR_PRIORIDADE } from '../lib/constantes'
import { formatarData } from '../lib/format'
import { Plus, AlertTriangle } from 'lucide-react'

interface Obra { id: string; nome: string }

interface Ocorrencia {
  id: string
  titulo: string
  descricao: string
  local: string
  data: string
  status: string
  prioridade: string
  obra: Obra
  responsavel: { nome: string } | null
}

interface RespostaOcorrencias {
  dados: Ocorrencia[]
  paginacao: { pagina: number; limite: number; total: number; totalPaginas: number }
}

export function OcorrenciasPage() {
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([])
  const [obras, setObras] = useState<Obra[]>([])
  const [filtroObra, setFiltroObra] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')
  const [form, setForm] = useState({ titulo: '', descricao: '', obraId: '', local: '', data: '', prioridade: 'MEDIA' })

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const params = new URLSearchParams()
      if (filtroObra) params.set('obraId', filtroObra)
      if (filtroStatus) params.set('status', filtroStatus)
      const qs = params.toString()
      const resposta = await api.get<RespostaOcorrencias>(`/ocorrencias${qs ? `?${qs}` : ''}`)
      setOcorrencias(resposta.dados)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar ocorrências.')
    } finally {
      setCarregando(false)
    }
  }, [filtroObra, filtroStatus])

  useEffect(() => { carregar() }, [carregar])
  useEffect(() => { api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {}) }, [])

  async function handleCriar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErroForm('')
    try {
      await api.post('/ocorrencias', {
        titulo: form.titulo,
        descricao: form.descricao || undefined,
        obra_id: form.obraId,
        local: form.local || undefined,
        data: form.data || undefined,
        prioridade: form.prioridade,
      })
      setMostrarForm(false)
      setForm({ titulo: '', descricao: '', obraId: '', local: '', data: '', prioridade: 'MEDIA' })
      carregar()
    } catch (err) {
      setErroForm((err as { mensagem?: string }).mensagem ?? 'Erro ao criar ocorrência.')
    } finally {
      setSalvando(false)
    }
  }

  async function mudarStatus(id: string, status: string) {
    try {
      await api.patch(`/ocorrencias/${id}`, { status })
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao atualizar status.')
    }
  }

  async function excluir(id: string) {
    if (!confirm('Excluir esta ocorrência?')) return
    try {
      await api.delete(`/ocorrencias/${id}`)
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao excluir.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ocorrências</h1>
          <p className="text-sm text-[var(--cor-texto-suave)]">{ocorrencias.length} ocorrência{ocorrencias.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setMostrarForm(!mostrarForm)} className="flex items-center gap-2 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]">
          <Plus className="h-4 w-4" /> Nova ocorrência
        </button>
      </div>

      {mostrarForm && (
        <form onSubmit={handleCriar} className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          {erroForm && <div className="mb-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erroForm}</div>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required placeholder="Título *" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <select required value={form.obraId} onChange={(e) => setForm({ ...form, obraId: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
              <option value="">Selecione a obra *</option>
              {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
            </select>
            <textarea placeholder="Descrição" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] sm:col-span-2" rows={2} />
            <input placeholder="Local (ex: 2º andar)" value={form.local} onChange={(e) => setForm({ ...form, local: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <div className="flex gap-2">
              <input type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} className="flex-1 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
              <select value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
                {Object.entries(ROTULOS_PRIORIDADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={salvando} className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50">
              {salvando ? 'Salvando…' : 'Criar ocorrência'}
            </button>
            <button type="button" onClick={() => setMostrarForm(false)} className="rounded-[8px] border border-[var(--cor-borda)] px-4 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]">Cancelar</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        <select value={filtroObra} onChange={(e) => setFiltroObra(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
          <option value="">Todas as obras</option>
          {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
        <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
          <option value="">Todos os status</option>
          {Object.entries(ROTULOS_STATUS_OCORRENCIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : ocorrencias.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cor-borda)] py-16">
          <AlertTriangle className="mb-3 h-10 w-10 text-[var(--cor-texto-fraco)]" />
          <p className="text-sm text-[var(--cor-texto-suave)]">Nenhuma ocorrência encontrada.</p>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          <ul className="divide-y divide-[var(--cor-borda)]">
            {ocorrencias.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{o.titulo}</div>
                  <div className="text-xs text-[var(--cor-texto-fraco)]">
                    {o.obra.nome} {o.local && `· ${o.local}`} · {formatarData(o.data)} {o.responsavel && `· ${o.responsavel.nome}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_PRIORIDADE[o.prioridade] ?? ''}`}>
                    {ROTULOS_PRIORIDADE[o.prioridade] ?? o.prioridade}
                  </span>
                  <select value={o.status} onChange={(e) => mudarStatus(o.id, e.target.value)} className={`rounded-full border-0 px-2 py-0.5 text-xs font-medium ${COR_STATUS_OCORRENCIA[o.status] ?? ''}`}>
                    {Object.entries(ROTULOS_STATUS_OCORRENCIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <button onClick={() => excluir(o.id)} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600">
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