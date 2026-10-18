import { createFileRoute } from '@tanstack/react-router'
import { CartaoModal } from '~/pages/CartaoModal'

export const Route = createFileRoute('/_app/quadros/$quadroId/cartoes/$cartaoId')({
  component: CartaoModal,
})
