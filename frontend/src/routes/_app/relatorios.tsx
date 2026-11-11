import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/relatorios')({
  beforeLoad: () => {
    throw redirect({ to: '/dashboard', search: { aba: 'relatorios' } })
  },
})
