/** Etapa do fluxo — reordenável horizontalmente; cartões reordenáveis verticalmente. */

import { useState, useRef, useEffect, type CSSProperties } from 'react'
import { MoreHorizontal, Plus, X, Tag } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Coluna } from '~/types/quadros'
import { CartaoKanban } from './CartaoKanban'
import { ComposerCartao } from './ComposerCartao'

const CHAVE_COMPACTA = 'flowge.quadros.etiquetasCompactas'
const CORES_ETAPA = ['#5B82FF', '#2DD4BF', '#F59E0B', '#A78BFA', '#F472B6']

function lerCompacta(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(CHAVE_COMPACTA) === '1'
}

export function ColunaKanban({
  coluna,
  indice,
  onRenomear,
  onExcluir,
  onCriarCartao,
  onAbrirCartao,
  onAlternarConcluido,
}: {
  coluna: Coluna
  indice: number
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
    '--etapa-cor': CORES_ETAPA[indice % CORES_ETAPA.length],
  } as CSSProperties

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
  const totalCartoes = coluna.cartoes.length
  const concluidos = coluna.cartoes.filter((cartao) => cartao.concluido).length
  const progresso = totalCartoes > 0 ? Math.round((concluidos / totalCartoes) * 100) : 0

  return (
    <div
      ref={setNodeRef}
      style={estilo}
      className={`kanban-coluna${isDragging ? ' arrastando' : ''}`}
      onClick={() => menuAberto && setMenuAberto(false)}
    >
      <div className="kanban-coluna-titulo">
        <span className="kanban-coluna-indice" aria-hidden>
          {String(indice + 1).padStart(2, '0')}
        </span>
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
          title="Menu da etapa"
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
              Etapa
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
              Novo cartão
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
              Excluir etapa
            </button>
          </div>
        )}
      </div>

      <div className="kanban-coluna-progresso" title={`${concluidos} de ${totalCartoes} cartões concluídos`}>
        <span>
          {concluidos}/{totalCartoes}
        </span>
        <span className="kanban-coluna-progresso-barra">
          <span style={{ width: `${progresso}%` }} />
        </span>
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
            <Plus size={16} className="kanban-adicionar-cartao-icone" />
            <span>Novo cartão</span>
          </button>
        )}
      </div>
    </div>
  )
}
