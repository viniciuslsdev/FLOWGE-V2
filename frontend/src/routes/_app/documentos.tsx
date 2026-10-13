import { createFileRoute } from '@tanstack/react-router'
import { DocumentosPage } from '~/pages/em-construcao'

export const Route = createFileRoute('/_app/documentos')({
  component: DocumentosPage,
})