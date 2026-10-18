/** Rota do modal de cartão: renderiza o board (via layout) + o modal por cima. */

import { useParams } from '@tanstack/react-router'
import { ModalCartao } from '../components/kanban/ModalCartao'

export function CartaoModal() {
  const { quadroId, cartaoId } = useParams({ from: '/_app/quadros/$quadroId/cartoes/$cartaoId' })
  return <ModalCartao quadroId={quadroId} cartaoId={cartaoId} />
}
