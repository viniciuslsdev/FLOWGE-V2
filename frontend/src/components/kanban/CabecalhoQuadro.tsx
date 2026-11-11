/** Cabeçalho do fluxo: identidade, resumo de execução, filtros rápidos e ações. */

import { useState, useRef, useEffect } from 'react'
import {
  Star,
  Filter,
  Share2,
  MoreHorizontal,
  X,
  Trash2,
  Pencil,
  Workflow,
  Layers3,
  ListTodo,
  CircleCheck,
  Clock3,
} from 'lucide-react'
import type { QuadroCompleto, FiltroQuadro } from '~/types/quadros'
import { Avatar } from './Avatar'
import { PopoverFiltros } from './PopoverFiltros'
import { PopoverCompartilhar } from './PopoverCompartilhar'

export function CabecalhoQuadro({
  quadro,
  filtro,
  onAplicarFiltro,
  onAtualizarMembros,
  onRenomear,
  onAlternarFavorito,
  onExcluir,
}: {
  quadro: QuadroCompleto
  filtro: FiltroQuadro
  onAplicarFiltro: (filtro: FiltroQuadro) => void
  onAtualizarMembros: (membros: QuadroCompleto['membros']) => void
  onRenomear: (nome: string) => Promise<void>
  onAlternarFavorito: () => Promise<void>
  onExcluir: () => Promise<void>
}) {
  const [editando, setEditando] = useState(false)
  const [nomeEdicao, setNomeEdicao] = useState(quadro.nome)
  const [menuAberto, setMenuAberto] = useState(false)
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)
  const [compartilharAberto, setCompartilharAberto] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editando) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editando])

  const fecharPopovers = () => {
    setMenuAberto(false)
    setFiltrosAbertos(false)
    setCompartilharAberto(false)
  }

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
  const cartoes = quadro.colunas.flatMap((coluna) => coluna.cartoes)
  const totalCartoes = cartoes.length
  const totalConcluidos = cartoes.filter((cartao) => cartao.concluido).length
  const totalAtrasados = cartoes.filter(
    (cartao) => !cartao.concluido && cartao.data_entrega && new Date(cartao.data_entrega).getTime() < Date.now(),
  ).length
  const progresso = totalCartoes > 0 ? Math.round((totalConcluidos / totalCartoes) * 100) : 0
  const totalEtapas = quadro.colunas.length

  return (
    <div className="kanban-cabecalho" onClick={fecharPopovers}>
      <div className="kanban-cabecalho-topo">
        <div className="kanban-cabecalho-identidade">
          <span className="kanban-cabecalho-icone" aria-hidden>
            <Workflow size={20} />
          </span>
          <div className="kanban-cabecalho-texto">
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
            <span className="kanban-cabecalho-subtitulo">
              Fluxo de trabalho · {totalEtapas} {totalEtapas === 1 ? 'etapa' : 'etapas'}
            </span>
          </div>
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
          <div className="kanban-filtros-rapidos" aria-label="Filtros rápidos">
            <button
              type="button"
              className={`kanban-chip-filtro${filtro.mim ? ' ativo' : ''}`}
              aria-pressed={filtro.mim}
              onClick={() => onAplicarFiltro({ ...filtro, mim: !filtro.mim })}
            >
              Meus cartões
            </button>
            <button
              type="button"
              className={`kanban-chip-filtro${filtro.data === 'ATRASADO' ? ' ativo' : ''}`}
              aria-pressed={filtro.data === 'ATRASADO'}
              onClick={() => onAplicarFiltro({ ...filtro, data: filtro.data === 'ATRASADO' ? 'TODAS' : 'ATRASADO' })}
            >
              Atrasados
            </button>
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="kanban-btn-icon"
              title="Filtros"
              onClick={(e) => {
                e.stopPropagation()
                setFiltrosAbertos((v) => !v)
                setCompartilharAberto(false)
                setMenuAberto(false)
              }}
            >
              <Filter size={16} />
            </button>
            {filtrosAbertos && (
              <div onClick={(e) => e.stopPropagation()}>
                <PopoverFiltros
                  quadro={quadro}
                  filtro={filtro}
                  onAplicar={(f) => {
                    onAplicarFiltro(f)
                    setFiltrosAbertos(false)
                  }}
                  onFechar={() => setFiltrosAbertos(false)}
                />
              </div>
            )}
          </div>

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

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="kanban-btn"
              title="Compartilhar"
              onClick={(e) => {
                e.stopPropagation()
                setCompartilharAberto((v) => !v)
                setFiltrosAbertos(false)
                setMenuAberto(false)
              }}
            >
              <Share2 size={16} />
              <span className="kanban-btn-texto">Compartilhar</span>
            </button>
            {compartilharAberto && (
              <div onClick={(e) => e.stopPropagation()}>
                <PopoverCompartilhar
                  quadro={quadro}
                  onAtualizarMembros={onAtualizarMembros}
                  onFechar={() => setCompartilharAberto(false)}
                />
              </div>
            )}
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="kanban-btn-icon"
              title="Mais opções"
              onClick={(e) => {
                e.stopPropagation()
                setMenuAberto((v) => !v)
                setFiltrosAbertos(false)
                setCompartilharAberto(false)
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

      <div className="kanban-resumo">
        <div className="kanban-resumo-progresso">
          <div className="kanban-resumo-progresso-topo">
            <span>Progresso do fluxo</span>
            <strong>{progresso}%</strong>
          </div>
          <div
            className="kanban-resumo-barra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progresso}
            aria-label="Progresso do fluxo"
          >
            <span style={{ width: `${progresso}%` }} />
          </div>
        </div>
        <div className="kanban-resumo-itens">
          <div className="kanban-resumo-item">
            <Layers3 size={15} />
            <strong>{totalEtapas}</strong>
            <span>Etapas</span>
          </div>
          <div className="kanban-resumo-item">
            <ListTodo size={15} />
            <strong>{totalCartoes}</strong>
            <span>Cartões</span>
          </div>
          <div className="kanban-resumo-item concluidos">
            <CircleCheck size={15} />
            <strong>{totalConcluidos}</strong>
            <span>Concluídos</span>
          </div>
          <div className="kanban-resumo-item atrasados">
            <Clock3 size={15} />
            <strong>{totalAtrasados}</strong>
            <span>Atrasados</span>
          </div>
        </div>
      </div>
    </div>
  )
}
