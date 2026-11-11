import { createFileRoute } from '@tanstack/react-router'
import { ObrasPage } from '~/pages/obras'

export const Route = createFileRoute('/_app/obras/')({
  component: ObrasPage,
})
