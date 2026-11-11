import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/ocorrencias')({
  beforeLoad: () => {
    throw redirect({ to: '/obras' })
  },
})
