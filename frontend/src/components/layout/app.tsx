/** Layout principal autenticado: sidebar + conteúdo. */

import type { ReactNode } from 'react'
import { Sidebar } from './sidebar'

export function LayoutApp({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen bg-[var(--cor-fundo)]">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl p-6">
          {children}
        </div>
      </main>
    </div>
  )
}