import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/calendario')({
  beforeLoad: () => {
    throw redirect({ to: '/dashboard', search: { aba: 'calendario' } })
  },
})
