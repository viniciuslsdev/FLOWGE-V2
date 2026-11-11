import { createFileRoute } from '@tanstack/react-router'
import { ObraDetalhePage } from '~/pages/obra-detalhe'

export const Route = createFileRoute('/_app/obras/$obraId/')({
  component: ObraVisaoGeralRoute,
})

function ObraVisaoGeralRoute() {
  const { obraId } = Route.useParams()
  return <ObraDetalhePage obraId={obraId} />
}
