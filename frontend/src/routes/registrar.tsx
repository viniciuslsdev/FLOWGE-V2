import { createFileRoute, Navigate } from '@tanstack/react-router'
import { useAuth } from '~/contexts/auth'
import { RegistrarPage } from '~/pages/registrar'

export const Route = createFileRoute('/registrar')({
  component: RegistrarRoute,
})

function RegistrarRoute() {
  const { usuario } = useAuth()
  if (usuario) return <Navigate to="/dashboard" />
  return <RegistrarPage />
}