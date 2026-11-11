/** Página do quadro (estilo Trello): cabeçalho + colunas + cartões com drag-and-drop. */

import { useEffect, useState, useCallback, useRef } from 'react'
import { Link, useNavigate, useParams, Outlet } from '@tanstack/react-router'
import { AlertTriangle, ArrowLeft } from 'lucide-react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
  type DragCancelEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from '@dnd-kit/sortable'
import { quadrosApi } from '../services/quadros'
import {
  type QuadroCompleto,
  type Cartao,
  type FiltroQuadro,
  FILTRO_VAZIO,
  filtroAtivo,
  cartaoPassaFiltro,
} from '../types/quadros'
import { useAuth } from '../contexts/auth'
import { CabecalhoQuadro } from '../components/kanban/CabecalhoQuadro'
import { ColunaKanban } from '../components/kanban/ColunaKanban'
import { ComposerColuna } from '../components/kanban/ComposerColuna'
import { EtiquetaPill } from '../components/kanban/EtiquetaPill'
import { Avatar } from '../components/kanban/Avatar'

export function QuadroDetalhePage() {
  const { quadroId } = useParams({ from: '/_app/quadros/$quadroId' })
  const navigate = useNavigate()
  const { usuario } = useAuth()
  const [quadro, setQuadro] = useState<QuadroCompleto | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [erroAcao, setErroAcao] = useState('')
  const [idArrastando, setIdArrastando] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<FiltroQuadro>(FILTRO_VAZIO)
  const ignorarCliqueRef = useRef(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCarregando(true)
      setErro('')
    }
    try {
      const { quadro } = await quadrosApi.buscar(quadroId, { cache: !silencioso })
      setQuadro(quadro)
    } catch (err) {
      if (!silencioso) {
        setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar o quadro.')
      }
    } finally {
      if (!silencioso) setCarregando(false)
    }
  }, [quadroId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  useEffect(() => {
    const revalidar = () => {
      if (document.visibilityState !== 'visible' || idArrastando) return
      void carregar(true)
    }
    const intervalo = window.setInterval(revalidar, 20000)
    window.addEventListener('focus', revalidar)
    document.addEventListener('visibilitychange', revalidar)
    return () => {
      window.clearInterval(intervalo)
      window.removeEventListener('focus', revalidar)
      document.removeEventListener('visibilitychange', revalidar)
    }
  }, [carregar, idArrastando])

  const tratarErro = (err: unknown, fallback: string) => {
    setErroAcao((err as { mensagem?: string }).mensagem ?? fallback)
  }

  // ------------------------------------------------------------- quadro

  const renomearQuadro = async (nome: string) => {
    try {
      const { quadro: atualizado } = await quadrosApi.atualizar(quadroId, { nome })
      setQuadro((q) => (q ? { ...q, ...atualizado } : q))
      setErroAcao('')
    } catch (err) {
      tratarErro(err, 'Erro ao renomear o quadro.')
    }
  }

  const alternarFavorito = async () => {
    if (!quadro) return
    try {
      const { quadro: atualizado } = await quadrosApi.atualizar(quadroId, { favorito: !quadro.favorito })
      setQuadro((q) => (q ? { ...q, ...atualizado } : q))
    } catch (err) {
      tratarErro(err, 'Erro ao favoritar o quadro.')
    }
  }

  const excluirQuadro = async () => {
    if (!window.confirm('Tem certeza que deseja excluir este quadro?')) return
    try {
      await quadrosApi.excluir(quadroId)
      if (quadro?.obra_id) {
        navigate({ to: '/obras/$obraId/quadros', params: { obraId: quadro.obra_id } })
      } else {
        navigate({ to: '/obras' })
      }
    } catch (err) {
      tratarErro(err, 'Erro ao excluir o quadro.')
    }
  }

  // ------------------------------------------------------------- colunas

  const criarColuna = async (titulo: string) => {
    try {
      const { coluna } = await quadrosApi.criarColuna(quadroId, titulo)
      setQuadro((q) => (q ? { ...q, colunas: [...q.colunas, { ...coluna, cartoes: [] }] } : q))
      setErroAcao('')
    } catch (err) {
      tratarErro(err, 'Erro ao criar a lista.')
    }
  }

  const renomearColuna = async (colunaId: string, titulo: string) => {
    try {
      const { coluna } = await quadrosApi.atualizarColuna(colunaId, { titulo })
      setQuadro((q) =>
        q ? { ...q, colunas: q.colunas.map((c) => (c.id === colunaId ? { ...c, titulo: coluna.titulo } : c)) } : q,
      )
    } catch (err) {
      tratarErro(err, 'Erro ao renomear a lista.')
    }
  }

  const excluirColuna = async (colunaId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta lista?')) return
    try {
      await quadrosApi.excluirColuna(colunaId)
      setQuadro((q) => (q ? { ...q, colunas: q.colunas.filter((c) => c.id !== colunaId) } : q))
    } catch (err) {
      tratarErro(err, 'Erro ao excluir a lista.')
    }
  }

  // ------------------------------------------------------------- cartões

  const criarCartao = async (colunaId: string, titulo: string) => {
    try {
      const { cartao } = await quadrosApi.criarCartao(colunaId, titulo)
      setQuadro((q) =>
        q
          ? {
              ...q,
              colunas: q.colunas.map((c) =>
                c.id === colunaId ? { ...c, cartoes: [...c.cartoes, cartao] } : c,
              ),
            }
          : q,
      )
      setErroAcao('')
    } catch (err) {
      tratarErro(err, 'Erro ao criar o cartão.')
    }
  }

  const abrirCartao = (cartaoId: string) => {
    if (ignorarCliqueRef.current) return
    navigate({ to: `/quadros/${quadroId}/cartoes/${cartaoId}` })
  }

  const alternarConcluido = async (cartaoId: string, concluido: boolean) => {
    const snapshot = quadro
    setQuadro((q) =>
      q
        ? {
            ...q,
            colunas: q.colunas.map((c) => ({
              ...c,
              cartoes: c.cartoes.map((ct) => (ct.id === cartaoId ? { ...ct, concluido } : ct)),
            })),
          }
        : q,
    )
    try {
      await quadrosApi.atualizarCartao(cartaoId, { concluido })
    } catch {
      setQuadro(snapshot)
      setErroAcao('Erro ao atualizar o cartão.')
    }
  }

  // ------------------------------------------------- drag-and-drop

  function aoIniciarArrasto(event: DragStartEvent) {
    ignorarCliqueRef.current = true
    setIdArrastando(String(event.active.id))
  }

  function aoCancelarArrasto(_event: DragCancelEvent) {
    setIdArrastando(null)
    setTimeout(() => {
      ignorarCliqueRef.current = false
    }, 0)
  }

  function aoFinalizarArrasto(event: DragEndEvent) {
    setIdArrastando(null)
    setTimeout(() => {
      ignorarCliqueRef.current = false
    }, 0)

    const { active, over } = event
    if (!over || !quadro) return

    const activeId = String(active.id)
    const overId = String(over.id)
    if (activeId === overId) return

    // ------------------------------------------------- reordenar colunas
    if (activeId.startsWith('coluna-') && overId.startsWith('coluna-')) {
      const oldIndex = quadro.colunas.findIndex((c) => `coluna-${c.id}` === activeId)
      const newIndex = quadro.colunas.findIndex((c) => `coluna-${c.id}` === overId)
      if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return

      const snapshot = quadro
      const novasColunas = arrayMove(quadro.colunas, oldIndex, newIndex)
      setQuadro((q) => (q ? { ...q, colunas: novasColunas } : q))

      const colunaMovida = quadro.colunas[oldIndex]
      if (!colunaMovida) return
      const colunaId = colunaMovida.id
      const anterior = newIndex > 0 ? novasColunas[newIndex - 1]?.id ?? null : null
      const seguinte = newIndex < novasColunas.length - 1 ? novasColunas[newIndex + 1]?.id ?? null : null

      quadrosApi.moverColuna(colunaId, { colunaAnteriorId: anterior, colunaSeguinteId: seguinte }).catch(() => {
        setQuadro(snapshot)
        setErroAcao('Erro ao mover a lista.')
      })
      return
    }

    // ------------------------------------------------- mover cartão
    if (!activeId.startsWith('cartao-')) return

    const cartaoId = activeId.replace('cartao-', '')

    // localizar origem
    let colunaOrigemIdx = -1
    let cartaoIdx = -1
    for (let i = 0; i < quadro.colunas.length; i++) {
      const idx = quadro.colunas[i]?.cartoes.findIndex((c) => c.id === cartaoId) ?? -1
      if (idx !== -1) {
        colunaOrigemIdx = i
        cartaoIdx = idx
        break
      }
    }
    if (colunaOrigemIdx < 0) return

    const colunaOrigem = quadro.colunas[colunaOrigemIdx]
    const cartao = colunaOrigem?.cartoes[cartaoIdx]
    if (!cartao) return

    // destino
    let colunaDestinoIdx: number
    let indiceAlvo: number

    if (overId.startsWith('cartao-')) {
      const sobreCartaoId = overId.replace('cartao-', '')
      colunaDestinoIdx = quadro.colunas.findIndex((c) => c.cartoes.some((ct) => ct.id === sobreCartaoId))
      if (colunaDestinoIdx < 0) return
      indiceAlvo = quadro.colunas[colunaDestinoIdx]?.cartoes.findIndex((ct) => ct.id === sobreCartaoId) ?? -1
      if (indiceAlvo < 0) return
    } else if (overId.startsWith('coluna-')) {
      const sobreColunaId = overId.replace('coluna-', '')
      colunaDestinoIdx = quadro.colunas.findIndex((c) => c.id === sobreColunaId)
      if (colunaDestinoIdx < 0) return
      indiceAlvo = quadro.colunas[colunaDestinoIdx]?.cartoes.length ?? 0
    } else {
      return
    }

    const snapshot = quadro
    const colunas = quadro.colunas.map((c) => ({ ...c, cartoes: [...c.cartoes] }))
    const origemCopia = colunas[colunaOrigemIdx]
    const destinoCopia = colunas[colunaDestinoIdx]
    if (!origemCopia || !destinoCopia) return

    if (colunaDestinoIdx === colunaOrigemIdx) {
      // mesma coluna: reordenar
      const destino = Math.min(indiceAlvo, origemCopia.cartoes.length - 1)
      if (cartaoIdx === destino) return
      origemCopia.cartoes = arrayMove(origemCopia.cartoes, cartaoIdx, destino)
    } else {
      // coluna diferente: remover da origem e inserir no destino
      origemCopia.cartoes.splice(cartaoIdx, 1)
      destinoCopia.cartoes.splice(indiceAlvo, 0, cartao)
    }

    // vizinhos para a API
    const destinoFinal = destinoCopia.cartoes
    const novoIdx = destinoFinal.findIndex((c) => c.id === cartaoId)
    const anterior = novoIdx > 0 ? destinoFinal[novoIdx - 1]?.id ?? null : null
    const seguinte = novoIdx < destinoFinal.length - 1 ? destinoFinal[novoIdx + 1]?.id ?? null : null

    setQuadro((q) => (q ? { ...q, colunas } : q))

    quadrosApi
      .moverCartao(cartaoId, {
        colunaDestinoId: destinoCopia.id,
        cartaoAnteriorId: anterior,
        cartaoSeguinteId: seguinte,
      })
      .catch(() => {
        setQuadro(snapshot)
        setErroAcao('Erro ao mover o cartão.')
      })
  }

  // ------------------------------------------------- itens arrastados (overlay)

  const colunaArrastada =
    idArrastando?.startsWith('coluna-') && quadro
      ? quadro.colunas.find((c) => `coluna-${c.id}` === idArrastando)
      : undefined

  function encontrarCartaoArrastado(): Cartao | undefined {
    if (!idArrastando?.startsWith('cartao-') || !quadro) return undefined
    const cartaoId = idArrastando.replace('cartao-', '')
    for (const coluna of quadro.colunas) {
      const cartao = coluna.cartoes.find((c) => c.id === cartaoId)
      if (cartao) return cartao
    }
    return undefined
  }

  const cartaoArrastado = encontrarCartaoArrastado()

  // ------------------------------------------------- filtros

  const comFiltro = filtroAtivo(filtro)
  const usuarioId = usuario?.id ?? ''

  const colunasFiltradas = quadro
    ? quadro.colunas.map((coluna) => ({
        ...coluna,
        cartoes: comFiltro ? coluna.cartoes.filter((c) => cartaoPassaFiltro(c, filtro, usuarioId)) : coluna.cartoes,
      }))
    : []

  const totalCartoesFiltrados = colunasFiltradas.reduce((acc, c) => acc + c.cartoes.length, 0)

  // ------------------------------------------------------------- render

  if (carregando) {
    return (
      <div className="kanban kanban-quadro">
        <div className="kanban-esqueleto">
          {[0, 1, 2].map((i) => (
            <div key={i} className="kanban-esqueleto-coluna">
              <div className="kanban-esqueleto-cartao" />
              <div className="kanban-esqueleto-cartao" />
              <div className="kanban-esqueleto-cartao" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (erro || !quadro) {
    return (
      <div className="kanban kanban-quadro">
        <div className="kanban-erro">
          <AlertTriangle size={40} />
          <p>{erro || 'Quadro não encontrado.'}</p>
          <button type="button" className="kanban-btn" onClick={() => void carregar()}>
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="kanban kanban-quadro">
      {quadro.obra_id && (
        <div className="flex shrink-0 items-center px-3 pt-2">
          <Link
            to="/obras/$obraId/quadros"
            params={{ obraId: quadro.obra_id }}
            className="flex items-center gap-1 text-xs no-underline"
            style={{ color: '#9FADBC' }}
          >
            <ArrowLeft size={14} /> Voltar aos quadros da obra
          </Link>
        </div>
      )}
      <CabecalhoQuadro
        quadro={quadro}
        filtro={filtro}
        onAplicarFiltro={setFiltro}
        onAtualizarMembros={(membros) => setQuadro((q) => (q ? { ...q, membros } : q))}
        onRenomear={renomearQuadro}
        onAlternarFavorito={alternarFavorito}
        onExcluir={excluirQuadro}
      />

      {comFiltro && (
        <div className="kanban-filtros-barra">
          <span>
            {totalCartoesFiltrados === 1 ? '1 cartão corresponde' : `${totalCartoesFiltrados} cartões correspondem`}
          </span>
          <button type="button" className="kanban-btn" onClick={() => setFiltro(FILTRO_VAZIO)}>
            Limpar filtros
          </button>
        </div>
      )}

      {erroAcao && (
        <div
          style={{
            margin: '8px 12px 0',
            padding: '8px 12px',
            borderRadius: 8,
            background: 'rgba(248,113,104,0.15)',
            color: '#F87168',
            fontSize: 13,
            flexShrink: 0,
          }}
        >
          {erroAcao}
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={aoIniciarArrasto}
        onDragEnd={aoFinalizarArrasto}
        onDragCancel={aoCancelarArrasto}
      >
        <SortableContext
          items={quadro.colunas.map((c) => `coluna-${c.id}`)}
          strategy={horizontalListSortingStrategy}
        >
          <div className="kanban-area-colunas">
            {(comFiltro ? colunasFiltradas : quadro.colunas).map((coluna) => (
              <ColunaKanban
                key={coluna.id}
                coluna={coluna}
                onRenomear={(titulo) => renomearColuna(coluna.id, titulo)}
                onExcluir={() => excluirColuna(coluna.id)}
                onCriarCartao={(titulo) => criarCartao(coluna.id, titulo)}
                onAbrirCartao={abrirCartao}
                onAlternarConcluido={alternarConcluido}
              />
            ))}
            <ComposerColuna onAdicionar={criarColuna} />
          </div>
        </SortableContext>

        <DragOverlay dropAnimation={null}>
          {colunaArrastada ? (
            <div className="kanban-coluna kanban-drag-overlay" style={{ width: 272 }}>
              <div className="kanban-coluna-titulo">
                <span className="kanban-coluna-titulo-texto">{colunaArrastada.titulo}</span>
              </div>
              <div className="kanban-coluna-cartoes">
                {colunaArrastada.cartoes.slice(0, 5).map((c) => (
                  <div key={c.id} className="kanban-cartao">
                    {c.etiquetas.length > 0 && (
                      <div className="kanban-cartao-etiquetas">
                        {c.etiquetas.map((ce) => (
                          <EtiquetaPill key={ce.etiqueta_id} etiqueta={ce.etiqueta} />
                        ))}
                      </div>
                    )}
                    <div className="kanban-cartao-titulo">{c.titulo}</div>
                  </div>
                ))}
                {colunaArrastada.cartoes.length > 5 && (
                  <div style={{ color: '#9FADBC', fontSize: 12, padding: '4px 12px' }}>
                    +{colunaArrastada.cartoes.length - 5} cartões
                  </div>
                )}
              </div>
            </div>
          ) : cartaoArrastado ? (
            <div className="kanban-cartao kanban-drag-overlay" style={{ width: 248 }}>
              {cartaoArrastado.etiquetas.length > 0 && (
                <div className="kanban-cartao-etiquetas">
                  {cartaoArrastado.etiquetas.map((ce) => (
                    <EtiquetaPill key={ce.etiqueta_id} etiqueta={ce.etiqueta} />
                  ))}
                </div>
              )}
              <div className="kanban-cartao-titulo">{cartaoArrastado.titulo}</div>
              {cartaoArrastado.membros.length > 0 && (
                <div className="kanban-cartao-inferior">
                  <span className="kanban-cartao-membros" style={{ marginLeft: 0 }}>
                    {cartaoArrastado.membros.map((cm) => (
                      <Avatar key={cm.usuario_id} nome={cm.usuario.nome} />
                    ))}
                  </span>
                </div>
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <Outlet />
    </div>
  )
}
