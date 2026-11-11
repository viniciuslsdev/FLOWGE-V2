/** Sidebar de navegação: prancheta escura com índice técnico. */

import { Link, useLocation } from '@tanstack/react-router'
import {
  LayoutDashboard,
  Building2,
  Settings,
  Shield,
  X,
  PencilRuler,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../../contexts/auth'

const GRUPOS = [
  {
    rotulo: 'Operação',
    itens: [
      { to: '/dashboard', label: 'Dashboard', icone: LayoutDashboard },
      { to: '/obras', label: 'Obras', icone: Building2 },
    ],
  },
  {
    rotulo: 'Sistema',
    itens: [
      { to: '/configuracoes', label: 'Configurações', icone: Settings },
      { to: '/admin', label: 'Administração', icone: Shield, somenteSuperadmin: true },
    ],
  },
] as const

export function Sidebar({ aberta = false, onFechar }: { aberta?: boolean; onFechar?: () => void }) {
  const { usuario } = useAuth()
  const location = useLocation()

  const iniciais = (usuario?.nome ?? 'F')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase()

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-[264px] shrink-0 flex-col bg-[var(--cor-sidebar)] text-[var(--cor-sidebar-texto)] transition-transform duration-200 ease-out lg:static lg:z-auto lg:w-[248px] lg:translate-x-0 ${
        aberta ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
      aria-label="Navegação principal"
    >
      <div className="relative overflow-hidden border-b border-[var(--cor-sidebar-borda)] px-5 py-5">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
          aria-hidden
        />
        <div className="relative flex items-center gap-3">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-[11px] bg-[var(--cor-primaria)] text-white shadow-[0_12px_24px_-14px_rgba(23,71,199,0.9)]">
            <PencilRuler className="h-[19px] w-[19px]" strokeWidth={1.9} />
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[var(--cor-acento)]" />
          </span>
          <div className="min-w-0">
            <div className="font-[var(--fonte-titulo)] text-[17px] font-semibold leading-none tracking-[-0.03em] text-white">
              FlowGE
            </div>
            <div className="mt-1 whitespace-nowrap font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.14em] text-[var(--cor-sidebar-texto)]">
              Prancheta de obras
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            className="ml-auto rounded-[8px] p-1.5 text-[var(--cor-sidebar-texto)] transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {GRUPOS.map((grupo, indiceGrupo) => {
          const itens = grupo.itens.filter(
            (item) => !('somenteSuperadmin' in item) || usuario?.papel === 'SUPERADMIN',
          )
          if (itens.length === 0) return null

          return (
            <div key={grupo.rotulo} className={indiceGrupo > 0 ? 'mt-7' : ''}>
              <div className="mb-2 px-3 font-[var(--fonte-mono)] text-[9px] font-semibold uppercase tracking-[0.2em] text-[#667180]">
                {grupo.rotulo}
              </div>
              <div className="space-y-1">
                {itens.map((item, indice) => {
                  const ativo =
                    location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13px] font-medium no-underline transition-all ${
                        ativo
                          ? 'bg-white/[0.09] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]'
                          : 'text-[var(--cor-sidebar-texto)] hover:bg-white/[0.05] hover:text-white'
                      }`}
                    >
                      <span
                        className={`font-[var(--fonte-mono)] text-[9px] tabular-nums ${
                          ativo ? 'text-[var(--cor-acento)]' : 'text-[#5c6673]'
                        }`}
                      >
                        {String(indice + 1 + indiceGrupo * 2).padStart(2, '0')}
                      </span>
                      <item.icone
                        className={`h-[17px] w-[17px] shrink-0 ${
                          ativo ? 'text-[var(--cor-acento)]' : 'text-[#7e8896] group-hover:text-white'
                        }`}
                        strokeWidth={1.8}
                      />
                      <span className="truncate">{item.label}</span>
                      <ChevronRight
                        className={`ml-auto h-3.5 w-3.5 transition-transform ${
                          ativo ? 'translate-x-0 text-white/50' : '-translate-x-1 text-transparent'
                        }`}
                      />
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="border-t border-[var(--cor-sidebar-borda)] p-3">
        <div className="flex items-center gap-3 rounded-[11px] bg-white/[0.04] px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cor-acento)] font-[var(--fonte-mono)] text-[11px] font-bold text-[#062522]">
            {iniciais || 'F'}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-semibold text-white">{usuario?.nome}</div>
            <div className="truncate font-[var(--fonte-mono)] text-[9.5px] text-[#707b89]">
              {usuario?.email}
            </div>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between px-2 font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.16em] text-[#596370]">
          <span>FlowGE · 2026</span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--cor-acento)]" />
            Online
          </span>
        </div>
      </div>
    </aside>
  )
}
