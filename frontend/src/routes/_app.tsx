import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useAuth, estaAutenticado } from '~/contexts/auth'
import { LayoutApp } from '~/components/layout/app'

export const Route = createFileRoute('/_app')({
  beforeLoad: () => {
    if (!estaAutenticado()) {
      throw new Error('NAO_AUTENTICADO')
    }
  },
  onError: (error) => {
    if ((error as Error).message === 'NAO_AUTENTICADO') {
      window.location.href = '/'
    }
  },
  component: AppLayout,
})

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