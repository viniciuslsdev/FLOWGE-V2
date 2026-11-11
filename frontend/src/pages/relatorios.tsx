/** Página de relatórios: resumo consolidado por obra. */

import { useEffect, useState, useCallback } from 'react'
import { api } from '../services/api'
import { formatarMoeda } from '../lib/format'
import { ROTULOS_STATUS_OBRA, COR_STATUS_OBRA } from '../lib/constantes'
import { FileText, TrendingUp, TrendingDown } from 'lucide-react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'

interface ObraRelatorio {
  id: string
  nome: string
  cidade: string
  uf: string
  status: string
  progresso: number
  orcamento: number
  valor_executado: number
  cliente: string
}

export function RelatoriosPage({ embutido = false }: { embutido?: boolean }) {
  const [obras, setObras] = useState<ObraRelatorio[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const r = await api.get<{ obras: ObraRelatorio[] }>('/obras')
      setObras(r.obras)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar relatórios.')
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => { carregar() }, [carregar])

  const totalOrcamento = obras.reduce((s, o) => s + Number(o.orcamento), 0)
  const totalExecutado = obras.reduce((s, o) => s + Number(o.valor_executado), 0)
  const progressoMedio = obras.length ? Math.round(obras.reduce((s, o) => s + o.progresso, 0) / obras.length) : 0
  const percentualGasto = totalOrcamento ? Math.round((totalExecutado / totalOrcamento) * 100) : 0

  return (
    <div className="space-y-6">
      {!embutido && (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Relatórios</h1>
          <p className="text-sm text-[var(--cor-texto-suave)]">Consolidado de progresso e custos</p>
        </div>
      )}

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--cor-texto-suave)]"><FileText className="h-4 w-4" /> Total de obras</div>
              <div className="mt-1 text-xl font-semibold">{obras.length}</div>
            </div>
            <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--cor-texto-suave)]"><TrendingUp className="h-4 w-4" /> Orçamento total</div>
              <div className="mt-1 text-xl font-semibold">{formatarMoeda(totalOrcamento)}</div>
            </div>
            <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--cor-texto-suave)]"><TrendingDown className="h-4 w-4" /> Executado</div>
              <div className="mt-1 text-xl font-semibold text-red-600">{formatarMoeda(totalExecutado)}</div>
            </div>
            <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
              <div className="text-xs text-[var(--cor-texto-suave)]">% do orçamento</div>
              <div className="mt-1 text-xl font-semibold">{percentualGasto}%</div>
              <div className="mt-1 h-1.5 rounded-full bg-[var(--cor-fundo)]">
                <div className="h-full rounded-full bg-[var(--cor-primaria)]" style={{ width: `${Math.min(percentualGasto, 100)}%` }} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
              <h2 className="mb-3 text-sm font-semibold">Distribuição por status</h2>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={Object.entries(obras.reduce((acc: Record<string, number>, o) => { acc[o.status] = (acc[o.status] ?? 0) + 1; return acc }, {})).map(([name, value]) => ({ name, value }))} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {Object.keys(obras.reduce((acc: Record<string, number>, o) => { acc[o.status] = (acc[o.status] ?? 0) + 1; return acc }, {})).map((_, i) => (
                      <Cell key={i} fill={['#1f4fd8', '#128a4b', '#a86a05', '#c62828'][i % 4]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
              <h2 className="mb-3 text-sm font-semibold">Orçamento vs Executado</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={obras.map((o) => ({ nome: o.nome.slice(0, 12), orcamento: Number(o.orcamento), executado: Number(o.valor_executado) }))}>
                  <XAxis dataKey="nome" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="orcamento" fill="#1f4fd8" name="Orçamento" />
                  <Bar dataKey="executado" fill="#c62828" name="Executado" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
            <div className="border-b border-[var(--cor-borda)] px-4 py-3">
              <h2 className="text-sm font-semibold">Detalhamento por obra</h2>
              <p className="text-xs text-[var(--cor-texto-suave)]">Progresso médio: {progressoMedio}%</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-[var(--cor-borda)] text-left text-xs text-[var(--cor-texto-suave)]">
                  <th className="px-4 py-2 font-medium">Obra</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium">Progresso</th>
                  <th className="px-4 py-2 text-right font-medium">Orçamento</th>
                  <th className="px-4 py-2 text-right font-medium">Executado</th>
                  <th className="px-4 py-2 text-right font-medium">% Gasto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cor-borda)]">
                {obras.map((o) => {
                  const pct = Number(o.orcamento) ? Math.round((Number(o.valor_executado) / Number(o.orcamento)) * 100) : 0
                  return (
                    <tr key={o.id}>
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{o.nome}</div>
                        <div className="text-xs text-[var(--cor-texto-fraco)]">{o.cidade}/{o.uf} · {o.cliente}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_STATUS_OBRA[o.status] ?? ''}`}>
                          {ROTULOS_STATUS_OBRA[o.status] ?? o.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-xs font-medium">{o.progresso}%</span>
                          <div className="h-1.5 w-12 rounded-full bg-[var(--cor-fundo)]">
                            <div className="h-full rounded-full bg-[var(--cor-primaria)]" style={{ width: `${o.progresso}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">{formatarMoeda(o.orcamento)}</td>
                      <td className="px-4 py-2.5 text-right text-red-600">{formatarMoeda(o.valor_executado)}</td>
                      <td className={`px-4 py-2.5 text-right font-semibold ${pct > 90 ? 'text-red-600' : 'text-[var(--cor-texto)]'}`}>{pct}%</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}