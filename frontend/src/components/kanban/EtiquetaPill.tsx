/** Pílula de etiqueta colorida — texto preto sobre fundo colorido. */

import type { CorEtiqueta, Etiqueta } from '~/types/quadros'

export const CORES_ETIQUETA: Record<CorEtiqueta, string> = {
  VERDE: '#4BCE97',
  AMARELO: '#F5CD47',
  LARANJA: '#FEA362',
  VERMELHO: '#F87168',
  ROXO: '#9F8FEF',
  AZUL: '#579DFF',
  LIMA: '#94C748',
  ROSA: '#E774BB',
  CEU: '#6CC3E0',
  CINZA: '#8590A2',
}

export const ORDEM_CORES: CorEtiqueta[] = [
  'VERDE',
  'AMARELO',
  'LARANJA',
  'VERMELHO',
  'ROXO',
  'AZUL',
  'LIMA',
  'ROSA',
  'CEU',
  'CINZA',
]

export function EtiquetaPill({
  etiqueta,
  compacta = false,
  onClick,
}: {
  etiqueta: Etiqueta
  compacta?: boolean
  onClick?: () => void
}) {
  const fundo = CORES_ETIQUETA[etiqueta.cor]

  if (compacta) {
    return (
      <span
        className="kanban-etiqueta-compacta"
        style={{ background: fundo }}
        onClick={(e) => {
          e.stopPropagation()
          onClick?.()
        }}
        title={etiqueta.nome ?? undefined}
      />
    )
  }

  return (
    <span
      className="kanban-etiqueta"
      style={{ background: fundo }}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
    >
      {etiqueta.nome ?? ''}
    </span>
  )
}
