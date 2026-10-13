import { createFileRoute } from '@tanstack/react-router'
import { OcorrenciasPage } from '~/pages/ocorrencias'

export const Route = createFileRoute('/_app/ocorrencias')({
  component: OcorrenciasPage,
})