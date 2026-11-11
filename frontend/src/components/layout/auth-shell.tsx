/** Moldura visual compartilhada das telas de acesso. */

import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { PencilRuler, ArrowUpRight } from 'lucide-react'

const DESTAQUES = [
  { numero: '01', titulo: 'Carteira de obras', texto: 'Prazos, etapas e execução em uma única leitura.' },
  { numero: '02', titulo: 'Frentes de trabalho', texto: 'Tarefas, ocorrências e equipe no mesmo espaço.' },
  { numero: '03', titulo: 'Quadros operacionais', texto: 'Fluxos visuais para acompanhar cada etapa.' },
]

export function AuthShell({
  titulo,
  subtitulo,
  children,
  rodape,
}: {
  titulo: string
  subtitulo: string
  children: ReactNode
  rodape: ReactNode
}) {
  return (
    <div className="grid min-h-dvh bg-[var(--cor-fundo)] lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[var(--cor-sidebar)] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-40 -right-40 h-[460px] w-[460px] rounded-full border border-white/10"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 h-[300px] w-[300px] rounded-full border border-dashed border-white/10"
          aria-hidden
        />

        <div className="relative flex items-center gap-3">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--cor-primaria)] text-white shadow-[0_8px_24px_rgba(23,71,199,0.35)]">
            <PencilRuler className="h-5 w-5" />
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-[var(--cor-sidebar)] bg-[var(--cor-acento)]" />
          </span>
          <div>
            <div className="font-[var(--fonte-titulo)] text-[17px] font-semibold tracking-[-0.03em]">FlowGE</div>
            <div className="font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.18em] text-white/45">
              Gestão de obras
            </div>
          </div>
        </div>

        <div className="relative max-w-lg">
          <div className="flex items-center gap-2 font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.22em] text-white/50">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--cor-acento)]" />
            Prancheta 01 · Acesso
          </div>
          <h1 className="mt-4 font-[var(--fonte-titulo)] text-[clamp(2.4rem,4.2vw,3.6rem)] font-semibold leading-[0.98] tracking-[-0.05em]">
            Engenharia
            <br />
            <span className="text-white/50">sem ruído.</span>
          </h1>
          <p className="mt-4 max-w-md text-[13px] leading-relaxed text-white/60">
            O FlowGE organiza a operação da sua obra com a clareza de uma prancha técnica: cada
            etapa, prazo e decisão no lugar certo.
          </p>

          <ul className="mt-8 space-y-3">
            {DESTAQUES.map((item) => (
              <li key={item.numero} className="flex gap-3 border-t border-white/10 pt-3">
                <span className="font-[var(--fonte-mono)] text-[9px] text-[var(--cor-acento)]">{item.numero}</span>
                <div>
                  <div className="text-[12.5px] font-semibold text-white/90">{item.titulo}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-white/45">{item.texto}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-4 font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.14em] text-white/35">
          <span>FlowGE · Plataforma de gestão</span>
          <span className="flex items-center gap-1 text-white/45">
            v2.0 <ArrowUpRight className="h-3 w-3" />
          </span>
        </div>
      </aside>

      <main className="relative flex min-h-dvh items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-[390px]">
          <div className="mb-7 flex items-center gap-2.5 lg:hidden">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-[9px] bg-[var(--cor-primaria)] text-white">
              <PencilRuler className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-[var(--cor-fundo)] bg-[var(--cor-acento)]" />
            </span>
            <div>
              <div className="font-[var(--fonte-titulo)] text-[15px] font-semibold tracking-[-0.03em] text-[var(--cor-texto)]">
                FlowGE
              </div>
              <div className="font-[var(--fonte-mono)] text-[8px] uppercase tracking-[0.16em] text-[var(--cor-texto-fraco)]">
                Gestão de obras
              </div>
            </div>
          </div>

          <div className="mb-6">
            <div className="rotulo-tecnico">Acesso à plataforma</div>
            <h2 className="mt-1.5 font-[var(--fonte-titulo)] text-[28px] font-semibold leading-tight tracking-[-0.04em] text-[var(--cor-texto)]">
              {titulo}
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--cor-texto-suave)]">{subtitulo}</p>
          </div>

          <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5 shadow-[var(--sombra-1)] sm:p-6">
            {children}
          </div>

          <div className="mt-5 text-center text-[12px] text-[var(--cor-texto-suave)]">{rodape}</div>

          <p className="mt-6 text-center font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.12em] text-[var(--cor-texto-fraco)]">
            Sessão protegida · JWT · TLS
          </p>
        </div>
      </main>
    </div>
  )
}

export function LinkAcesso({ to, children }: { to: '/' | '/registrar'; children: ReactNode }) {
  return (
    <Link to={to} className="link-tecnico font-semibold">
      {children}
    </Link>
  )
}
