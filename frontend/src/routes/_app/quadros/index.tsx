import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/quadros/')({
  beforeLoad: () => {
    throw redirect({ to: '/obras' })
  },
})
