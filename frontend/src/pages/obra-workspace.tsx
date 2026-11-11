/** Workspace da obra: cabeçalho, abas dos módulos e conteúdo aninhado. */

import { useCallback, useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useParams } from '@tanstack/react-router'
import { api } from '../services/api'
import { formatarMoeda } from '../lib/format'
import { ROTULOS_STATUS_OBRA, COR_STATUS_OBRA } from '../lib/constantes'
import { ArrowLeft } from 'lucide-react'
import type { ResumoObra } from '../types/obras'

const ABAS = [
  { to: '/obras/$obraId', slug: '', label: 'Visão geral' },
  { to: '/obras/$obraId/tarefas', slug: 'tarefas', label: 'Tarefas' },
  { to: '/obras/$obraId/ocorrencias', slug: 'ocorrencias', label: 'Ocorrências' },
  { to: '/obras/$obraId/equipe', slug: 'equipe', label: 'Equipe' },
  { to: '/obras/$obraId/documentos', slug: 'documentos', label: 'Documentos' },
  { to: '/obras/$obraId/financeiro', slug: 'financeiro', label: 'Financeiro' },
  { to: '/obras/$obraId/materiais', slug: 'materiais', label: 'Materiais' },
  { to: '/obras/$obraId/quadros', slug: 'quadros', label: 'Quadros' },
] as const

export function ObraWorkspacePage() {
  const { obraId } = useParams({ from: '/_app/obras/$obraId' })
  const { pathname } = useLocation()
  const [dados, setDados] = useState<ResumoObra | null>(null)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    try {
      setDados(await api.get<ResumoObra>(`/obras/${obraId}/resumo`))
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar obra.')
    }
  }, [obraId])

  useEffect(() => {
    carregar()
  }, [carregar])

  if (erro) {
    return (
      <div className="space-y-4">
        <Link to="/obras" className="inline-flex items-center gap-1 text-sm text-[var(--cor-texto-suave)] no-underline hover:text-[var(--cor-texto)]">
          <ArrowLeft className="h-4 w-4" /> Voltar às obras
        </Link>
        <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>
      </div>
    )
  }

  if (!dados) {
    return <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
  }

  const { obra } = dados

  return (
    <div className="space-y-6">
      <Link to="/obras" className="inline-flex items-center gap-1 text-sm text-[var(--cor-texto-suave)] no-underline hover:text-[var(--cor-texto)]">
        <ArrowLeft className="h-4 w-4" /> Voltar às obras
      </Link>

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

      <nav className="flex gap-1 overflow-x-auto border-b border-[var(--cor-borda)]" aria-label="Seções da obra">
        {ABAS.map((aba) => {
          const caminho = `/obras/${obraId}${aba.slug ? `/${aba.slug}` : ''}`
          const ativo = pathname === caminho
          return (
            <Link
              key={aba.slug || 'geral'}
              to={aba.to}
              params={{ obraId }}
              className={`whitespace-nowrap px-4 py-2 text-sm font-medium no-underline transition-colors ${
                ativo
                  ? 'border-b-2 border-[var(--cor-primaria)] text-[var(--cor-primaria)]'
                  : 'text-[var(--cor-texto-suave)] hover:text-[var(--cor-texto)]'
              }`}
            >
              {aba.label}
            </Link>
          )
        })}
      </nav>

      <Outlet />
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
