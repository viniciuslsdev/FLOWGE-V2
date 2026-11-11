import { createFileRoute } from '@tanstack/react-router'
import { OcorrenciasPage } from '~/pages/ocorrencias'

export const Route = createFileRoute('/_app/obras/$obraId/ocorrencias')({
  component: OcorrenciasObraRoute,
})

function OcorrenciasObraRoute() {
  const { obraId } = Route.useParams()
  return <OcorrenciasPage obraId={obraId} />
}
