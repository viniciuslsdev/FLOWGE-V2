import { createFileRoute } from '@tanstack/react-router'
import { RelatoriosPage } from '~/pages/relatorios'

export const Route = createFileRoute('/_app/relatorios')({
  component: RelatoriosPage,
})