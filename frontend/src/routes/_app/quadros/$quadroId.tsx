import { createFileRoute } from '@tanstack/react-router'
import { QuadroDetalhePage } from '~/pages/QuadroDetalhe'

export const Route = createFileRoute('/_app/quadros/$quadroId')({
  // O quadro fica dentro do shell do app (sidebar + header), ocupando toda a área útil.
  loader: () => ({ conteudoLargo: true }),
  component: QuadroDetalhePage,
})
