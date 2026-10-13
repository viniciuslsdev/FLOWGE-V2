import { createFileRoute } from '@tanstack/react-router'
import { TarefasPage } from '~/pages/tarefas'

export const Route = createFileRoute('/_app/tarefas')({
  component: TarefasPage,
})