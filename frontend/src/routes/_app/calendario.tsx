import { createFileRoute } from '@tanstack/react-router'
import { CalendarioPage } from '~/pages/em-construcao'

export const Route = createFileRoute('/_app/calendario')({
  component: CalendarioPage,
})