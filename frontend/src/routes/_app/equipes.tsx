import { createFileRoute } from '@tanstack/react-router'
import { EquipesPage } from '~/pages/equipes'

export const Route = createFileRoute('/_app/equipes')({
  component: EquipesPage,
})