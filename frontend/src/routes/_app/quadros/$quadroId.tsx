import { createFileRoute } from '@tanstack/react-router'
import { QuadroDetalhePage } from '~/pages/QuadroDetalhe'

export const Route = createFileRoute('/_app/quadros/$quadroId')({
  loader: () => ({ telaCheia: true }),
  component: QuadroDetalhePage,
})
