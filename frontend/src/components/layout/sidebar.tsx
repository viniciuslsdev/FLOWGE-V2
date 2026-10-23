/** Sidebar de navegação do aplicativo. */

import { Link, useLocation } from '@tanstack/react-router'
import {
  LayoutDashboard,
  Building2,
  ListTodo,
  AlertTriangle,
  Calendar,
  FolderOpen,
  Users,
  FileText,
  Settings,
  Shield,
  Wallet,
  SquareKanban,
  LogOut,
  Package,
  Sun,
  Moon,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/auth'
import { obterTema, alternarTema, type Tema } from '../../lib/tema'
import { useState } from 'react'

const ITENS = [
  { to: '/dashboard', label: 'Dashboard', icone: LayoutDashboard },
  { to: '/obras', label: 'Obras', icone: Building2 },
  { to: '/tarefas', label: 'Tarefas', icone: ListTodo },
  { to: '/ocorrencias', label: 'Ocorrências', icone: AlertTriangle },
  { to: '/calendario', label: 'Calendário', icone: Calendar },
  { to: '/documentos', label: 'Documentos', icone: FolderOpen },
  { to: '/equipes', label: 'Equipes', icone: Users },
  { to: '/relatorios', label: 'Relatórios', icone: FileText },
  { to: '/financeiro', label: 'Financeiro', icone: Wallet },
  { to: '/materiais', label: 'Materiais', icone: Package },
  { to: '/configuracoes', label: 'Configurações', icone: Settings },
  { to: '/quadros', label: 'Quadros', icone: SquareKanban },
  { to: '/admin', label: 'Administração', icone: Shield },
]

export function Sidebar({ aberta = false, onFechar }: { aberta?: boolean; onFechar?: () => void }) {
  const { usuario, logout } = useAuth()
  const location = useLocation()
  const [temaAtual, setTemaAtual] = useState<Tema>(obterTema())

  const alternar = () => setTemaAtual(alternarTema())
  const itens = ITENS.filter(
    (item) => item.to !== '/admin' || usuario?.papel === 'SUPERADMIN',
  )

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-64 shrink-0 flex-col border-r border-[var(--cor-borda)] bg-[var(--cor-superficie)] transition-transform duration-200 ease-out lg:static lg:z-auto lg:w-60 lg:translate-x-0 ${
        aberta ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
      aria-label="Navegação principal"
    >
      <div className="flex items-center gap-2 border-b border-[var(--cor-borda)] px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--cor-primaria)] text-sm font-bold text-white">
          F
        </div>
        <span className="text-lg font-semibold tracking-tight">FlowGE</span>
        <button
          type="button"
          onClick={onFechar}
          className="ml-auto rounded-[6px] p-1.5 text-[var(--cor-texto-suave)] hover:bg-[var(--cor-hover)] lg:hidden"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {itens.map((item) => {
          const ativo = location.pathname === item.to || location.pathname.startsWith(item.to + '/')
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`mb-0.5 flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm no-underline transition-colors ${
                ativo
                  ? 'bg-[var(--cor-primaria-suave)] font-medium text-[var(--cor-primaria)]'
                  : 'text-[var(--cor-texto-suave)] hover:bg-[var(--cor-hover)]'
              }`}
            >
              <item.icone className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-[var(--cor-borda)] px-4 py-3">
        <div className="truncate text-sm font-medium">{usuario?.nome}</div>
        <div className="truncate text-xs text-[var(--cor-texto-fraco)]">{usuario?.email}</div>
        <button
          onClick={logout}
          className="mt-2 flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-xs text-[var(--cor-texto-suave)] transition-colors hover:bg-[var(--cor-hover)] hover:text-[var(--cor-texto)]"
        >
                        <LogOut className="h-3.5 w-3.5" />
          Sair
        </button>
        <button
          onClick={alternar}
          className="mt-1 flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-xs text-[var(--cor-texto-suave)] transition-colors hover:bg-[var(--cor-hover)] hover:text-[var(--cor-texto)]"
        >
          {temaAtual === 'escuro' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          {temaAtual === 'escuro' ? 'Tema claro' : 'Tema escuro'}
        </button>
      </div>
    </aside>
  )
}