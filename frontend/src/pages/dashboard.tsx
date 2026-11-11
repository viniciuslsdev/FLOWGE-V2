/** Dashboard: leitura operacional da carteira de obras. */

import { useEffect, useState, useCallback, type ReactNode } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import {
  Building2,
  ListTodo,
  AlertTriangle,
  Clock3,
  ArrowRight,
  SquareKanban,
  Star,
  Plus,
  Activity,
  CircleAlert,
  CalendarDays,
  TrendingUp,
} from 'lucide-react'

import { api } from '../services/api'
import { quadrosApi } from '../services/quadros'
import { useAuth } from '../contexts/auth'
import { tempoRelativo } from '../lib/format'
import { ROTULOS_STATUS_OBRA, COR_STATUS_OBRA } from '../lib/constantes'
import { obterCorQuadro } from './Quadros'
import { CalendarioPage } from './calendario'
import { RelatoriosPage } from './relatorios'
import { PainelAvisos } from '../components/dashboard/painel-avisos'
import type { QuadroListagem } from '../types/quadros'

interface ObraResumo {
  id: string
  nome: string
  status: string
  progresso: number
  cidade: string
  uf: string
}

interface Tarefa {
  id: string
  titulo: string
  status: string
  prioridade: string
  prazo: string | null
  obra?: { nome: string }
}

interface Atividade {
  id: string
  descricao: string
  criado_em: string
  usuario: { nome: string }
  obra: { nome: string }
}

interface DashboardData {
  contagens: {
    obrasAtivas: number
    obrasPlanejamento: number
    tarefasPendentes: number
    tarefasVencendoHoje: number
    tarefasAtrasadas: number
    tarefasCriticas: number
    ocorrenciasAbertas: number
  }
  obras: ObraResumo[]
  proximasTarefas: Tarefa[]
  atividades: Atividade[]
}

const ABAS_DASHBOARD = [
  { id: 'geral', rotulo: 'Visão geral' },
  { id: 'calendario', rotulo: 'Calendário' },
  { id: 'relatorios', rotulo: 'Relatórios' },
] as const

