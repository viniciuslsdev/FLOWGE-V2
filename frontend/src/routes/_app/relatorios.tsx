import { createFileRoute } from '@tanstack/react-router'
import { RelatoriosPage } from '~/pages/em-construcao'

export const Route = createFileRoute('/_app/relatorios')({
  component: RelatoriosPage,
})