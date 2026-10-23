/** Página de lista de obras. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'

import { api } from '../services/api'
import { ROTULOS_STATUS_OBRA, COR_STATUS_OBRA } from '../lib/constantes'
import { Plus, Search, Building2 } from 'lucide-react'

interface Obra {
  id: string
  nome: string
  cidade: string
  uf: string
  status: string
  progresso: number
  endereco: string
  cliente: string
  criado_em: string
}

export function ObrasPage() {
  const [obras, setObras] = useState<Obra[]>([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState({ nome: '', cidade: '', uf: '', endereco: '', cliente: '', orcamento: '', data_inicio: '' })
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const params = busca ? `?busca=${encodeURIComponent(busca)}` : ''
      const resposta = await api.get<{ obras: Obra[] }>(`/obras${params}`)
      setObras(resposta.obras)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar obras.')
    } finally {
      setCarregando(false)
    }
  }, [busca])

  useEffect(() => {
    const timer = setTimeout(carregar, 300)
    return () => clearTimeout(timer)
  }, [carregar])

  async function handleCriar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErroForm('')
    try {
      await api.post('/obras', {
        ...form,
        orcamento: Number(form.orcamento),
        data_inicio: form.data_inicio || undefined,
      })
      setMostrarForm(false)
      setForm({ nome: '', cidade: '', uf: '', endereco: '', cliente: '', orcamento: '', data_inicio: '' })
      carregar()
    } catch (err) {
      setErroForm((err as { mensagem?: string }).mensagem ?? 'Erro ao criar obra.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Obras</h1>
          <p className="text-sm text-[var(--cor-texto-suave)]">
            {obras.length} obra{obras.length !== 1 ? 's' : ''} cadastrada{obras.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => setMostrarForm(!mostrarForm)}
          className="flex items-center gap-2 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--cor-primaria-forte)]"
        >
          <Plus className="h-4 w-4" />
          Nova obra
        </button>
      </div>

      {mostrarForm && (
        <form onSubmit={handleCriar} className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          {erroForm && (
            <div className="mb-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {erroForm}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input required placeholder="Nome da obra *" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input placeholder="Cliente" value={form.cliente} onChange={(e) => setForm({ ...form, cliente: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input placeholder="Endereço" value={form.endereco} onChange={(e) => setForm({ ...form, endereco: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input required placeholder="Cidade *" value={form.cidade} onChange={(e) => setForm({ ...form, cidade: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input required placeholder="UF *" maxLength={2} value={form.uf} onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input type="number" placeholder="Orçamento (R$)" value={form.orcamento} onChange={(e) => setForm({ ...form, orcamento: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input type="date" value={form.data_inicio} onChange={(e) => setForm({ ...form, data_inicio: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
          </div>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={salvando} className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50">
              {salvando ? 'Salvando…' : 'Criar obra'}
            </button>
            <button type="button" onClick={() => setMostrarForm(false)} className="rounded-[8px] border border-[var(--cor-borda)] px-4 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]">
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar obras por nome, cidade ou cliente…"
          className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] py-2 pl-10 pr-3 text-sm outline-none focus:border-[var(--cor-primaria)]"
        />
      </div>

      {erro && (
        <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>
      )}

      {carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : obras.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cor-borda)] py-16">
          <Building2 className="mb-3 h-10 w-10 text-[var(--cor-texto-fraco)]" />
          <p className="text-sm text-[var(--cor-texto-suave)]">Nenhuma obra encontrada.</p>
          <button onClick={() => setMostrarForm(true)} className="mt-3 text-sm font-medium text-[var(--cor-primaria)] hover:underline">
            Criar primeira obra
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {obras.map((obra) => (
            <a
              key={obra.id}
              href={`/obras/${obra.id}`}
              className="block rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4 no-underline transition-shadow hover:shadow-md"
            >
              <div className="mb-2 flex items-start justify-between">
                <h3 className="text-sm font-semibold text-[var(--cor-texto)]">{obra.nome}</h3>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_STATUS_OBRA[obra.status] ?? ''}`}>
                  {ROTULOS_STATUS_OBRA[obra.status] ?? obra.status}
                </span>
              </div>
              <p className="text-xs text-[var(--cor-texto-suave)]">
                {obra.cidade}/{obra.uf} {obra.cliente && `· ${obra.cliente}`}
              </p>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs text-[var(--cor-texto-suave)]">
                  <span>Progresso</span>
                  <span className="font-medium">{obra.progresso}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--cor-fundo)]">
                  <div className="h-full rounded-full bg-[var(--cor-primaria)]" style={{ width: `${obra.progresso}%` }} />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}