export function DashboardPage() {
  const { aba = 'geral' } = useSearch({ from: '/_app/dashboard' })
  const navigate = useNavigate()
  const { usuario } = useAuth()
  const [mostrarOnboarding, setMostrarOnboarding] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('flowge.onboarding') !== 'concluido',
  )
  const [dados, setDados] = useState<DashboardData | null>(null)
  const [quadros, setQuadros] = useState<QuadroListagem[]>([])
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(true)

  const carregar = useCallback(async () => {
    try {
      const [data, quadrosResposta] = await Promise.all([
        api.get<DashboardData>('/dashboard'),
        quadrosApi.listar().catch(() => ({ quadros: [] as QuadroListagem[] })),
      ])
      setDados(data)
      setQuadros(quadrosResposta.quadros)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar dashboard.')
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void carregar()
    const intervalo = window.setInterval(() => {
      void carregar()
    }, 60000)
    return () => window.clearInterval(intervalo)
  }, [carregar])

  if (carregando) return <DashboardEsqueleto />

  if (erro) {
    return (
      <div className="aviso aviso-erro">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{erro}</span>
      </div>
    )
  }

  const c = dados?.contagens
  const dataAtual = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  })

  return (
    <>
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-[18px] border border-[var(--cor-sidebar-borda)] bg-[var(--cor-sidebar)] px-5 py-6 text-white shadow-[var(--sombra-2)] sm:px-7 sm:py-7">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full border border-white/10"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full border border-dashed border-white/10"
            aria-hidden
          />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.2em] text-white/55">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--cor-acento)]" />
                Prancheta · Visão geral
              </div>
              <h1 className="mt-3 font-[var(--fonte-titulo)] text-[clamp(1.8rem,3.6vw,2.8rem)] font-semibold leading-[1.02] tracking-[-0.04em]">
                Sua operação,
                <br />
                <span className="text-white/55">em planta.</span>
              </h1>
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-white/65">
                Olá, {usuario?.nome?.split(' ')[0]}. Este é o retrato da sua carteira agora — prazos,
                frentes de trabalho e pendências que pedem decisão.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 font-[var(--fonte-mono)] text-[9.5px] uppercase tracking-[0.12em] text-white/65">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--cor-acento)]" />
                {dataAtual}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/obras"
                  className="inline-flex h-[38px] items-center justify-center gap-2 rounded-[9px] bg-white px-3.5 text-[13px] font-semibold text-[#10141a] no-underline transition-colors hover:bg-white/90"
                >
                  <Building2 className="h-4 w-4" />
                  Abrir obras
                </Link>
                <Link
                  to="/obras"
                  className="inline-flex h-[38px] items-center justify-center gap-2 rounded-[9px] border border-white/15 bg-white/[0.06] px-3.5 text-[13px] font-semibold text-white no-underline transition-colors hover:border-white/30 hover:bg-white/[0.1]"
                >
                  <Plus className="h-4 w-4" />
                  Nova obra
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-[11px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-1 shadow-[var(--sombra-1)]">
          {ABAS_DASHBOARD.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate({ to: '/dashboard', search: { aba: item.id } })}
              className={`h-8 whitespace-nowrap rounded-[8px] px-3.5 text-[12px] font-semibold transition-colors ${
                aba === item.id
                  ? 'bg-[var(--cor-primaria)] text-white'
                  : 'text-[var(--cor-texto-suave)] hover:bg-[var(--cor-hover)] hover:text-[var(--cor-texto)]'
              }`}
            >
              {item.rotulo}
            </button>
          ))}
        </div>

        {aba === 'calendario' ? (
          <CalendarioPage embutido />
        ) : aba === 'relatorios' ? (
          <RelatoriosPage embutido />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="grid grid-cols-2 gap-3">
                <CardResumo
                  indice="01"
                  icone={<Building2 className="h-[18px] w-[18px]" />}
                  rotulo="Obras ativas"
                  valor={c?.obrasAtivas ?? 0}
                  detalhe={`${c?.obrasPlanejamento ?? 0} em planejamento`}
                  cor="var(--cor-primaria)"
                />
                <CardResumo
                  indice="02"
                  icone={<ListTodo className="h-[18px] w-[18px]" />}
                  rotulo="Tarefas pendentes"
                  valor={c?.tarefasPendentes ?? 0}
                  detalhe={`${c?.tarefasVencendoHoje ?? 0} vencem hoje`}
                  cor="var(--cor-acento)"
                />
                <CardResumo
                  indice="03"
                  icone={<AlertTriangle className="h-[18px] w-[18px]" />}
                  rotulo="Ocorrências abertas"
                  valor={c?.ocorrenciasAbertas ?? 0}
                  detalhe="Aguardando tratativa"
                  cor="var(--cor-perigo)"
                />
                <CardResumo
                  indice="04"
                  icone={<Clock3 className="h-[18px] w-[18px]" />}
                  rotulo="Tarefas atrasadas"
                  valor={c?.tarefasAtrasadas ?? 0}
                  detalhe={`${c?.tarefasCriticas ?? 0} de alta prioridade`}
                  cor="var(--cor-atencao)"
                />
              </div>

              <PainelAvisos tarefas={dados?.proximasTarefas ?? []} />
            </div>

            {quadros.length > 0 && (
              <section className="painel overflow-hidden">
                <div className="painel-cabecalho">
                  <div className="flex items-center gap-2">
                    <SquareKanban className="h-4 w-4 text-[var(--cor-primaria)]" />
                    <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Quadros em uso</h2>
                    <span className="selo ml-1">{quadros.length}</span>
                  </div>
                  <Link to="/obras" className="link-tecnico">
                    Ver todos <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 xl:grid-cols-4">
                  {quadros.slice(0, 8).map((q) => {
                    const cor = obterCorQuadro(q.fundo)
                    return (
                      <Link
                        key={q.id}
                        to="/quadros/$quadroId"
                        params={{ quadroId: q.id }}
                        className="group relative flex h-[92px] flex-col justify-between overflow-hidden rounded-[11px] border border-[var(--cor-borda)] bg-[var(--cor-superficie-2)] p-3 no-underline transition-all hover:-translate-y-0.5 hover:border-[var(--cor-borda-forte)] hover:shadow-[var(--sombra-1)]"
                      >
                        <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: cor }} />
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded-[7px] text-white"
                            style={{ background: cor }}
                          >
                            <SquareKanban className="h-3.5 w-3.5" />
                          </span>
                          {q.favorito && (
                            <Star className="h-3.5 w-3.5 text-[var(--cor-atencao)]" fill="currentColor" />
                          )}
                        </div>
                        <div>
                          <div className="line-clamp-1 text-[12.5px] font-semibold text-[var(--cor-texto)]">
                            {q.nome}
                          </div>
                          <div className="mt-0.5 font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.08em] text-[var(--cor-texto-fraco)]">
                            {q.total_colunas ?? 0} etapas · {q.total_cartoes ?? 0} cartões
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
              <section className="painel overflow-hidden">
                <div className="painel-cabecalho">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[var(--cor-primaria)]" />
                    <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Obras em acompanhamento</h2>
                  </div>
                  <Link to="/obras" className="link-tecnico">
                    Ver todas <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                {dados?.obras?.length ? (
                  <ul className="divide-y divide-[var(--cor-borda)]">
                    {dados.obras.map((obra, indice) => (
                      <li key={obra.id}>
                        <Link
                          to="/obras/$obraId"
                          params={{ obraId: obra.id }}
                          className="group flex items-center gap-4 px-4 py-3.5 no-underline transition-colors hover:bg-[var(--cor-hover)] sm:px-5"
                        >
                          <span className="font-[var(--fonte-mono)] text-[9px] tabular-nums text-[var(--cor-texto-fraco)]">
                            {String(indice + 1).padStart(2, '0')}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-[13px] font-semibold text-[var(--cor-texto)] group-hover:text-[var(--cor-primaria)]">
                                {obra.nome}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-[var(--fonte-mono)] text-[8.5px] font-semibold uppercase tracking-[0.08em] ${
                                  COR_STATUS_OBRA[obra.status] ?? ''
                                }`}
                              >
                                {ROTULOS_STATUS_OBRA[obra.status] ?? obra.status}
                              </span>
                            </span>
                            <span className="mt-0.5 block text-[10.5px] text-[var(--cor-texto-fraco)]">
                              {obra.cidade}/{obra.uf}
                            </span>
                          </span>
                          <span className="hidden w-36 shrink-0 sm:block">
                            <span className="mb-1 flex items-center justify-between font-[var(--fonte-mono)] text-[9px] text-[var(--cor-texto-fraco)]">
                              <span>execução</span>
                              <span className="text-[var(--cor-texto)]">{obra.progresso}%</span>
                            </span>
                            <span className="medidor block">
                              <span style={{ width: `${obra.progresso}%` }} />
                            </span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--cor-texto-fraco)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--cor-primaria)]" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Vazio texto="Nenhuma obra cadastrada ainda." acao={{ texto: 'Criar primeira obra', to: '/obras' }} />
                )}
              </section>

              <section className="painel overflow-hidden">
                <div className="painel-cabecalho">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[var(--cor-acento)]" />
                    <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Linha do tempo</h2>
                  </div>
                  <span className="rotulo-tecnico text-[8.5px]">Últimos registros</span>
                </div>
                {dados?.atividades?.length ? (
                  <ul className="px-4 py-2 sm:px-5">
                    {dados.atividades.slice(0, 6).map((ativ, indice) => (
                      <li key={ativ.id} className="relative flex gap-3 py-2.5">
                        {indice < Math.min(dados.atividades.length, 6) - 1 && (
                          <span className="absolute bottom-0 left-[5px] top-5 w-px bg-[var(--cor-borda)]" aria-hidden />
                        )}
                        <span className="relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-[var(--cor-superficie)] bg-[var(--cor-acento)] shadow-[0_0_0_1px_var(--cor-borda)]" />
                        <div className="min-w-0">
                          <div className="text-[12px] leading-snug text-[var(--cor-texto)]">{ativ.descricao}</div>
                          <div className="mt-0.5 font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.06em] text-[var(--cor-texto-fraco)]">
                            {ativ.usuario.nome} · {ativ.obra.nome} · {tempoRelativo(ativ.criado_em)}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Vazio texto="Nenhuma atividade registrada." />
                )}
              </section>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className="painel overflow-hidden">
                <div className="painel-cabecalho">
                  <div className="flex items-center gap-2">
                    <ListTodo className="h-4 w-4 text-[var(--cor-primaria)]" />
                    <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Tarefas próximas</h2>
                  </div>
                  <Link to="/obras" className="link-tecnico">
                    Abrir obras <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                {dados?.proximasTarefas?.length ? (
                  <ul className="divide-y divide-[var(--cor-borda)]">
                    {dados.proximasTarefas.map((tarefa) => (
                      <li key={tarefa.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cor-primaria)]" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-medium text-[var(--cor-texto)]">{tarefa.titulo}</div>
                          <div className="text-[10.5px] text-[var(--cor-texto-fraco)]">{tarefa.obra?.nome}</div>
                        </div>
                        {tarefa.prazo && (
                          <span className="font-[var(--fonte-mono)] text-[9.5px] tabular-nums text-[var(--cor-texto-suave)]">
                            {new Date(tarefa.prazo).toLocaleDateString('pt-BR', {
                              timeZone: 'UTC',
                              day: '2-digit',
                              month: 'short',
                            })}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Vazio texto="Nenhuma tarefa próxima." />
                )}
              </section>

              <section className="painel overflow-hidden">
                <div className="painel-cabecalho">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[var(--cor-acento)]" />
                    <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Resumo operacional</h2>
                  </div>
                  <span className="rotulo-tecnico text-[8.5px]">Agora</span>
                </div>
                <div className="grid grid-cols-2 gap-px bg-[var(--cor-borda)]">
                  <MiniResumo rotulo="Em planejamento" valor={c?.obrasPlanejamento ?? 0} />
                  <MiniResumo rotulo="Vencendo hoje" valor={c?.tarefasVencendoHoje ?? 0} destaque="atencao" />
                  <MiniResumo rotulo="Alta prioridade" valor={c?.tarefasCriticas ?? 0} destaque="atencao" />
                  <MiniResumo rotulo="Atrasadas" valor={c?.tarefasAtrasadas ?? 0} destaque="perigo" />
                </div>
                <div className="border-t border-[var(--cor-borda)] px-5 py-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--cor-texto-suave)]">Saúde da operação</span>
                    <span className="font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.1em] text-[var(--cor-acento)]">
                      Estável
                    </span>
                  </div>
                  <div className="medidor mt-2">
                    <span style={{ width: `${Math.max(12, 100 - Math.min(100, (c?.tarefasAtrasadas ?? 0) * 8))}%` }} />
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </div>

      {mostrarOnboarding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="surgir w-full max-w-lg overflow-hidden rounded-[18px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] shadow-[var(--sombra-2)]">
            <div className="relative overflow-hidden bg-[var(--cor-sidebar)] px-6 py-6 text-white">
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
                  backgroundSize: '24px 24px',
                }}
              />
              <div className="relative flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--cor-primaria)]">
                  <SquareKanban className="h-5 w-5" />
                </span>
                <div>
                  <div className="font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.2em] text-white/55">
                    Primeiro acesso
                  </div>
                  <h2 className="font-[var(--fonte-titulo)] text-[22px] font-semibold tracking-[-0.03em]">
                    Bem-vindo ao FlowGE
                  </h2>
                </div>
              </div>
            </div>
            <div className="p-6">
              <p className="text-[13px] leading-relaxed text-[var(--cor-texto-suave)]">
                Comece criando sua primeira obra e organize etapas, tarefas e ocorrências em um só
                lugar. A navegação lateral acompanha toda a operação.
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {['Obra', 'Etapas', 'Quadros'].map((etapa, indice) => (
                  <div key={etapa} className="rounded-[10px] border border-[var(--cor-borda)] bg-[var(--cor-superficie-2)] p-3">
                    <div className="font-[var(--fonte-mono)] text-[9px] text-[var(--cor-texto-fraco)]">
                      {String(indice + 1).padStart(2, '0')}
                    </div>
                    <div className="mt-1 text-[12px] font-semibold text-[var(--cor-texto)]">{etapa}</div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem('flowge.onboarding', 'concluido')
                    setMostrarOnboarding(false)
                  }}
                  className="botao-primario"
                >
                  Começar agora <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function CardResumo({
  indice,
  icone,
  rotulo,
  valor,
  detalhe,
  cor,
}: {
  indice: string
  icone: ReactNode
  rotulo: string
  valor: number
  detalhe: string
  cor: string
}) {
  return (
    <div className="painel relative overflow-hidden p-4">
      <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: cor }} />
      <div className="flex items-start justify-between">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-[9px]"
          style={{ background: `color-mix(in srgb, ${cor} 12%, transparent)`, color: cor }}
        >
          {icone}
        </span>
        <span className="font-[var(--fonte-mono)] text-[9px] tracking-[0.12em] text-[var(--cor-texto-fraco)]">
          {indice}
        </span>
      </div>
      <div className="mt-3 font-[var(--fonte-mono)] text-[clamp(1.6rem,3vw,2.1rem)] font-semibold leading-none tracking-[-0.06em] text-[var(--cor-texto)]">
        {String(valor).padStart(2, '0')}
      </div>
      <div className="mt-1 text-[11px] font-semibold text-[var(--cor-texto)]">{rotulo}</div>
      <div className="mt-0.5 text-[10px] text-[var(--cor-texto-fraco)]">{detalhe}</div>
    </div>
  )
}

function MiniResumo({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string
  valor: number
  destaque?: 'atencao' | 'perigo'
}) {
  const cor =
    destaque === 'perigo'
      ? 'var(--cor-perigo)'
      : destaque === 'atencao'
        ? 'var(--cor-atencao)'
        : 'var(--cor-texto)'
  return (
    <div className="bg-[var(--cor-superficie)] px-5 py-4">
      <div className="font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.12em] text-[var(--cor-texto-fraco)]">
        {rotulo}
      </div>
      <div className="mt-1 font-[var(--fonte-mono)] text-[22px] font-semibold leading-none tracking-[-0.05em]" style={{ color: cor }}>
        {String(valor).padStart(2, '0')}
      </div>
    </div>
  )
}

function Vazio({
  texto,
  acao,
}: {
  texto: string
  acao?: { texto: string; to: '/obras' }
}) {
  return (
    <div className="flex flex-col items-start gap-2 px-5 py-8">
      <p className="text-[12px] text-[var(--cor-texto-fraco)]">{texto}</p>
      {acao && (
        <Link to={acao.to} className="link-tecnico">
          {acao.texto} <ArrowRight className="h-3 w-3" />
        </Link>
      )}
    </div>
  )
}

function DashboardEsqueleto() {
  return (
    <div className="space-y-6">
      <div className="esqueleto h-[230px] rounded-[18px]" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="esqueleto h-[132px]" />
          ))}
        </div>
        <div className="esqueleto h-[276px]" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="esqueleto h-[320px]" />
        <div className="esqueleto h-[320px]" />
      </div>
    </div>
  )
}
