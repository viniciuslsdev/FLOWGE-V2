/** Layout principal autenticado: sidebar + header + conteúdo. Rotas largas usam a área toda. */

import type { ReactNode } from 'react'
import { useMatches } from '@tanstack/react-router'
import { Sidebar } from './sidebar'
import { Header } from './header'

export function LayoutApp({ children }: { children: ReactNode }) {
  const matches = useMatches()
  const conteudoLargo = matches.some(
    (m) => (m.loaderData as { conteudoLargo?: boolean } | undefined)?.conteudoLargo === true,
  )

  return (
    <div className="flex h-screen bg-[var(--cor-fundo)]">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        {conteudoLargo ? (
          <main className="flex-1 overflow-hidden">{children}</main>
        ) : (
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-7xl p-6">{children}</div>
          </main>
        )}
      </div>
    </div>
  )
}
