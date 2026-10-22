/** Coluna do quadro — reordenável horizontalmente; cartões reordenáveis verticalmente. */

import { useState, useRef, useEffect } from 'react'
import { MoreHorizontal, Plus, X, Tag, SquareKanban } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Coluna } from '~/types/quadros'
import { CartaoKanban } from './CartaoKanban'
import { ComposerCartao } from './ComposerCartao'

const CHAVE_COMPACTA = 'flowge.quadros.etiquetasCompactas'

function lerCompacta(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(CHAVE_COMPACTA) === '1'
}

export function ColunaKanban({
  coluna,
  onRenomear,
  onExcluir,
  onCriarCartao,
  onAbrirCartao,
  onAlternarConcluido,
}: {
  coluna: Coluna
  onRenomear: (titulo: string) => Promise<void>
  onExcluir: () => Promise<void>
  onCriarCartao: (titulo: string) => Promise<void>
  onAbrirCartao: (cartaoId: string) => void
  onAlternarConcluido?: (cartaoId: string, concluido: boolean) => void
}) {
  const [editando, setEditando] = useState(false)
  const [tituloEdicao, setTituloEdicao] = useState(coluna.titulo)
  const [menuAberto, setMenuAberto] = useState(false)
  const [composerAberto, setComposerAberto] = useState(false)
  const [compactaEtiquetas, setCompactaEtiquetas] = useState(lerCompacta)
  const inputRef = useRef<HTMLInputElement>(null)

  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: `coluna-${coluna.id}` })

  const estilo = {
    transform: CSS.Translate.toString(transform),
    transition,
  }

  useEffect(() => {
    if (editando) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editando])

  const salvarTitulo = async () => {
    const titulo = tituloEdicao.trim()
    setEditando(false)
    if (!titulo || titulo === coluna.titulo) {
      setTituloEdicao(coluna.titulo)
      return
    }
    await onRenomear(titulo)
  }

  const alternarCompacta = () => {
    setCompactaEtiquetas((v) => {
      const novo = !v
      window.localStorage.setItem(CHAVE_COMPACTA, novo ? '1' : '0')
      return novo
    })
    setMenuAberto(false)
  }

  const idsCartoes = coluna.cartoes.map((c) => `cartao-${c.id}`)

  return (
    <div
      ref={setNodeRef}
      style={estilo}
      className={`kanban-coluna${isDragging ? ' arrastando' : ''}`}
      onClick={() => menuAberto && setMenuAberto(false)}
    >
      <div className="kanban-coluna-titulo">
        {editando ? (
          <input
            ref={inputRef}
            className="kanban-coluna-titulo-input"
            value={tituloEdicao}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => setTituloEdicao(e.target.value)}
            onBlur={() => void salvarTitulo()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void salvarTitulo()
              }
              if (e.key === 'Escape') {
                setTituloEdicao(coluna.titulo)
                setEditando(false)
              }
            }}
          />
        ) : (
        <span
          ref={setActivatorNodeRef}
          className="kanban-coluna-titulo-texto"
          onClick={() => {
            setTituloEdicao(coluna.titulo)
            setEditando(true)
          }}
          {...attributes}
          {...listeners}
        >
          {coluna.titulo}
        </span>
        )}
        {coluna.cartoes.length > 0 && (
          <span className="kanban-coluna-contagem">{coluna.cartoes.length}</span>
        )}
        <button
          type="button"
          className="kanban-coluna-menu"
          title="Menu da lista"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            setMenuAberto((v) => !v)
          }}
        >
          <MoreHorizontal size={18} />
        </button>

        {menuAberto && (
          <div className="kanban-popover" style={{ top: 40, right: 8 }} onClick={(e) => e.stopPropagation()}>
            <div className="kanban-popover-titulo">
              Lista
              <button type="button" className="kanban-btn-icon" onClick={() => setMenuAberto(false)}>
                <X size={16} />
              </button>
            </div>
            <button
              type="button"
              className="kanban-filtros-opcao"
              onClick={() => {
                setMenuAberto(false)
                setComposerAberto(true)
              }}
            >
              <Plus size={16} />
              Adicionar cartão
            </button>
            <button
              type="button"
              className="kanban-filtros-opcao"
              onClick={alternarCompacta}
            >
              <Tag size={16} />
              {compactaEtiquetas ? 'Mostrar etiquetas' : 'Etiquetas compactas'}
            </button>
            <button
              type="button"
              className="kanban-filtros-opcao"
              onClick={() => {
                setMenuAberto(false)
                void onExcluir()
              }}
              style={{ color: '#F87168' }}
            >
              Excluir lista
            </button>
          </div>
        )}
      </div>

      <SortableContext items={idsCartoes} strategy={verticalListSortingStrategy}>
        <div className="kanban-coluna-cartoes">
          {coluna.cartoes.map((cartao) => (
            <CartaoKanban
              key={cartao.id}
              cartao={cartao}
              compactaEtiquetas={compactaEtiquetas}
              onAbrir={() => onAbrirCartao(cartao.id)}
              onAlternarConcluido={(concluido) => onAlternarConcluido?.(cartao.id, concluido)}
            />
          ))}
        </div>
      </SortableContext>

      <div className="kanban-coluna-rodape">
        {composerAberto ? (
          <ComposerCartao
            onAdicionar={async (titulo) => {
              await onCriarCartao(titulo)
            }}
            onFechar={() => setComposerAberto(false)}
          />
        ) : (
          <button type="button" className="kanban-adicionar-cartao" onClick={() => setComposerAberto(true)}>
            <span>Adicionar um cartão</span>
            <SquareKanban size={16} className="kanban-adicionar-cartao-icone" />
          </button>
        )}
      </div>
    </div>
  )
}
