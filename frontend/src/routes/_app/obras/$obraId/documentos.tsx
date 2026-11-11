import { createFileRoute } from '@tanstack/react-router'
import { DocumentosPage } from '~/pages/documentos'

export const Route = createFileRoute('/_app/obras/$obraId/documentos')({
  component: DocumentosObraRoute,
})

function DocumentosObraRoute() {
  const { obraId } = Route.useParams()
  return <DocumentosPage obraId={obraId} />
}
