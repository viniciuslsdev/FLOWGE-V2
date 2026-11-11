import { createFileRoute } from '@tanstack/react-router'
import { TarefasPage } from '~/pages/tarefas'

export const Route = createFileRoute('/_app/obras/$obraId/tarefas')({
  component: TarefasObraRoute,
})

function TarefasObraRoute() {
  const { obraId } = Route.useParams()
  return <TarefasPage obraId={obraId} />
}
