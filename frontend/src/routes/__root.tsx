/// <reference types="vite/client" />
import { createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router'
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
      { title: 'FlowGE' },
      {
        name: 'description',
        content: 'FlowGE — gestão profissional para engenharia civil e rotina de obras.',
      },
    ],
  }),
  errorComponent: RootErrorComponent,
  component: RootComponent,
})

function RootErrorComponent({ error }: ErrorComponentProps) {
  const mensagem = error instanceof Error ? error.message : String(error)
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#1d2125',
        color: '#b6c2cf',
        fontFamily: 'inherit',
        padding: 24,
      }}
    >
      <div
        style={{
          maxWidth: 480,
          background: '#22272b',
          borderRadius: 12,
          padding: 32,
          boxShadow: '0 8px 16px rgba(0,0,0,0.4)',
        }}
      >
        <h1 style={{ fontSize: 20, fontWeight: 600, color: '#f87168', margin: '0 0 8px' }}>
          Algo deu errado
        </h1>
        <p style={{ fontSize: 14, color: '#9fadbc', margin: '0 0 16px' }}>
          Ocorreu um erro inesperado. Tente recarregar a página.
        </p>
        <pre
          style={{
            fontSize: 12,
            color: '#8c9bab',
            background: '#1d2125',
            borderRadius: 6,
            padding: 12,
            overflow: 'auto',
            maxHeight: 160,
            margin: '0 0 16px',
          }}
        >
          {mensagem}
        </pre>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            border: 'none',
            background: '#579dff',
            color: '#1d2125',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Recarregar
        </button>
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