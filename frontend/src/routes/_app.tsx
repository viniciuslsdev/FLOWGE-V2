import { createFileRoute, Outlet, useNavigate, ErrorComponent } from '@tanstack/react-router'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useAuth, estaAutenticado } from '~/contexts/auth'
import { LayoutApp } from '~/components/layout/app'

export const Route = createFileRoute('/_app')({
  beforeLoad: () => {
    // No SSR não há window/localStorage — o cliente cuida da autenticação.
    if (typeof window === 'undefined') return
    if (!estaAutenticado()) {
      throw new Error('NAO_AUTENTICADO')
    }
  },
  onError: (error) => {
    if ((error as Error).message === 'NAO_AUTENTICADO' && typeof window !== 'undefined') {
      window.location.href = '/'
    }
  },
  errorComponent: QuadroErroApp,
  component: AppLayout,
})

function QuadroErroApp({ error }: ErrorComponentProps) {
  const mensagem = error instanceof Error ? error.message : String(error)
  if (mensagem === 'NAO_AUTENTICADO') return null
  return <ErrorComponent error={error} />
}

function AppLayout() {
  const { usuario } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!usuario) navigate({ to: '/' })
  }, [usuario, navigate])

  if (!usuario) return null

  return (
    <LayoutApp>
      <Outlet />
    </LayoutApp>
  )
}
