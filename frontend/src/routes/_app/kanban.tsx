import { createFileRoute } from '@tanstack/react-router'
import { KanbanPage } from '~/pages/kanban'

export const Route = createFileRoute('/_app/kanban')({
  component: KanbanPage,
})
