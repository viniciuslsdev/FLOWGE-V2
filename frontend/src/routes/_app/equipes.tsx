import { createFileRoute } from '@tanstack/react-router'
import { EquipesPage } from '~/pages/em-construcao'

export const Route = createFileRoute('/_app/equipes')({
  component: EquipesPage,
})