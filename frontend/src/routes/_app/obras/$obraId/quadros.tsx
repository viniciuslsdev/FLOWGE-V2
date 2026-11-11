import { createFileRoute } from '@tanstack/react-router'
import { QuadrosPage } from '~/pages/Quadros'

export const Route = createFileRoute('/_app/obras/$obraId/quadros')({
  component: QuadrosObraRoute,
})

function QuadrosObraRoute() {
  const { obraId } = Route.useParams()
  return <QuadrosPage obraId={obraId} />
}
