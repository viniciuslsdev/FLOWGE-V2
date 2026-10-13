import { createFileRoute } from '@tanstack/react-router'
import { MateriaisPage } from '~/pages/materiais'

export const Route = createFileRoute('/_app/materiais')({
  component: MateriaisPage,
})
