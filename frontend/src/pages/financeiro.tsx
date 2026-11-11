/** Página de financeiro: lançamentos por obra. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { api } from '../services/api'
import { formatarMoeda, formatarData } from '../lib/format'
import { Plus, Wallet } from 'lucide-react'

interface Obra { id: string; nome: string }

interface Lancamento {
  id: string
  tipo: string
  categoria: string
  descricao: string
  valor: number
  data: string
}

export function FinanceiroPage({ obraId }: { obraId?: string }) {
  const [obras, setObras] = useState<Obra[]>([])
  const [obraSel, setObraSel] = useState(obraId ?? '')
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')
  const [form, setForm] = useState({ tipo: 'DESPESA', categoria: 'MATERIAL', descricao: '', valor: '', data: '' })

  useEffect(() => {
    if (obraId) return
    api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {})
  }, [obraId])

  const carregar = useCallback(async () => {
    if (!obraSel) { setLancamentos([]); return }
    setCarregando(true)
    try {
      const r = await api.get<{ lancamentos: Lancamento[] }>(`/lancamentos/obra/${obraSel}`)
      setLancamentos(r.lancamentos)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar lançamentos.')
    } finally {
      setCarregando(false)
    }
  }, [obraSel])

  useEffect(() => { carregar() }, [carregar])

  async function handleCriar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErroForm('')
    try {
      await api.post('/lancamentos', {
        obra_id: obraSel,
        tipo: form.tipo,
        categoria: form.categoria,
        descricao: form.descricao,
        valor: Number(form.valor),
        data: form.data || undefined,
      })
      setMostrarForm(false)
      setForm({ tipo: 'DESPESA', categoria: 'MATERIAL', descricao: '', valor: '', data: '' })
      carregar()
    } catch (err) {
      setErroForm((err as { mensagem?: string }).mensagem ?? 'Erro ao criar lançamento.')
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(id: string) {
    if (!confirm('Excluir este lançamento?')) return
    try {
      await api.delete(`/lancamentos/${id}`)
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao excluir.')
    }
  }

  const totalReceitas = lancamentos.filter((l) => l.tipo === 'RECEITA').reduce((s, l) => s + l.valor, 0)
  const totalDespesas = lancamentos.filter((l) => l.tipo === 'DESPESA').reduce((s, l) => s + l.valor, 0)
  const saldo = totalReceitas - totalDespesas

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="rotulo-tecnico">Operação · Financeiro</div>
          <h1 className="titulo-pagina mt-1">Financeiro</h1>
          <p className="subtitulo-pagina">Controle de receitas e despesas por obra</p>
        </div>
        {obraSel && (
          <button onClick={() => setMostrarForm(!mostrarForm)} className="flex items-center gap-2 botao-primario">
            <Plus className="h-4 w-4" /> Novo lançamento
          </button>
        )}
      </div>

      {!obraId && (
        <select value={obraSel} onChange={(e) => setObraSel(e.target.value)} className="campo">
          <option value="">Selecione uma obra</option>
          {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
      )}

      {obraSel && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="painel p-4">
            <div className="text-xs text-[var(--cor-texto-suave)]">Receitas</div>
            <div className="text-lg font-semibold text-emerald-600">{formatarMoeda(totalReceitas)}</div>
          </div>
          <div className="painel p-4">
            <div className="text-xs text-[var(--cor-texto-suave)]">Despesas</div>
            <div className="text-lg font-semibold text-red-600">{formatarMoeda(totalDespesas)}</div>
          </div>
          <div className="painel p-4">
            <div className="text-xs text-[var(--cor-texto-suave)]">Saldo</div>
            <div className={`text-lg font-semibold ${saldo >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatarMoeda(saldo)}</div>
          </div>
        </div>
      )}

      {mostrarForm && obraSel && (
        <form onSubmit={handleCriar} className="painel p-4">
          {erroForm && <div className="mb-3 aviso aviso-erro">{erroForm}</div>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })} className="campo">
              <option value="DESPESA">Despesa</option>
              <option value="RECEITA">Receita</option>
            </select>
            <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} className="campo">
              <option value="MATERIAL">Material</option>
              <option value="MAO_DE_OBRA">Mão de obra</option>
              <option value="EQUIPAMENTO">Equipamento</option>
              <option value="SERVICO">Serviço</option>
              <option value="OUTRO">Outro</option>
            </select>
            <input required placeholder="Descrição *" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className="campo" />
            <input required type="number" step="0.01" min="0.01" placeholder="Valor (R$) *" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} className="campo" />
            <input type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} className="campo" />
          </div>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={salvando} className="botao-primario">
              {salvando ? 'Salvando…' : 'Criar lançamento'}
            </button>
            <button type="button" onClick={() => setMostrarForm(false)} className="botao-fantasma">Cancelar</button>
          </div>
        </form>
      )}

      {erro && <div className="aviso aviso-erro">{erro}</div>}

      {!obraSel ? (
        <div className="flex flex-col items-center justify-center painel-plano border-dashed py-16">
          <Wallet className="mb-3 h-10 w-10 text-[var(--cor-texto-fraco)]" />
          <p className="text-sm text-[var(--cor-texto-suave)]">Selecione uma obra para ver os lançamentos.</p>
        </div>
      ) : carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : lancamentos.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Nenhum lançamento registrado.</div>
      ) : (
        <div className="painel">
          <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[var(--cor-borda)] text-left text-xs text-[var(--cor-texto-suave)]">
                <th className="px-4 py-2 font-medium">Data</th>
                <th className="px-4 py-2 font-medium">Descrição</th>
                <th className="px-4 py-2 font-medium">Categoria</th>
                <th className="px-4 py-2 text-right font-medium">Valor</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cor-borda)]">
              {lancamentos.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 text-xs text-[var(--cor-texto-suave)]">{formatarData(l.data)}</td>
                  <td className="px-4 py-2.5">{l.descricao}</td>
                  <td className="px-4 py-2.5 text-xs text-[var(--cor-texto-suave)]">{l.categoria.replace('_', ' ')}</td>
                  <td className={`px-4 py-2.5 text-right font-semibold ${l.tipo === 'DESPESA' ? 'text-red-600' : 'text-emerald-600'}`}>
                    {l.tipo === 'DESPESA' ? '−' : '+'} {formatarMoeda(l.valor)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button onClick={() => excluir(l.id)} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600">
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
            </div>
        </div>
      )}
    </div>
  )
}