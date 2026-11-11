/// <reference types="vite/client" />
import { createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router'
import { PencilRuler, RotateCcw, TriangleAlert } from 'lucide-react'
import type { ErrorComponentProps } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import '~/styles/app.css'
import '~/styles/quadro.css'
import { AuthProvider } from '~/contexts/auth'
import { inicializarTema } from '~/lib/tema'

if (typeof window !== 'undefined') {
  inicializarTema()
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#070604' },
      { title: 'FlowGE' },
      {
        name: 'description',
        content: 'FlowGE — gestão profissional para engenharia civil e rotina de obras.',
      },
    ],
    links: [
      { rel: 'icon', type: 'image/png', href: '/favicon.png' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    ],
  }),
  errorComponent: RootErrorComponent,
  component: RootComponent,
})

function RootErrorComponent({ error }: ErrorComponentProps) {
  const mensagem = error instanceof Error ? error.message : String(error)
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--cor-fundo)] p-5">
      <div className="surgir w-full max-w-lg overflow-hidden rounded-[16px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] shadow-[var(--sombra-2)]">
        <div className="relative overflow-hidden bg-[var(--cor-sidebar)] px-6 py-5 text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
            aria-hidden
          />
          <div className="relative flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--cor-primaria)]">
              <PencilRuler className="h-5 w-5" />
            </span>
            <div>
              <div className="font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.18em] text-white/50">
                FlowGE · Falha de execução
              </div>
              <h1 className="font-[var(--fonte-titulo)] text-[20px] font-semibold tracking-[-0.03em]">
                Algo saiu da prancha
              </h1>
            </div>
          </div>
        </div>
        <div className="p-6">
          <div className="flex items-start gap-2.5 rounded-[9px] border border-[var(--cor-perigo)]/25 bg-[var(--cor-perigo-suave)] px-3 py-2.5 text-[12px] text-[var(--cor-perigo)]">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Ocorreu um erro inesperado. Recarregue a página para tentar novamente.</span>
          </div>
          <pre className="mt-3 max-h-40 overflow-auto rounded-[9px] border border-[var(--cor-borda)] bg-[var(--cor-superficie-2)] p-3 font-[var(--fonte-mono)] text-[10.5px] leading-relaxed text-[var(--cor-texto-fraco)]">
            {mensagem}
          </pre>
          <div className="mt-5 flex justify-end">
            <button type="button" onClick={() => window.location.reload()} className="botao-primario">
              <RotateCcw className="h-4 w-4" />
              Recarregar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function RootComponent() {
  return (
    <RootDocument>
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    </RootDocument>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}