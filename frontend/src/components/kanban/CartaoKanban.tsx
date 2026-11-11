/** Cartão do fluxo — arrastável via @dnd-kit a partir de qualquer ponto. */

import { AlignLeft, MessageSquare, Paperclip, CheckSquare, Clock, ArrowUpRight, Check } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Cartao } from '~/types/quadros'
import { EtiquetaPill } from './EtiquetaPill'
import { Avatar } from './Avatar'

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function formatarDataCurta(iso: string): string {
  const d = new Date(iso)
  return `${d.getDate()} ${MESES[d.getMonth()]}`
}

type StatusData = 'atrasado' | 'proximo' | 'concluido' | 'normal'

function statusVencimento(dataEntrega: string, concluido: boolean): StatusData {
  if (concluido) return 'concluido'
  const agora = Date.now()
  const data = new Date(dataEntrega).getTime()
  if (data < agora) return 'atrasado'
  if (data - agora < 24 * 60 * 60 * 1000) return 'proximo'
  return 'normal'
}

export function CartaoKanban({
  cartao,
  compactaEtiquetas = false,
  onAbrir,
  onAlternarConcluido,
}: {
  cartao: Cartao
  compactaEtiquetas?: boolean
  onAbrir?: () => void
  onAlternarConcluido?: (concluido: boolean) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `cartao-${cartao.id}`,
  })

  const estilo = {
    transform: CSS.Translate.toString(transform),
    transition,
  }

  const totalItens = cartao.checklists.reduce((s, c) => s + c.itens.length, 0)
  const itensConcluidos = cartao.checklists.reduce((s, c) => s + c.itens.filter((i) => i.concluido).length, 0)

  const temEmblemas =
    Boolean(cartao.descricao) ||
    cartao.comentarios.length > 0 ||
    cartao.anexos.length > 0 ||
    totalItens > 0 ||
    Boolean(cartao.data_entrega)

  const statusData = cartao.data_entrega ? statusVencimento(cartao.data_entrega, cartao.concluido) : 'normal'

  return (
    <div
      ref={setNodeRef}
      style={estilo}
      className={`kanban-cartao${isDragging ? ' arrastando' : ''}${statusData !== 'normal' ? ` ${statusData}` : ''}`}
      onClick={() => {
        if (!isDragging) onAbrir?.()
      }}
      {...attributes}
      {...listeners}
    >
      {cartao.etiquetas.length > 0 && (
        <div className="kanban-cartao-etiquetas">
          {cartao.etiquetas.map((ce) => (
            <EtiquetaPill key={ce.etiqueta_id} etiqueta={ce.etiqueta} compacta={compactaEtiquetas} />
          ))}
        </div>
      )}

      <div className="kanban-cartao-linha-titulo">
        <span className="kanban-cartao-check-slot">
          <button
            type="button"
            className={`kanban-cartao-check${cartao.concluido ? ' concluido' : ''}`}
            title={cartao.concluido ? 'Marcar como pendente' : 'Marcar como concluído'}
            aria-label={cartao.concluido ? 'Marcar como pendente' : 'Marcar como concluído'}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onAlternarConcluido?.(!cartao.concluido)
            }}
          >
            {cartao.concluido && <Check size={11} strokeWidth={3.5} />}
          </button>
        </span>
        <div className="kanban-cartao-titulo">{cartao.titulo}</div>
      </div>

      {temEmblemas && (
        <div className="kanban-cartao-inferior">
          {cartao.descricao && (
            <span className="kanban-emblema" title="Descrição">
              <AlignLeft />
            </span>
          )}
          {cartao.comentarios.length > 0 && (
            <span className="kanban-emblema" title="Comentários">
              <MessageSquare />
              {cartao.comentarios.length}
            </span>
          )}
          {cartao.anexos.length > 0 && (
            <span className="kanban-emblema" title="Anexos">
              <Paperclip />
              {cartao.anexos.length}
            </span>
          )}
          {totalItens > 0 && (
            <span
              className={`kanban-badge-checklist${itensConcluidos === totalItens ? ' completo' : ''}`}
              title="Checklist"
            >
              <CheckSquare />
              {itensConcluidos}/{totalItens}
            </span>
          )}
          {cartao.data_entrega && (
            <span className={`kanban-badge-data ${statusData}`} title="Data de entrega">
              <Clock />
              {formatarDataCurta(cartao.data_entrega)}
            </span>
          )}
          {cartao.membros.length > 0 && (
            <span className="kanban-cartao-membros">
              {cartao.membros.map((cm) => (
                <Avatar key={cm.usuario_id} nome={cm.usuario.nome} />
              ))}
            </span>
          )}
        </div>
      )}

      {!temEmblemas && cartao.membros.length > 0 && (
        <div className="kanban-cartao-inferior">
          <span className="kanban-cartao-membros" style={{ marginLeft: 0 }}>
            {cartao.membros.map((cm) => (
              <Avatar key={cm.usuario_id} nome={cm.usuario.nome} />
            ))}
          </span>
        </div>
      )}

      <button
        type="button"
        className="kanban-cartao-lapis"
        title="Abrir cartão"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          onAbrir?.()
        }}
      >
        <ArrowUpRight size={14} />
      </button>
    </div>
  )
}
