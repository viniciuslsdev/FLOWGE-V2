/** Layout principal autenticado: sidebar + header + conteúdo. Rotas com telaCheia escondem chrome. */

import type { ReactNode } from 'react'
import { useMatches } from '@tanstack/react-router'
import { Sidebar } from './sidebar'
import { Header } from './header'

export function LayoutApp({ children }: { children: ReactNode }) {
  const matches = useMatches()
  const telaCheia = matches.some(
    (m) => (m.loaderData as { telaCheia?: boolean } | undefined)?.telaCheia === true,
  )

  if (telaCheia) {
    return (
      <div className="flex h-screen overflow-hidden">
        <main className="flex-1 overflow-hidden">{children}</main>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-[var(--cor-fundo)]">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
