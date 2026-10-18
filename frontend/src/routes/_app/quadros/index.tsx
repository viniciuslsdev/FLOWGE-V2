import { createFileRoute } from '@tanstack/react-router'
import { QuadrosPage } from '~/pages/Quadros'

export const Route = createFileRoute('/_app/quadros/')({
  component: QuadrosPage,
})
