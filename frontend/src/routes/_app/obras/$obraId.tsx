import { createFileRoute } from '@tanstack/react-router'
import { ObraWorkspacePage } from '~/pages/obra-workspace'

export const Route = createFileRoute('/_app/obras/$obraId')({
  component: ObraWorkspacePage,
})
