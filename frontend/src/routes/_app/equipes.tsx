import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/equipes')({
  beforeLoad: () => {
    throw redirect({ to: '/obras' })
  },
})
