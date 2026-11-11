import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/tarefas')({
  beforeLoad: () => {
    throw redirect({ to: '/obras' })
  },
})
