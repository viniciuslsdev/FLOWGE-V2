import { createFileRoute } from '@tanstack/react-router'
import { MateriaisPage } from '~/pages/materiais'

export const Route = createFileRoute('/_app/obras/$obraId/materiais')({
  component: MateriaisObraRoute,
})

function MateriaisObraRoute() {
  const { obraId } = Route.useParams()
  return <MateriaisPage obraId={obraId} />
}
