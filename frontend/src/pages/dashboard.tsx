/** Página de Dashboard com indicadores e feed de atividades. */

import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'

import { api } from '../services/api'
import { quadrosApi } from '../services/quadros'
import { useAuth } from '../contexts/auth'
import { tempoRelativo } from '../lib/format'
import { Building2, ListTodo, AlertTriangle, Wallet, ArrowRight, SquareKanban, Star } from 'lucide-react'
import { obterCorQuadro } from './Quadros'
import { CalendarioPage } from './calendario'
import { RelatoriosPage } from './relatorios'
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

interface Ocorrencia {
  id: string
  titulo: string
  status: string
  prioridade: string
  data: string
  obra?: { nome: string }
}

interface Lancamento {
  id: string
  tipo: string
  descricao: string
  valor: number
  data: string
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
  const [mostrarOnboarding, setMostrarOnboarding] = useState(() => (typeof window !== 'undefined' && localStorage.getItem('flowge.onboarding') !== 'concluido'))
  const { usuario } = useAuth()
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
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar dashboard.')
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  if (carregando) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      </div>
    )
  }

  if (erro) {
    return (
      <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {erro}
      </div>
    )
  }

  const c = dados?.contagens

  return (
    <>
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-[var(--cor-texto-suave)]">
          Bem-vindo(a), {usuario?.nome?.split(' ')[0]}
        </p>
      </div>

      <div className="flex w-fit gap-1 rounded-[10px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-1">
        {ABAS_DASHBOARD.map((item) => (
          <button
            key={item.id}
            onClick={() => navigate({ to: '/dashboard', search: { aba: item.id } })}
            className={`rounded-[7px] px-3 py-1.5 text-sm font-medium transition-colors ${
              aba === item.id
                ? 'bg-[var(--cor-primaria)] text-white'
                : 'text-[var(--cor-texto-suave)] hover:bg-[var(--cor-fundo)]'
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

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <CardResumo
          icone={<Building2 className="h-5 w-5" />}
          rotulo="Obras ativas"
          valor={String(c?.obrasAtivas ?? 0)}
          cor="text-blue-600 bg-blue-50"
        />
        <CardResumo
          icone={<ListTodo className="h-5 w-5" />}
          rotulo="Tarefas pendentes"
          valor={String(c?.tarefasPendentes ?? 0)}
          cor="text-amber-600 bg-amber-50"
        />
        <CardResumo
          icone={<AlertTriangle className="h-5 w-5" />}
          rotulo="Ocorrências abertas"
          valor={String(c?.ocorrenciasAbertas ?? 0)}
          cor="text-red-600 bg-red-50"
        />
        <CardResumo
          icone={<Wallet className="h-5 w-5" />}
          rotulo="Tarefas atrasadas"
          valor={String(c?.tarefasAtrasadas ?? 0)}
          cor="text-emerald-600 bg-emerald-50"
        />
      </div>

      {quadros.length > 0 && (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <SquareKanban className="h-4 w-4" />
              Seus quadros
            </h2>
            <a
              href="/obras"
              className="flex items-center gap-1 text-xs font-medium text-[var(--cor-primaria)] no-underline hover:underline"
            >
              Ver todos
              <ArrowRight className="h-3 w-3" />
            </a>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {quadros.slice(0, 8).map((q) => {
              const cor = obterCorQuadro(q.fundo)
              return (
                <a
                  key={q.id}
                  href={`/quadros/${q.id}`}
                  className="flex h-20 flex-col justify-between rounded-[10px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-3 no-underline shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-1">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white"
                      style={{ background: cor, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.18)' }}
                    >
                      <SquareKanban className="h-4 w-4" />
                    </span>
                    {q.favorito && <Star className="h-3.5 w-3.5 shrink-0 text-[#F5CD47]" fill="currentColor" />}
                  </div>
                  <span className="line-clamp-2 text-sm font-semibold text-[var(--cor-texto)]">{q.nome}</span>
                </a>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Secao titulo="Obras recentes" link="/obras" linkTexto="Ver todas">
          {dados?.obras?.length ? (
            <ul className="divide-y divide-[var(--cor-borda)]">
              {dados.obras.map((obra) => (
                <li key={obra.id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0">
                    <a
                      href={`/obras/${obra.id}`}
                      className="block truncate text-sm font-medium text-[var(--cor-texto)] no-underline hover:text-[var(--cor-primaria)]"
                    >
                      {obra.nome}
                    </a>
                    <span className="text-xs text-[var(--cor-texto-fraco)]">
                      {obra.cidade}/{obra.uf}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium">{obra.progresso}%</span>
                    <div className="h-1.5 w-16 rounded-full bg-[var(--cor-fundo)]">
                      <div
                        className="h-full rounded-full bg-[var(--cor-primaria)]"
                        style={{ width: `${obra.progresso}%` }}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Vazio texto="Nenhuma obra cadastrada ainda." />
          )}
        </Secao>

        <Secao titulo="Atividades recentes">
          {dados?.atividades?.length ? (
            <ul className="divide-y divide-[var(--cor-borda)]">
              {dados.atividades.slice(0, 6).map((ativ) => (
                <li key={ativ.id} className="py-2.5">
                  <div className="text-sm">{ativ.descricao}</div>
                  <div className="mt-0.5 text-xs text-[var(--cor-texto-fraco)]">
                    {ativ.usuario.nome} · {ativ.obra.nome} · {tempoRelativo(ativ.criado_em)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Vazio texto="Nenhuma atividade registrada." />
          )}
        </Secao>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Secao titulo="Tarefas próximas" link="/obras" linkTexto="Ver todas">
          {dados?.proximasTarefas?.length ? (
            <ul className="divide-y divide-[var(--cor-borda)]">
              {dados.proximasTarefas.map((tarefa) => (
                <li key={tarefa.id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{tarefa.titulo}</div>
                    <span className="text-xs text-[var(--cor-texto-fraco)]">
                      {tarefa.obra?.nome}
                    </span>
                  </div>
                  {tarefa.prazo && (
                    <span className="text-xs text-[var(--cor-texto-suave)]">
                      {new Date(tarefa.prazo).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Vazio texto="Nenhuma tarefa próxima." />
          )}
        </Secao>

        <Secao titulo="Resumo">
          <div className="grid grid-cols-2 gap-3 py-2">
            <div className="rounded-[8px] bg-[var(--cor-fundo)] p-3">
              <div className="text-xs text-[var(--cor-texto-suave)]">Obras em planejamento</div>
              <div className="text-lg font-semibold">{c?.obrasPlanejamento ?? 0}</div>
            </div>
            <div className="rounded-[8px] bg-[var(--cor-fundo)] p-3">
              <div className="text-xs text-[var(--cor-texto-suave)]">Vencendo hoje</div>
              <div className="text-lg font-semibold">{c?.tarefasVencendoHoje ?? 0}</div>
            </div>
            <div className="rounded-[8px] bg-[var(--cor-fundo)] p-3">
              <div className="text-xs text-[var(--cor-texto-suave)]">Críticas (alta)</div>
              <div className="text-lg font-semibold">{c?.tarefasCriticas ?? 0}</div>
            </div>
            <div className="rounded-[8px] bg-[var(--cor-fundo)] p-3">
              <div className="text-xs text-[var(--cor-texto-suave)]">Atrasadas</div>
              <div className="text-lg font-semibold text-red-600">{c?.tarefasAtrasadas ?? 0}</div>
            </div>
          </div>
        </Secao>
      </div>
        </>
      )}
    </div>

      {mostrarOnboarding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-6 shadow-xl">
            <h2 className="text-lg font-semibold">Bem-vindo ao FlowGE</h2>
            <p className="mt-2 text-sm text-[var(--cor-texto-suave)]">
              Comece criando sua primeira obra e adicione etapas, tarefas e ocorrências. Use o menu lateral para navegar entre os módulos.
            </p>
            <button
              onClick={() => { localStorage.setItem('flowge.onboarding', 'concluido'); setMostrarOnboarding(false) }}
              className="mt-4 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]"
            >
              Entendi, começar
            </button>
          </div>
        </div>
      )}
    </>
  )
}

function CardResumo({
  icone,
  rotulo,
  valor,
  cor,
}: {
  icone: React.ReactNode
  rotulo: string
  valor: string
  cor: string
}) {
  return (
    <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-3 sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] sm:h-10 sm:w-10 ${cor}`}>
          {icone}
        </div>
        <div className="min-w-0">
          <div className="text-[11px] leading-tight text-[var(--cor-texto-suave)] sm:text-xs">{rotulo}</div>
          <div className="text-lg font-semibold sm:text-xl">{valor}</div>
        </div>
      </div>
    </div>
  )
}

function Secao({
  titulo,
  link,
  linkTexto,
  children,
}: {
  titulo: string
  link?: string
  linkTexto?: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{titulo}</h2>
        {link && linkTexto && (
          <a
            href={link}
            className="flex items-center gap-1 text-xs font-medium text-[var(--cor-primaria)] no-underline hover:underline"
          >
            {linkTexto}
            <ArrowRight className="h-3 w-3" />
          </a>
        )}
      </div>
      {children}
    </div>
  )
}

function Vazio({ texto }: { texto: string }) {
  return <p className="py-4 text-sm text-[var(--cor-texto-fraco)]">{texto}</p>
}