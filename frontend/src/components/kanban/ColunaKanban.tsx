/** Coluna do quadro: título editável, menu, lista de cartões e rodapé. */

import { useState, useRef, useEffect } from 'react'
import { MoreHorizontal, Plus, X } from 'lucide-react'
import type { Coluna } from '~/types/quadros'
import { CartaoKanban } from './CartaoKanban'
import { ComposerCartao } from './ComposerCartao'

export function ColunaKanban({
  coluna,
  onRenomear,
  onExcluir,
  onCriarCartao,
  onAbrirCartao,
}: {
  coluna: Coluna
  onRenomear: (titulo: string) => Promise<void>
  onExcluir: () => Promise<void>
  onCriarCartao: (titulo: string) => Promise<void>
  onAbrirCartao: (cartaoId: string) => void
}) {
  const [editando, setEditando] = useState(false)
  const [tituloEdicao, setTituloEdicao] = useState(coluna.titulo)
  const [menuAberto, setMenuAberto] = useState(false)
  const [composerAberto, setComposerAberto] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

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

  return (
    <div className="kanban-coluna" onClick={() => menuAberto && setMenuAberto(false)}>
      <div className="kanban-coluna-titulo">
        {editando ? (
          <input
            ref={inputRef}
            className="kanban-coluna-titulo-input"
            value={tituloEdicao}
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
            className="kanban-coluna-titulo-texto"
            onClick={() => {
              setTituloEdicao(coluna.titulo)
              setEditando(true)
            }}
          >
            {coluna.titulo}
          </span>
        )}
        <button
          type="button"
          className="kanban-coluna-menu"
          title="Menu da lista"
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

      <div className="kanban-coluna-cartoes">
        {coluna.cartoes.map((cartao) => (
          <CartaoKanban key={cartao.id} cartao={cartao} onAbrir={() => onAbrirCartao(cartao.id)} />
        ))}
      </div>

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
            <Plus size={16} />
            Adicionar um cartão
          </button>
        )}
      </div>
    </div>
  )
}
