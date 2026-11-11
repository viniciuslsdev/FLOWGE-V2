/** Visão geral da obra: etapas do cronograma e resumo da equipe. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { api } from '../services/api'
import { ROTULOS_STATUS_ETAPA, COR_STATUS_ETAPA } from '../lib/constantes'
import { formatarData } from '../lib/format'
import { Plus, Trash2 } from 'lucide-react'
import type { ResumoObra } from '../types/obras'

export function ObraDetalhePage({ obraId }: { obraId: string }) {
  const [dados, setDados] = useState<ResumoObra | null>(null)
  const [erro, setErro] = useState('')
  const [aba, setAba] = useState<'etapas' | 'equipe'>('etapas')

  const carregar = useCallback(async () => {
    try {
      const data = await api.get<ResumoObra>(`/obras/${obraId}/resumo`)
      setDados(data)
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar obra.')
    }
  }, [obraId])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function criarEtapa(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    try {
      await api.post(`/obras/${obraId}/etapas`, {
        nome: form.get('nome'),
        ordem: Number(form.get('ordem')) || 1,
        data_prevista: form.get('data_prevista'),
      })
      e.currentTarget.reset()
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao criar etapa.')
    }
  }

  async function excluirEtapa(id: string) {
    if (!confirm('Excluir esta etapa?')) return
    try {
      await api.delete(`/etapas/${id}`)
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao excluir etapa.')
    }
  }

  if (erro) return <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>
  if (!dados) return <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>

  return (
    <div className="space-y-4">
      <div className="flex gap-1 overflow-x-auto border-b border-[var(--cor-borda)]">
        {(['etapas', 'equipe'] as const).map((a) => (
          <button
            key={a}
            onClick={() => setAba(a)}
            className={`whitespace-nowrap px-4 py-2 text-sm font-medium capitalize transition-colors ${
              aba === a
                ? 'border-b-2 border-[var(--cor-primaria)] text-[var(--cor-primaria)]'
                : 'text-[var(--cor-texto-suave)] hover:text-[var(--cor-texto)]'
            }`}
          >
            {a === 'etapas' ? 'Etapas' : 'Equipe'}
          </button>
        ))}
      </div>

      {aba === 'etapas' && (
        <div className="space-y-4">
          <form onSubmit={criarEtapa} className="flex flex-wrap gap-2">
            <input name="nome" required placeholder="Nome da etapa" className="min-w-48 flex-1 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input name="ordem" type="number" min={1} placeholder="Ordem" className="w-20 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input name="data_prevista" type="date" required className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <button type="submit" className="flex items-center gap-1 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]">
              <Plus className="h-4 w-4" /> Etapa
            </button>
          </form>
          <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
            {dados.etapas.length === 0 ? (
              <p className="p-4 text-sm text-[var(--cor-texto-fraco)]">Nenhuma etapa cadastrada.</p>
            ) : (
              <ul className="divide-y divide-[var(--cor-borda)]">
                {dados.etapas.map((etapa) => (
                  <li key={etapa.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--cor-fundo)] text-xs font-semibold">
                        {etapa.ordem}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{etapa.nome}</div>
                        {etapa.data_prevista && (
                          <div className="text-xs text-[var(--cor-texto-fraco)]">
                            Prevista para {formatarData(etapa.data_prevista)}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_STATUS_ETAPA[etapa.status] ?? ''}`}>
                        {ROTULOS_STATUS_ETAPA[etapa.status] ?? etapa.status}
                      </span>
                      <button onClick={() => excluirEtapa(etapa.id)} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {aba === 'equipe' && (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          {dados.membros.length === 0 ? (
            <p className="p-4 text-sm text-[var(--cor-texto-fraco)]">Nenhum membro na equipe.</p>
          ) : (
            <ul className="divide-y divide-[var(--cor-borda)]">
              {dados.membros.map((m) => (
                <li key={m.usuario_id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <div className="text-sm font-medium">{m.usuario.nome}</div>
                    <div className="text-xs text-[var(--cor-texto-fraco)]">{m.usuario.email}</div>
                  </div>
                  <span className="text-xs text-[var(--cor-texto-suave)]">{m.funcao}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-[var(--cor-borda)] px-4 py-3">
            <Link
              to="/obras/$obraId/equipe"
              params={{ obraId }}
              className="text-sm font-medium text-[var(--cor-primaria)] no-underline hover:underline"
            >
              Gerenciar equipe
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
