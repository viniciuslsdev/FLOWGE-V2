import { createFileRoute } from '@tanstack/react-router'
import { FinanceiroPage } from '~/pages/financeiro'

export const Route = createFileRoute('/_app/obras/$obraId/financeiro')({
  component: FinanceiroObraRoute,
})

function FinanceiroObraRoute() {
  const { obraId } = Route.useParams()
  return <FinanceiroPage obraId={obraId} />
}
