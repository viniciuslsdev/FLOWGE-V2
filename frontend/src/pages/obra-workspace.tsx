/** Workspace da obra: cabeçalho, abas dos módulos e conteúdo aninhado. */

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, Outlet, useLocation, useParams } from '@tanstack/react-router'
import { api } from '../services/api'
import { formatarMoeda } from '../lib/format'
import { ROTULOS_STATUS_OBRA, COR_STATUS_OBRA } from '../lib/constantes'
import { ArrowLeft, ArrowUpRight, MapPin, Wallet, ListTodo, TriangleAlert } from 'lucide-react'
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
    void carregar()
  }, [carregar])

  if (erro) {
    return (
      <div className="space-y-4">
        <Link to="/obras" className="link-tecnico">
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar às obras
        </Link>
        <div className="aviso aviso-erro" role="alert">{erro}</div>
      </div>
    )
  }

  if (!dados) return <WorkspaceEsqueleto />

  const { obra } = dados
  const financeiro = obra.orcamento > 0 ? Math.round((obra.valor_executado / obra.orcamento) * 100) : 0

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link to="/obras" className="link-tecnico">
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar às obras
        </Link>
        <span className="font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.14em] text-[var(--cor-texto-fraco)]">
          Obra · {obraId.slice(0, 8)}
        </span>
      </div>

      <section className="painel relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-[var(--cor-primaria)]" />
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 font-[var(--fonte-mono)] text-[8.5px] font-semibold uppercase tracking-[0.08em] ${
                  COR_STATUS_OBRA[obra.status] ?? ''
                }`}
              >
                {ROTULOS_STATUS_OBRA[obra.status] ?? obra.status}
              </span>
              <span className="font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.12em] text-[var(--cor-texto-fraco)]">
                {dados.contagens?.etapas ?? 0} etapas · {dados.membros?.length ?? 0} membros
              </span>
            </div>
            <h1 className="mt-2.5 font-[var(--fonte-titulo)] text-[clamp(1.5rem,3vw,2.15rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-[var(--cor-texto)]">
              {obra.nome}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[var(--cor-texto-suave)]">
              {obra.cliente && <span className="font-medium text-[var(--cor-texto)]">{obra.cliente}</span>}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {obra.cidade}/{obra.uf}
              </span>
              {obra.endereco && <span className="truncate text-[var(--cor-texto-fraco)]">{obra.endereco}</span>}
            </p>
          </div>

          <div className="flex items-center gap-4 lg:pl-6">
            <div className="relative flex h-[86px] w-[86px] shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(var(--cor-primaria) ${dados.progresso * 3.6}deg, var(--cor-superficie-3) 0deg)`,
              }}
            >
              <div className="flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full bg-[var(--cor-superficie)]">
                <span className="font-[var(--fonte-mono)] text-[19px] font-semibold leading-none tracking-[-0.06em] text-[var(--cor-texto)]">
                  {dados.progresso}
                  <span className="text-[10px] text-[var(--cor-texto-fraco)]">%</span>
                </span>
                <span className="mt-0.5 font-[var(--fonte-mono)] text-[7.5px] uppercase tracking-[0.1em] text-[var(--cor-texto-fraco)]">
                  execução
                </span>
              </div>
            </div>
            <div className="min-w-[120px]">
              <div className="rotulo-tecnico text-[8px]">Orçamento</div>
              <div className="mt-1 font-[var(--fonte-mono)] text-[14px] font-semibold tracking-[-0.03em] text-[var(--cor-texto)]">
                {formatarMoeda(obra.orcamento)}
              </div>
              <div className="mt-1 font-[var(--fonte-mono)] text-[8.5px] text-[var(--cor-texto-fraco)]">
                executado {formatarMoeda(obra.valor_executado)}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-[var(--cor-borda)] bg-[var(--cor-borda)] sm:grid-cols-4">
          <Metrica icone={<Wallet className="h-3.5 w-3.5" />} rotulo="Financeiro" valor={`${financeiro}%`} detalhe="do orçamento" />
          <Metrica icone={<ListTodo className="h-3.5 w-3.5" />} rotulo="Tarefas" valor={String(dados.contagens?.tarefas ?? 0)} detalhe="no total" />
          <Metrica
            icone={<TriangleAlert className="h-3.5 w-3.5" />}
            rotulo="Ocorrências"
            valor={String(dados.contagens?.ocorrenciasAbertas ?? 0)}
            detalhe="em aberto"
            alerta={(dados.contagens?.ocorrenciasAbertas ?? 0) > 0}
          />
          <Metrica icone={<ArrowUpRight className="h-3.5 w-3.5" />} rotulo="Etapas" valor={`${dados.contagens?.etapasConcluidas ?? 0}/${dados.contagens?.etapas ?? 0}`} detalhe="concluídas" />
        </div>
      </section>

      <nav
        className="sticky top-0 z-20 -mx-1 flex gap-0.5 overflow-x-auto rounded-[10px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]/95 p-1 shadow-[var(--sombra-1)] backdrop-blur-md"
        aria-label="Seções da obra"
      >
        {ABAS.map((aba, indice) => {
          const caminho = `/obras/${obraId}${aba.slug ? `/${aba.slug}` : ''}`
          const ativo = pathname === caminho || pathname === `${caminho}/`
          return (
            <Link
              key={aba.slug || 'geral'}
              to={aba.to}
              params={{ obraId }}
              aria-current={ativo ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-2.5 py-1.5 text-[11.5px] font-medium no-underline transition-colors ${
                ativo
                  ? 'bg-[var(--cor-texto)] text-[var(--cor-fundo)]'
                  : 'text-[var(--cor-texto-suave)] hover:bg-[var(--cor-hover)] hover:text-[var(--cor-texto)]'
              }`}
            >
              <span className={`font-[var(--fonte-mono)] text-[7.5px] ${ativo ? 'opacity-60' : 'text-[var(--cor-texto-fraco)]'}`}>
                {String(indice + 1).padStart(2, '0')}
              </span>
              {aba.label}
            </Link>
          )
        })}
      </nav>

      <Outlet />
    </div>
  )
}

function Metrica({
  icone,
  rotulo,
  valor,
  detalhe,
  alerta,
}: {
  icone: ReactNode
  rotulo: string
  valor: string
  detalhe: string
  alerta?: boolean
}) {
  return (
    <div className="flex items-center gap-3 bg-[var(--cor-superficie)] px-4 py-3">
      <span className={alerta ? 'text-[var(--cor-perigo)]' : 'text-[var(--cor-texto-fraco)]'}>{icone}</span>
      <div className="min-w-0">
        <div className="font-[var(--fonte-mono)] text-[8px] uppercase tracking-[0.1em] text-[var(--cor-texto-fraco)]">{rotulo}</div>
        <div className="mt-0.5 flex items-baseline gap-1">
          <span className="font-[var(--fonte-mono)] text-[13px] font-semibold tabular-nums text-[var(--cor-texto)]">{valor}</span>
          <span className="text-[9px] text-[var(--cor-texto-fraco)]">{detalhe}</span>
        </div>
      </div>
    </div>
  )
}

function WorkspaceEsqueleto() {
  return (
    <div className="space-y-5">
      <div className="esqueleto h-4 w-28" />
      <div className="esqueleto h-[210px]" />
      <div className="esqueleto h-10" />
      <div className="esqueleto h-[260px]" />
    </div>
  )
}
