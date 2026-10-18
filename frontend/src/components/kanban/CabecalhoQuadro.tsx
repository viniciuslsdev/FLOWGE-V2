/** Cabeçalho do quadro: nome, favorito, filtros, membros, compartilhar e menu. */

import { useState, useRef, useEffect } from 'react'
import { Star, Filter, Share2, MoreHorizontal, X, Trash2, Pencil } from 'lucide-react'
import type { QuadroCompleto } from '~/types/quadros'
import { Avatar } from './Avatar'

export function CabecalhoQuadro({
  quadro,
  onRenomear,
  onAlternarFavorito,
  onExcluir,
}: {
  quadro: QuadroCompleto
  onRenomear: (nome: string) => Promise<void>
  onAlternarFavorito: () => Promise<void>
  onExcluir: () => Promise<void>
}) {
  const [editando, setEditando] = useState(false)
  const [nomeEdicao, setNomeEdicao] = useState(quadro.nome)
  const [menuAberto, setMenuAberto] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editando) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editando])

  const salvarNome = async () => {
    const nome = nomeEdicao.trim()
    setEditando(false)
    if (!nome || nome === quadro.nome) {
      setNomeEdicao(quadro.nome)
      return
    }
    await onRenomear(nome)
  }

  const membros = quadro.membros.slice(0, 5)
  const excedente = quadro.membros.length - membros.length

  return (
    <div className="kanban-cabecalho" onClick={() => menuAberto && setMenuAberto(false)}>
      <div className="kanban-cabecalho-esquerda">
        {editando ? (
          <input
            ref={inputRef}
            className="kanban-nome-input"
            value={nomeEdicao}
            onChange={(e) => setNomeEdicao(e.target.value)}
            onBlur={() => void salvarNome()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void salvarNome()
              }
              if (e.key === 'Escape') {
                setNomeEdicao(quadro.nome)
                setEditando(false)
              }
            }}
          />
        ) : (
          <button
            type="button"
            className="kanban-nome-quadro"
            onClick={() => {
              setNomeEdicao(quadro.nome)
              setEditando(true)
            }}
          >
            {quadro.nome}
          </button>
        )}
        <button
          type="button"
          className={`kanban-btn-favorito${quadro.favorito ? ' ativo' : ''}`}
          title={quadro.favorito ? 'Remover dos favoritos' : 'Favoritar'}
          onClick={() => void onAlternarFavorito()}
        >
          <Star size={18} fill={quadro.favorito ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="kanban-cabecalho-direita">
        <button type="button" className="kanban-btn" title="Filtros">
          <Filter size={16} />
          <span className="kanban-btn-texto">Filtros</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {membros.map((m) => (
            <Avatar key={m.usuario_id} nome={m.usuario.nome} />
          ))}
          {excedente > 0 && (
            <span
              className="kanban-avatar"
              style={{ width: 28, height: 28, background: 'rgba(161,189,217,0.3)', fontSize: 11 }}
            >
              +{excedente}
            </span>
          )}
        </div>

        <button type="button" className="kanban-btn" title="Compartilhar">
          <Share2 size={16} />
          <span className="kanban-btn-texto">Compartilhar</span>
        </button>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="kanban-btn-icon"
            title="Mais opções"
            onClick={(e) => {
              e.stopPropagation()
              setMenuAberto((v) => !v)
            }}
          >
            <MoreHorizontal size={18} />
          </button>

          {menuAberto && (
            <div className="kanban-popover" style={{ top: 36, right: 0 }} onClick={(e) => e.stopPropagation()}>
              <div className="kanban-popover-titulo">
                Menu do quadro
                <button type="button" className="kanban-btn-icon" onClick={() => setMenuAberto(false)}>
                  <X size={16} />
                </button>
              </div>
              <button
                type="button"
                className="kanban-filtros-opcao"
                onClick={() => {
                  setMenuAberto(false)
                  setNomeEdicao(quadro.nome)
                  setEditando(true)
                }}
              >
                <Pencil size={16} />
                Renomear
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
                <Trash2 size={16} />
                Excluir quadro
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
