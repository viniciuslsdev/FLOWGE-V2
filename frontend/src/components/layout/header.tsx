/** Cabeçalho: busca global, notificações acionáveis, tema e conta. */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import {
  Search,
  Bell,
  Building2,
  ListTodo,
  Menu,
  Sun,
  Moon,
  LogOut,
  Settings,
  Check,
  RefreshCw,
  AlertTriangle,
  Clock3,
  CircleAlert,
  ChevronDown,
  Command,
} from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../contexts/auth'
import { obterTema, alternarTema, type Tema } from '../../lib/tema'

interface Obra {
  id: string
  nome: string
  cidade: string
  uf: string
}

interface Tarefa {
  id: string
  titulo: string
  status: string
  obra: { id: string; nome: string }
}

interface Dashboard {
  contagens: {
    tarefasAtrasadas: number
    tarefasVencendoHoje: number
    ocorrenciasAbertas: number
  }
}

const CHAVE_NOTIF = 'flowge.notificacoes.lidas'

function lerLidas(): number {
  if (typeof window === 'undefined') return 0
  return Number(window.localStorage.getItem(CHAVE_NOTIF) ?? 0) || 0
}

export function Header({ onAbrirMenu }: { onAbrirMenu?: () => void }) {
  const { usuario, logout } = useAuth()
  const { pathname } = useLocation()
  const [busca, setBusca] = useState('')
  const [obras, setObras] = useState<Obra[]>([])
  const [tarefas, setTarefas] = useState<Tarefa[]>([])
  const [mostrarBusca, setMostrarBusca] = useState(false)
  const [notifAberta, setNotifAberta] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [atualizandoNotif, setAtualizandoNotif] = useState(false)
  const [totalLido, setTotalLido] = useState(lerLidas)
  const [temaAtual, setTemaAtual] = useState<Tema>(obterTema)
  const buscaRef = useRef<HTMLInputElement>(null)

  const carregarNotif = useCallback(async () => {
    setAtualizandoNotif(true)
    try {
      setDashboard(await api.get<Dashboard>('/dashboard'))
    } catch {
      // silencioso: o cabeçalho não deve quebrar a navegação
    } finally {
      setAtualizandoNotif(false)
    }
  }, [])

  useEffect(() => {
    void carregarNotif()
  }, [carregarNotif])

  useEffect(() => {
    setNotifAberta(false)
    setMenuAberto(false)
    setMostrarBusca(false)
  }, [pathname])

  useEffect(() => {
    const atalho = (evento: KeyboardEvent) => {
      if ((evento.metaKey || evento.ctrlKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault()
        buscaRef.current?.focus()
      }
      if (evento.key === 'Escape') {
        setMostrarBusca(false)
        setNotifAberta(false)
        setMenuAberto(false)
      }
    }
    window.addEventListener('keydown', atalho)
    return () => window.removeEventListener('keydown', atalho)
  }, [])

  useEffect(() => {
    if (busca.trim().length < 2) {
      setObras([])
      setTarefas([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const [ro, rt] = await Promise.all([
          api.get<{ obras: Obra[] }>(`/obras?busca=${encodeURIComponent(busca)}`),
          api.get<{ dados: Tarefa[] }>(`/tarefas?busca=${encodeURIComponent(busca)}&limite=5`),
        ])
        setObras(ro.obras.slice(0, 4))
        setTarefas(rt.dados.slice(0, 4))
        setMostrarBusca(true)
      } catch {
        setObras([])
        setTarefas([])
      }
    }, 280)
    return () => clearTimeout(timer)
  }, [busca])

  const contagens = dashboard?.contagens
  const totalNotif =
    (contagens?.tarefasAtrasadas ?? 0) +
    (contagens?.tarefasVencendoHoje ?? 0) +
    (contagens?.ocorrenciasAbertas ?? 0)
  const naoLidas = totalNotif > totalLido

  const alternarNotif = () => {
    setMenuAberto(false)
    setNotifAberta((aberta) => {
      if (!aberta && totalNotif > 0) {
        setTotalLido(totalNotif)
        window.localStorage.setItem(CHAVE_NOTIF, String(totalNotif))
      }
      return !aberta
    })
  }

  const alternarTemaAtual = () => setTemaAtual(alternarTema())

  const secoes: Record<string, string> = {
    '/dashboard': 'Visão geral',
    '/obras': 'Obras',
    '/configuracoes': 'Configurações',
    '/admin': 'Administração',
  }
  const secao =
    Object.entries(secoes).find(([rota]) => pathname === rota || pathname.startsWith(`${rota}/`))?.[1] ??
    (pathname.startsWith('/quadros') ? 'Fluxo de trabalho' : 'Prancheta')

  const iniciais = (usuario?.nome ?? 'F')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase()

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--cor-borda)] bg-[var(--cor-superficie)]/92 backdrop-blur-md">
      <div className="flex h-[62px] items-center gap-2 px-3 sm:gap-4 sm:px-5">
        <button
          type="button"
          onClick={onAbrirMenu}
          className="botao-icone -ml-1 lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden min-w-[150px] items-center gap-2 md:flex">
          <span className="rotulo-tecnico text-[9px]">FlowGE</span>
          <span className="h-3 w-px bg-[var(--cor-borda-forte)]" />
          <span className="truncate text-[12px] font-semibold text-[var(--cor-texto)]">{secao}</span>
        </div>

        <div className="relative min-w-0 flex-1 md:max-w-[520px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
          <input
            ref={buscaRef}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onFocus={() => busca.trim().length >= 2 && setMostrarBusca(true)}
            onBlur={() => setTimeout(() => setMostrarBusca(false), 180)}
            placeholder="Buscar obras e tarefas…"
            aria-label="Busca global"
            className="h-[38px] w-full rounded-[9px] border border-[var(--cor-borda)] bg-[var(--cor-superficie-2)] pl-10 pr-16 text-[13px] text-[var(--cor-texto)] outline-none transition-colors placeholder:text-[var(--cor-texto-fraco)] focus:border-[var(--cor-primaria)] focus:bg-[var(--cor-superficie)]"
          />
          <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-[5px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-1.5 py-0.5 font-[var(--fonte-mono)] text-[9px] text-[var(--cor-texto-fraco)] sm:flex">
            <Command className="h-2.5 w-2.5" />K
          </span>

          {mostrarBusca && (obras.length > 0 || tarefas.length > 0) && (
            <div className="absolute left-0 right-0 top-[44px] z-30 overflow-hidden rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] shadow-[var(--sombra-2)]">
              {obras.length > 0 && (
                <div className="border-b border-[var(--cor-borda)] p-2">
                  <div className="rotulo-tecnico px-2 py-1 text-[9px]">Obras</div>
                  {obras.map((obra) => (
                    <Link
                      key={obra.id}
                      to="/obras/$obraId"
                      params={{ obraId: obra.id }}
                      onClick={() => {
                        setBusca('')
                        setMostrarBusca(false)
                      }}
                      className="flex items-center gap-3 rounded-[8px] px-2 py-2 no-underline transition-colors hover:bg-[var(--cor-hover)]"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]">
                        <Building2 className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--cor-texto)]">
                        {obra.nome}
                      </span>
                      <span className="font-[var(--fonte-mono)] text-[9.5px] text-[var(--cor-texto-fraco)]">
                        {obra.cidade}/{obra.uf}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
              {tarefas.length > 0 && (
                <div className="p-2">
                  <div className="rotulo-tecnico px-2 py-1 text-[9px]">Tarefas</div>
                  {tarefas.map((tarefa) => (
                    <Link
                      key={tarefa.id}
                      to="/obras/$obraId/tarefas"
                      params={{ obraId: tarefa.obra.id }}
                      onClick={() => {
                        setBusca('')
                        setMostrarBusca(false)
                      }}
                      className="flex items-center gap-3 rounded-[8px] px-2 py-2 no-underline transition-colors hover:bg-[var(--cor-hover)]"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[var(--cor-acento-suave)] text-[var(--cor-acento)]">
                        <ListTodo className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--cor-texto)]">
                        {tarefa.titulo}
                      </span>
                      <span className="max-w-[110px] truncate text-[10px] text-[var(--cor-texto-fraco)]">
                        {tarefa.obra.nome}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={alternarTemaAtual}
            className="botao-icone"
            title={temaAtual === 'escuro' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            aria-label={temaAtual === 'escuro' ? 'Ativar tema claro' : 'Ativar tema escuro'}
          >
            {temaAtual === 'escuro' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={alternarNotif}
              className="botao-icone relative"
              aria-label="Notificações"
              aria-expanded={notifAberta}
            >
              <Bell className="h-[18px] w-[18px]" />
              {naoLidas && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cor-perigo)] px-1 font-[var(--fonte-mono)] text-[9px] font-bold text-white">
                  {totalNotif > 9 ? '9+' : totalNotif}
                </span>
              )}
            </button>

            {notifAberta && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-30 cursor-default"
                  onClick={() => setNotifAberta(false)}
                  aria-label="Fechar notificações"
                />
                <div className="absolute right-0 top-[44px] z-40 w-[340px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] shadow-[var(--sombra-2)]">
                  <div className="flex items-center justify-between border-b border-[var(--cor-borda)] px-4 py-3">
                    <div>
                      <div className="text-[13px] font-semibold text-[var(--cor-texto)]">Notificações</div>
                      <div className="font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.12em] text-[var(--cor-texto-fraco)]">
                        {totalNotif} {totalNotif === 1 ? 'pendência' : 'pendências'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void carregarNotif()}
                      className="botao-icone h-8 w-8"
                      title="Atualizar"
                      aria-label="Atualizar notificações"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${atualizandoNotif ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  {totalNotif === 0 ? (
                    <div className="flex flex-col items-center gap-2 px-5 py-8 text-center">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cor-sucesso-suave)] text-[var(--cor-sucesso)]">
                        <Check className="h-5 w-5" />
                      </span>
                      <div className="text-[13px] font-medium text-[var(--cor-texto)]">Tudo em dia</div>
                      <p className="text-[11.5px] text-[var(--cor-texto-fraco)]">
                        Nenhuma tarefa atrasada ou ocorrência aberta.
                      </p>
                    </div>
                  ) : (
                    <div className="p-2">
                      <ItemNotificacao
                        icone={<AlertTriangle className="h-4 w-4" />}
                        cor="var(--cor-perigo)"
                        fundo="var(--cor-perigo-suave)"
                        titulo="Tarefas atrasadas"
                        descricao="Prazo já venceu e ainda exigem ação."
                        valor={contagens?.tarefasAtrasadas ?? 0}
                        to="/dashboard"
                        onFechar={() => setNotifAberta(false)}
                      />
                      <ItemNotificacao
                        icone={<Clock3 className="h-4 w-4" />}
                        cor="var(--cor-atencao)"
                        fundo="var(--cor-atencao-suave)"
                        titulo="Vencendo hoje"
                        descricao="Tarefas com prazo nas próximas horas."
                        valor={contagens?.tarefasVencendoHoje ?? 0}
                        to="/dashboard"
                        onFechar={() => setNotifAberta(false)}
                      />
                      <ItemNotificacao
                        icone={<CircleAlert className="h-4 w-4" />}
                        cor="var(--cor-primaria)"
                        fundo="var(--cor-primaria-suave)"
                        titulo="Ocorrências abertas"
                        descricao="Registros aguardando tratativa."
                        valor={contagens?.ocorrenciasAbertas ?? 0}
                        to="/obras"
                        onFechar={() => setNotifAberta(false)}
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <span className="mx-1 hidden h-6 w-px bg-[var(--cor-borda)] sm:block" />

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMenuAberto((aberto) => !aberto)
                setNotifAberta(false)
              }}
              className="flex items-center gap-2 rounded-[10px] p-1 pr-2 transition-colors hover:bg-[var(--cor-hover)]"
              aria-label="Menu da conta"
              aria-expanded={menuAberto}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--cor-sidebar)] font-[var(--fonte-mono)] text-[10.5px] font-bold text-white">
                {iniciais || 'F'}
              </span>
              <span className="hidden max-w-[110px] truncate text-[12px] font-semibold text-[var(--cor-texto)] sm:block">
                {usuario?.nome?.split(' ')[0]}
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-[var(--cor-texto-fraco)] sm:block" />
            </button>

            {menuAberto && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-30 cursor-default"
                  onClick={() => setMenuAberto(false)}
                  aria-label="Fechar menu da conta"
                />
                <div className="absolute right-0 top-[46px] z-40 w-60 overflow-hidden rounded-[13px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] shadow-[var(--sombra-2)]">
                  <div className="border-b border-[var(--cor-borda)] px-4 py-3">
                    <div className="truncate text-[13px] font-semibold text-[var(--cor-texto)]">{usuario?.nome}</div>
                    <div className="truncate font-[var(--fonte-mono)] text-[9.5px] text-[var(--cor-texto-fraco)]">
                      {usuario?.email}
                    </div>
                  </div>
                  <div className="p-1.5">
                    <Link
                      to="/configuracoes"
                      onClick={() => setMenuAberto(false)}
                      className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[12.5px] font-medium text-[var(--cor-texto-suave)] no-underline transition-colors hover:bg-[var(--cor-hover)] hover:text-[var(--cor-texto)]"
                    >
                      <Settings className="h-4 w-4" /> Configurações
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[12.5px] font-medium text-[var(--cor-perigo)] transition-colors hover:bg-[var(--cor-perigo-suave)]"
                    >
                      <LogOut className="h-4 w-4" /> Sair da conta
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

function ItemNotificacao({
  icone,
  cor,
  fundo,
  titulo,
  descricao,
  valor,
  to,
  onFechar,
}: {
  icone: React.ReactNode
  cor: string
  fundo: string
  titulo: string
  descricao: string
  valor: number
  to: string
  onFechar: () => void
}) {
  if (valor === 0) return null
  return (
    <Link
      to={to}
      onClick={onFechar}
      className="flex items-start gap-3 rounded-[9px] px-2.5 py-2.5 no-underline transition-colors hover:bg-[var(--cor-hover)]"
    >
      <span
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]"
        style={{ background: fundo, color: cor }}
      >
        {icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-[var(--cor-texto)]">{titulo}</span>
          <span
            className="rounded-full px-1.5 py-0.5 font-[var(--fonte-mono)] text-[9.5px] font-bold"
            style={{ background: fundo, color: cor }}
          >
            {valor}
          </span>
        </span>
        <span className="mt-0.5 block text-[10.5px] leading-snug text-[var(--cor-texto-fraco)]">{descricao}</span>
      </span>
    </Link>
  )
}
