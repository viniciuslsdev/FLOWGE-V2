/** Cabeçalho com busca global e notificações. */

import { useEffect, useState, useCallback } from 'react'
import { api } from '../../services/api'
import { Search, Bell, Building2, ListTodo, Menu } from 'lucide-react'

interface Obra { id: string; nome: string; cidade: string; uf: string }
interface Tarefa { id: string; titulo: string; status: string; obra: { id: string; nome: string } }

interface Dashboard {
  contagens: { tarefasAtrasadas: number; tarefasVencendoHoje: number; ocorrenciasAbertas: number }
}

export function Header({ onAbrirMenu }: { onAbrirMenu?: () => void }) {
  const [busca, setBusca] = useState('')
  const [obras, setObras] = useState<Obra[]>([])
  const [tarefas, setTarefas] = useState<Tarefa[]>([])
  const [mostrarBusca, setMostrarBusca] = useState(false)
  const [notifAberta, setNotifAberta] = useState(false)
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)

  const carregarNotif = useCallback(async () => {
    try { setDashboard(await api.get<Dashboard>('/dashboard')) } catch {}
  }, [])

  useEffect(() => { carregarNotif() }, [carregarNotif])

  useEffect(() => {
    if (busca.trim().length < 2) { setObras([]); setTarefas([]); return }
    const timer = setTimeout(async () => {
      try {
        const [ro, rt] = await Promise.all([
          api.get<{ obras: Obra[] }>(`/obras?busca=${encodeURIComponent(busca)}`),
          api.get<{ dados: Tarefa[] }>(`/tarefas?busca=${encodeURIComponent(busca)}&limite=5`),
        ])
        setObras(ro.obras.slice(0, 5))
        setTarefas(rt.dados.slice(0, 5))
        setMostrarBusca(true)
      } catch {}
    }, 300)
    return () => clearTimeout(timer)
  }, [busca])

  const totalNotif = (dashboard?.contagens.tarefasAtrasadas ?? 0) + (dashboard?.contagens.tarefasVencendoHoje ?? 0)

  return (
    <header className="sticky top-0 z-10 border-b border-[var(--cor-borda)] bg-[var(--cor-superficie)]/95 px-4 py-3 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onAbrirMenu}
          className="-ml-1 rounded-[8px] p-2 text-[var(--cor-texto-suave)] transition-colors hover:bg-[var(--cor-hover)] hover:text-[var(--cor-texto)] lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onFocus={() => busca.trim().length >= 2 && setMostrarBusca(true)}
            onBlur={() => setTimeout(() => setMostrarBusca(false), 200)}
            placeholder="Buscar obras e tarefas…"
            className="w-full max-w-md rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] py-2 pl-10 pr-3 text-sm outline-none focus:border-[var(--cor-primaria)]"
          />
          {mostrarBusca && (obras.length > 0 || tarefas.length > 0) && (
            <div className="absolute left-0 top-11 z-20 w-full max-w-md rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] py-2 shadow-lg">
              {obras.map((o) => (
                <a key={o.id} href={`/obras/${o.id}`} className="flex items-center gap-2 px-3 py-2 text-sm no-underline hover:bg-[var(--cor-hover)]">
                  <Building2 className="h-4 w-4 text-[var(--cor-texto-fraco)]" />
                  <span>{o.nome}</span>
                  <span className="text-xs text-[var(--cor-texto-fraco)]">{o.cidade}/{o.uf}</span>
                </a>
              ))}
              {tarefas.map((t) => (
                <a key={t.id} href={`/obras/${t.obra.id}/tarefas`} className="flex items-center gap-2 px-3 py-2 text-sm no-underline hover:bg-[var(--cor-hover)]">
                  <ListTodo className="h-4 w-4 text-[var(--cor-texto-fraco)]" />
                  <span>{t.titulo}</span>
                  <span className="text-xs text-[var(--cor-texto-fraco)]">{t.obra.nome}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => setNotifAberta(!notifAberta)} className="relative rounded-[8px] border border-[var(--cor-borda)] p-2 hover:bg-[var(--cor-hover)]">
            <Bell className="h-4 w-4" />
            {totalNotif > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cor-perigo)] px-1 text-[10px] font-bold text-white">
                {totalNotif}
              </span>
            )}
          </button>
          {notifAberta && (
            <div className="absolute right-0 top-11 z-20 w-72 max-w-[calc(100vw-2rem)] rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-3 shadow-lg">
              <div className="mb-2 text-sm font-semibold">Notificações</div>
              <ul className="space-y-1 text-xs">
                <li className="rounded p-2 hover:bg-[var(--cor-hover)]">
                  {dashboard?.contagens.tarefasAtrasadas ?? 0} tarefa(s) atrasada(s)
                </li>
                <li className="rounded p-2 hover:bg-[var(--cor-hover)]">
                  {dashboard?.contagens.tarefasVencendoHoje ?? 0} tarefa(s) vencendo hoje
                </li>
                <li className="rounded p-2 hover:bg-[var(--cor-hover)]">
                  {dashboard?.contagens.ocorrenciasAbertas ?? 0} ocorrência(s) aberta(s)
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
