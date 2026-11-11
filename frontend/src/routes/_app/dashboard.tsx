import { createFileRoute } from '@tanstack/react-router'
import { DashboardPage } from '~/pages/dashboard'

type DashboardSearch = {
  aba?: 'geral' | 'calendario' | 'relatorios'
}

export const Route = createFileRoute('/_app/dashboard')({
  validateSearch: (search: Record<string, unknown>): DashboardSearch => ({
    aba: search.aba === 'calendario' || search.aba === 'relatorios' ? search.aba : 'geral',
  }),
  component: DashboardPage,
})
