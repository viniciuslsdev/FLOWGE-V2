/** Página de equipes: membros agrupados por obra. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { api } from '../services/api'
import { ROTULOS_PAPEL } from '../lib/constantes'
import { Plus, Users, Mail } from 'lucide-react'

interface Obra { id: string; nome: string }

interface Membro {
  obra_id: string
  usuario_id: string
  funcao: string
  usuario: { id: string; nome: string; email: string; papel: string }
}

export function EquipesPage({ obraId }: { obraId?: string }) {
  const [obras, setObras] = useState<Obra[]>([])
  const [obraSel, setObraSel] = useState(obraId ?? '')
  const [membros, setMembros] = useState<Membro[]>([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')
  const [form, setForm] = useState({ email: '', funcao: 'Colaborador' })

  useEffect(() => {
    if (obraId) return
    api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {})
  }, [obraId])

  const carregar = useCallback(async () => {
    if (!obraSel) { setMembros([]); return }
    setCarregando(true)
    try {
      const r = await api.get<{ membros: Membro[] }>(`/obras/${obraSel}/membros`)
      setMembros(r.membros)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar membros.')
    } finally {
      setCarregando(false)
    }
  }, [obraSel])

  useEffect(() => { carregar() }, [carregar])

  async function handleAdicionar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErroForm('')
    try {
      await api.post(`/obras/${obraSel}/membros`, form)
      setMostrarForm(false)
      setForm({ email: '', funcao: 'Colaborador' })
      carregar()
    } catch (err) {
      setErroForm((err as { mensagem?: string }).mensagem ?? 'Erro ao adicionar membro.')
    } finally {
      setSalvando(false)
    }
  }

  async function remover(id: string) {
    if (!confirm('Remover este membro da equipe?')) return
    try {
      await api.delete(`/obras/${obraSel}/membros/${id}`)
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao remover membro.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Equipes</h1>
          <p className="text-sm text-[var(--cor-texto-suave)]">Membros por obra</p>
        </div>
        {obraSel && (
          <button onClick={() => setMostrarForm(!mostrarForm)} className="flex items-center gap-2 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]">
            <Plus className="h-4 w-4" /> Adicionar membro
          </button>
        )}
      </div>

      {!obraId && (
        <select value={obraSel} onChange={(e) => setObraSel(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
          <option value="">Selecione uma obra</option>
          {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
      )}

      {mostrarForm && obraSel && (
        <form onSubmit={handleAdicionar} className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          {erroForm && <div className="mb-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erroForm}</div>}
          <div className="flex flex-wrap gap-3">
            <input required type="email" placeholder="E-mail do membro *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="flex-1 min-w-52 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <select value={form.funcao} onChange={(e) => setForm({ ...form, funcao: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
              <option value="Colaborador">Colaborador</option>
              <option value="Responsável">Responsável</option>
              <option value="Visualizador">Visualizador</option>
            </select>
            <button type="submit" disabled={salvando} className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50">
              {salvando ? 'Adicionando…' : 'Adicionar'}
            </button>
          </div>
        </form>
      )}

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {!obraSel ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cor-borda)] py-16">
          <Users className="mb-3 h-10 w-10 text-[var(--cor-texto-fraco)]" />
          <p className="text-sm text-[var(--cor-texto-suave)]">Selecione uma obra para ver a equipe.</p>
        </div>
      ) : carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : membros.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Nenhum membro na equipe.</div>
      ) : (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          <ul className="divide-y divide-[var(--cor-borda)]">
            {membros.map((m) => (
              <li key={m.usuario_id} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cor-primaria-suave)] text-sm font-semibold text-[var(--cor-primaria)]">
                    {m.usuario.nome.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{m.usuario.nome}</div>
                    <div className="flex items-center gap-1 text-xs text-[var(--cor-texto-fraco)]">
                      <Mail className="h-3 w-3" /> {m.usuario.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[var(--cor-texto-suave)]">{ROTULOS_PAPEL[m.usuario.papel] ?? m.usuario.papel}</span>
                  <span className="rounded-full bg-[var(--cor-fundo)] px-2 py-0.5 text-xs text-[var(--cor-texto-suave)]">{m.funcao}</span>
                  <button onClick={() => remover(m.usuario.id)} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600">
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