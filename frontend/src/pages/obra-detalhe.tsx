/** Detalhe de uma obra: informações, etapas, membros, tarefas e ocorrências. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { useParams } from '@tanstack/react-router'
import { api } from '../services/api'
import { ROTULOS_STATUS_OBRA, ROTULOS_STATUS_TAREFA, COR_STATUS_OBRA, COR_STATUS_TAREFA } from '../lib/constantes'
import { formatarMoeda, formatarData } from '../lib/format'
import { Plus, Trash2, ArrowLeft } from 'lucide-react'


interface Etapa {
  id: string
  nome: string
  ordem: number
  status: string
  data_inicio: string | null
  data_fim: string | null
}

interface Membro {
  id: string
  usuario: { id: string; nome: string; email: string; papel: string }
  papel_na_obra: string
}

interface Tarefa {
  id: string
  titulo: string
  status: string
  prioridade: string
  prazo: string | null
  responsavel?: { nome: string }
}

interface Ocorrencia {
  id: string
  titulo: string
  status: string
  prioridade: string
  data: string
}

interface ObraDetalhe {
  obra: {
    id: string
    nome: string
    cliente: string
    endereco: string
    cidade: string
    uf: string
    status: string
    progresso: number
    orcamento: number
    data_inicio: string | null
    data_fim: string | null
    dono: { id: string; nome: string }
  }
  progresso: number
  etapas: Etapa[]
  membros: Membro[]
  contagens: { tarefas: number; ocorrenciasAbertas: number }
}

export function ObraDetalhePage() {
  const { obraId } = useParams({ from: '/_app/obras/$obraId' })
  const [dados, setDados] = useState<ObraDetalhe | null>(null)
  const [erro, setErro] = useState('')
  const [aba, setAba] = useState<'etapas' | 'membros'>('etapas')

  const carregar = useCallback(async () => {
    try {
      const data = await api.get<ObraDetalhe>(`/obras/${obraId}/resumo`)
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
      })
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

  const { obra } = dados

  return (
    <div className="space-y-6">
      <a href="/obras" className="inline-flex items-center gap-1 text-sm text-[var(--cor-texto-suave)] no-underline hover:text-[var(--cor-texto)]">
        <ArrowLeft className="h-4 w-4" /> Voltar às obras
      </a>

      <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{obra.nome}</h1>
            <p className="mt-1 text-sm text-[var(--cor-texto-suave)]">
              {obra.cliente} · {obra.cidade}/{obra.uf}
            </p>
            <p className="text-xs text-[var(--cor-texto-fraco)]">{obra.endereco}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${COR_STATUS_OBRA[obra.status] ?? ''}`}>
            {ROTULOS_STATUS_OBRA[obra.status] ?? obra.status}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Info rotulo="Progresso" valor={`${dados.progresso}%`} />
          <Info rotulo="Orçamento" valor={formatarMoeda(obra.orcamento)} />
          <Info rotulo="Tarefas" valor={String(dados.contagens?.tarefas ?? 0)} />
          <Info rotulo="Ocorrências abertas" valor={String(dados.contagens?.ocorrenciasAbertas ?? 0)} />
        </div>

        <div className="mt-4">
          <div className="h-2 rounded-full bg-[var(--cor-fundo)]">
            <div className="h-full rounded-full bg-[var(--cor-primaria)] transition-all" style={{ width: `${dados.progresso}%` }} />
          </div>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-[var(--cor-borda)]">
        {(['etapas', 'membros'] as const).map((a) => (
          <button
            key={a}
            onClick={() => setAba(a)}
            className={`whitespace-nowrap px-4 py-2 text-sm font-medium capitalize transition-colors ${
              aba === a
                ? 'border-b-2 border-[var(--cor-primaria)] text-[var(--cor-primaria)]'
                : 'text-[var(--cor-texto-suave)] hover:text-[var(--cor-texto)]'
            }`}
          >
            {a === 'etapas' ? 'Etapas' : 'Membros'}
          </button>
        ))}
      </div>

      {aba === 'etapas' && (
        <div className="space-y-4">
          <form onSubmit={criarEtapa} className="flex gap-2">
            <input name="nome" required placeholder="Nome da etapa" className="flex-1 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <input name="ordem" type="number" min={1} placeholder="Ordem" className="w-20 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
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
                  <li key={etapa.id} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--cor-fundo)] text-xs font-semibold">
                        {etapa.ordem}
                      </span>
                      <span className="text-sm font-medium">{etapa.nome}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--cor-texto-suave)]">{etapa.status}</span>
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

      {aba === 'membros' && (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          {dados.membros.length === 0 ? (
            <p className="p-4 text-sm text-[var(--cor-texto-fraco)]">Nenhum membro na equipe.</p>
          ) : (
            <ul className="divide-y divide-[var(--cor-borda)]">
              {dados.membros.map((m) => (
                <li key={m.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <div className="text-sm font-medium">{m.usuario.nome}</div>
                    <div className="text-xs text-[var(--cor-texto-fraco)]">{m.usuario.email}</div>
                  </div>
                  <span className="text-xs text-[var(--cor-texto-suave)]">{m.papel_na_obra}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function Info({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <div className="text-xs text-[var(--cor-texto-suave)]">{rotulo}</div>
      <div className="text-sm font-semibold">{valor}</div>
    </div>
  )
}