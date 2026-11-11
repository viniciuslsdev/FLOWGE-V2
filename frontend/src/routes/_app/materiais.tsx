import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/materiais')({
  beforeLoad: () => {
    throw redirect({ to: '/obras' })
  },
})
