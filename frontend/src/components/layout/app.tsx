/** Layout principal autenticado: sidebar + header + conteúdo. */

import type { ReactNode } from 'react'
import { Sidebar } from './sidebar'
import { Header } from './header'

export function LayoutApp({ children }: { children: ReactNode }) {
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
