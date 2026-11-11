import { createFileRoute } from '@tanstack/react-router'
import { EquipesPage } from '~/pages/equipes'

export const Route = createFileRoute('/_app/obras/$obraId/equipe')({
  component: EquipeObraRoute,
})

function EquipeObraRoute() {
  const { obraId } = Route.useParams()
  return <EquipesPage obraId={obraId} />
}
