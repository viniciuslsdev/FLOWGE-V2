/** Layout principal autenticado: sidebar + header + conteúdo. Rotas largas usam a área toda. */

import { useEffect, useState, type ReactNode } from 'react'
import { useMatches, useRouterState } from '@tanstack/react-router'
import { Sidebar } from './sidebar'
import { Header } from './header'

export function LayoutApp({ children }: { children: ReactNode }) {
  const matches = useMatches()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [menuAberto, setMenuAberto] = useState(false)

  const conteudoLargo = matches.some(
    (m) => (m.loaderData as { conteudoLargo?: boolean } | undefined)?.conteudoLargo === true,
  )

  useEffect(() => {
    setMenuAberto(false)
  }, [pathname])

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-transparent">
      <Sidebar aberta={menuAberto} onFechar={() => setMenuAberto(false)} />

      {menuAberto && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMenuAberto(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onAbrirMenu={() => setMenuAberto(true)} />
        {conteudoLargo ? (
          <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
        ) : (
          <main className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[var(--largura-conteudo)] px-4 pb-10 pt-5 sm:px-6 sm:pt-6 lg:px-8">{children}</div>
          </main>
        )}
      </div>
    </div>
  )
}
