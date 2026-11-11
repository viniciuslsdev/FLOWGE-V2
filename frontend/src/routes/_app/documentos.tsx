import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/documentos')({
  beforeLoad: () => {
    throw redirect({ to: '/obras' })
  },
})
