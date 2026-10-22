/** Modal de cartão estilo Trello: duas colunas, popovers, checklists. */

import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  X,
  AlignLeft,
  CalendarDays,
  Tag,
  Users,
  CheckSquare,
  Trash2,
  ArrowRight,
  AlertTriangle,
  Plus,
  Pencil,
  Check,
  ChevronDown,
  MoreHorizontal,
  Paperclip,
} from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import type { QuadroCompleto, Cartao, Etiqueta } from '~/types/quadros'
import { CORES_ETIQUETA } from './EtiquetaPill'
import { PopoverMembros } from './PopoverMembros'
import { PopoverEtiquetas } from './PopoverEtiquetas'
import { EditorEtiqueta } from './EditorEtiqueta'
import { PopoverData } from './PopoverData'
import { ChecklistCartao } from './ChecklistCartao'
import { AnexosCartao } from './AnexosCartao'
import { ComentariosCartao } from './ComentariosCartao'

type Abertura = 'membros' | 'etiquetas' | 'datas' | 'checklist' | 'mover' | 'adicionar' | 'acoes' | null

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function formatarDataCurta(iso: string): string {
  const d = new Date(iso)
  return `${d.getDate()} ${MESES_CURTOS[d.getMonth()]}`
}

function statusVencimento(iso: string, concluido: boolean): 'atrasado' | 'proximo' | 'concluido' | null {
  if (concluido) return 'concluido'
  const agora = Date.now()
  const data = new Date(iso).getTime()
  if (data < agora) return 'atrasado'
  if (data - agora < 24 * 60 * 60 * 1000) return 'proximo'
  return null
}

function rotuloStatus(status: 'atrasado' | 'proximo' | 'concluido'): string {
  if (status === 'atrasado') return 'Atrasado'
  if (status === 'proximo') return 'Vence em breve'
  return 'Concluído'
}

export function ModalCartao({ quadroId, cartaoId }: { quadroId: string; cartaoId: string }) {
  const navigate = useNavigate()
  const [quadro, setQuadro] = useState<QuadroCompleto | null>(null)
  const [cartao, setCartao] = useState<Cartao | null>(null)
  const [colunaNome, setColunaNome] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [popover, setPopover] = useState<Abertura>(null)
  const [etiquetaEditando, setEtiquetaEditando] = useState<Etiqueta | null>(null)
  const [gatilhoDescricao, setGatilhoDescricao] = useState(0)
  const [gatilhoAnexo, setGatilhoAnexo] = useState(0)
  const [tituloEdicao, setTituloEdicao] = useState('')
  const [editandoTitulo, setEditandoTitulo] = useState(false)
  const tituloRef = useRef<HTMLInputElement>(null)

  const fechar = useCallback(() => {
    navigate({ to: `/quadros/${quadroId}` })
  }, [navigate, quadroId])

  const carregar = useCallback(async () => {
    try {
      setCarregando(true)
      const { quadro } = await quadrosApi.buscar(quadroId)
      setQuadro(quadro)
      let encontrado: Cartao | null = null
      let nomeColuna = ''
      for (const coluna of quadro.colunas) {
        const c = coluna.cartoes.find((ct) => ct.id === cartaoId)
        if (c) {
          encontrado = c
          nomeColuna = coluna.titulo
          break
        }
      }
      if (!encontrado) {
        setErro('Cartão não encontrado.')
      } else {
        setCartao(encontrado)
        setColunaNome(nomeColuna)
        setTituloEdicao(encontrado.titulo)
      }
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar o cartão.')
    } finally {
      setCarregando(false)
    }
  }, [quadroId, cartaoId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // fecha primeiro o que está aberto (popover/editor); o modal por último
      if (etiquetaEditando) {
        setEtiquetaEditando(null)
        return
      }
      if (popover) {
        setPopover(null)
        return
      }
      fechar()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fechar, popover, etiquetaEditando])

  useEffect(() => {
    if (editandoTitulo) tituloRef.current?.select()
  }, [editandoTitulo])

  // ------------------------------------------------------- mutações do cartão

  const atualizarCartaoLocal = (parcial: Partial<Cartao>) => {
    setCartao((c) => (c ? { ...c, ...parcial } : c))
  }

  const salvarTitulo = async () => {
    const titulo = tituloEdicao.trim()
    setEditandoTitulo(false)
    if (!titulo || !cartao || titulo === cartao.titulo) {
      setTituloEdicao(cartao?.titulo ?? '')
      return
    }
    atualizarCartaoLocal({ titulo })
    try {
      await quadrosApi.atualizarCartao(cartaoId, { titulo })
    } catch {
      void carregar()
    }
  }

  const salvarDescricao = async (descricao: string | null) => {
    atualizarCartaoLocal({ descricao })
    try {
      await quadrosApi.atualizarCartao(cartaoId, { descricao })
    } catch {
      void carregar()
    }
  }

  const salvarData = async (dataEntrega: string | null) => {
    atualizarCartaoLocal({ data_entrega: dataEntrega })
    try {
      await quadrosApi.atualizarCartao(cartaoId, { data_entrega: dataEntrega })
    } catch {
      void carregar()
    }
  }

  const alternarEtiqueta = async (etiquetaId: string) => {
    if (!cartao) return
    const jaTem = cartao.etiquetas.some((ce) => ce.etiqueta_id === etiquetaId)
    const etiqueta = quadro?.etiquetas.find((e) => e.id === etiquetaId)
    if (!etiqueta) return

    if (jaTem) {
      atualizarCartaoLocal({ etiquetas: cartao.etiquetas.filter((ce) => ce.etiqueta_id !== etiquetaId) })
      try {
        await quadrosApi.desassociarEtiqueta(cartaoId, etiquetaId)
      } catch {
        void carregar()
      }
    } else {
      atualizarCartaoLocal({
        etiquetas: [...cartao.etiquetas, { cartao_id: cartaoId, etiqueta_id: etiquetaId, etiqueta }],
      })
      try {
        await quadrosApi.associarEtiqueta(cartaoId, etiquetaId)
      } catch {
        void carregar()
      }
    }
  }

  const alternarMembro = async (usuarioId: string) => {
    if (!cartao || !quadro) return
    const jaTem = cartao.membros.some((cm) => cm.usuario_id === usuarioId)
    const membro = quadro.membros.find((m) => m.usuario_id === usuarioId)
    if (!membro) return

    if (jaTem) {
      atualizarCartaoLocal({ membros: cartao.membros.filter((cm) => cm.usuario_id !== usuarioId) })
      try {
        await quadrosApi.desassociarMembroCartao(cartaoId, usuarioId)
      } catch {
        void carregar()
      }
    } else {
      atualizarCartaoLocal({
        membros: [
          ...cartao.membros,
          { cartao_id: cartaoId, usuario_id: usuarioId, usuario: membro.usuario },
        ],
      })
      try {
        await quadrosApi.associarMembroCartao(cartaoId, usuarioId)
      } catch {
        void carregar()
      }
    }
  }

  const excluirCartao = async () => {
    if (!window.confirm('Tem certeza que deseja excluir este cartão?')) return
    try {
      await quadrosApi.excluirCartao(cartaoId)
      fechar()
    } catch {
      void carregar()
    }
  }

  // ------------------------------------------------------- render

  if (carregando) {
    return (
      <div className="kanban-modal-overlay" onClick={fechar}>
        <div className="kanban-modal" onClick={(e) => e.stopPropagation()} style={{ padding: 40, minHeight: 200 }}>
          <div style={{ color: '#9FADBC' }}>Carregando…</div>
        </div>
      </div>
    )
  }

  if (erro || !cartao || !quadro) {
    return (
      <div className="kanban-modal-overlay" onClick={fechar}>
        <div className="kanban-modal" onClick={(e) => e.stopPropagation()} style={{ padding: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#B6C2CF' }}>
            <AlertTriangle size={32} />
            <p>{erro || 'Cartão não encontrado.'}</p>
            <button type="button" className="kanban-btn" onClick={fechar}>
              Fechar
            </button>
          </div>
        </div>
      </div>
    )
  }

  const statusData = cartao.data_entrega ? statusVencimento(cartao.data_entrega, cartao.concluido) : null

  const abrirMenuAdicionar = (destino: Abertura) => {
    setPopover(popover === destino ? null : destino)
  }

  return (
    <div className="kanban-modal-overlay" onClick={fechar}>
      <div className="kanban-modal" onClick={(e) => e.stopPropagation()}>
        {/* ------------------------------------------------- barra superior */}
        <div className="kanban-modal-topo">
          <div className="kanban-chip-anchor">
            <button
              type="button"
              className="kanban-modal-lista-btn"
              onClick={(e) => {
                e.stopPropagation()
                setPopover(popover === 'mover' ? null : 'mover')
              }}
            >
              {colunaNome}
              <ChevronDown size={14} />
            </button>
            {popover === 'mover' && (
              <PopoverMover
                quadro={quadro}
                colunaAtualNome={colunaNome}
                cartaoId={cartaoId}
                onMover={(novaColunaNome) => {
                  setColunaNome(novaColunaNome)
                  setPopover(null)
                  void carregar()
                }}
                onFechar={() => setPopover(null)}
              />
            )}
          </div>

          <div className="kanban-modal-topo-acoes">
            <button
              type="button"
              className="kanban-btn-icon"
              title="Anexos"
              onClick={(e) => {
                e.stopPropagation()
                setGatilhoAnexo((g) => g + 1)
              }}
            >
              <Paperclip size={16} />
            </button>
            <button
              type="button"
              className="kanban-btn-icon"
              title="Mais ações"
              onClick={(e) => {
                e.stopPropagation()
                setPopover(popover === 'acoes' ? null : 'acoes')
              }}
            >
              <MoreHorizontal size={18} />
            </button>
            <button
              type="button"
              className="kanban-btn-icon"
              title="Fechar"
              onClick={(e) => {
                e.stopPropagation()
                fechar()
              }}
            >
              <X size={18} />
            </button>

            {popover === 'acoes' && (
              <div className="kanban-popover kanban-popover-topo" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="kanban-filtros-opcao"
                  onClick={() => {
                    setPopover('mover')
                  }}
                >
                  <ArrowRight size={16} />
                  Mover para outra lista
                </button>
                <button
                  type="button"
                  className="kanban-filtros-opcao"
                  style={{ color: '#F87168' }}
                  onClick={() => {
                    setPopover(null)
                    void excluirCartao()
                  }}
                >
                  <Trash2 size={16} />
                  Excluir cartão
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="kanban-modal-corpo">
          {/* -------------------------------------------- coluna principal */}
          <div className="kanban-modal-principal">
            {/* título com círculo de conclusão */}
            <div className="kanban-modal-titulo-linha">
              <button
                type="button"
                className={`kanban-modal-check${cartao.concluido ? ' concluido' : ''}`}
                title={cartao.concluido ? 'Marcar como pendente' : 'Marcar como concluído'}
                onClick={() => {
                  const novo = !cartao.concluido
                  atualizarCartaoLocal({ concluido: novo })
                  void quadrosApi
                    .atualizarCartao(cartaoId, { concluido: novo })
                    .catch(() => void carregar())
                }}
              >
                {cartao.concluido && <Check size={14} strokeWidth={3} />}
              </button>
              {editandoTitulo ? (
                <input
                  ref={tituloRef}
                  className="kanban-modal-titulo-input"
                  value={tituloEdicao}
                  onChange={(e) => setTituloEdicao(e.target.value)}
                  onBlur={() => void salvarTitulo()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void salvarTitulo()
                    }
                    if (e.key === 'Escape') {
                      setTituloEdicao(cartao.titulo)
                      setEditandoTitulo(false)
                    }
                  }}
                />
              ) : (
                <h2 className="kanban-modal-titulo" onClick={() => setEditandoTitulo(true)}>
                  {cartao.titulo}
                </h2>
              )}
            </div>

            {/* data de entrega (se houver) */}
            {cartao.data_entrega && (
              <div className="kanban-modal-data">
                <CalendarDays size={14} />
                <span>{formatarDataCurta(cartao.data_entrega)}</span>
                {statusData && <span className={`kanban-badge-data ${statusData}`}>{rotuloStatus(statusData)}</span>}
              </div>
            )}

            {/* chips de ação */}
            <div className="kanban-modal-chips">
              <div className="kanban-chip-anchor">
                <button
                  type="button"
                  className="kanban-chip"
                  onClick={(e) => {
                    e.stopPropagation()
                    abrirMenuAdicionar('adicionar')
                  }}
                >
                  <Plus size={14} />
                  Adicionar
                  <ChevronDown size={12} />
                </button>
                {popover === 'adicionar' && (
                  <div className="kanban-popover kanban-popover-menu">
                    <button
                      type="button"
                      className="kanban-filtros-opcao"
                      onClick={() => setPopover('membros')}
                    >
                      <Users size={16} />
                      Membros
                    </button>
                    <button
                      type="button"
                      className="kanban-filtros-opcao"
                      onClick={() => setPopover('etiquetas')}
                    >
                      <Tag size={16} />
                      Etiquetas
                    </button>
                    <button
                      type="button"
                      className="kanban-filtros-opcao"
                      onClick={() => setPopover('checklist')}
                    >
                      <CheckSquare size={16} />
                      Checklist
                    </button>
                    <button
                      type="button"
                      className="kanban-filtros-opcao"
                      onClick={() => setPopover('datas')}
                    >
                      <CalendarDays size={16} />
                      Datas
                    </button>
                    <button
                      type="button"
                      className="kanban-filtros-opcao"
                      onClick={() => {
                        setPopover(null)
                        setGatilhoAnexo((g) => g + 1)
                      }}
                    >
                      <Paperclip size={16} />
                      Anexo
                    </button>
                  </div>
                )}
              </div>

              <div className="kanban-chip-anchor">
                <button
                  type="button"
                  className="kanban-chip"
                  onClick={(e) => {
                    e.stopPropagation()
                    setPopover(popover === 'datas' ? null : 'datas')
                  }}
                >
                  <CalendarDays size={14} />
                  Datas
                </button>
                {popover === 'datas' && (
                  <PopoverData
                    dataEntrega={cartao.data_entrega}
                    onSalvar={salvarData}
                    onFechar={() => setPopover(null)}
                  />
                )}
              </div>

              <div className="kanban-chip-anchor">
                <button
                  type="button"
                  className="kanban-chip"
                  onClick={(e) => {
                    e.stopPropagation()
                    setPopover(popover === 'checklist' ? null : 'checklist')
                  }}
                >
                  <CheckSquare size={14} />
                  Checklist
                </button>
                {popover === 'checklist' && (
                  <PopoverChecklistCriar
                    cartaoId={cartaoId}
                    onCriado={(checklist) => {
                      atualizarCartaoLocal({ checklists: [...cartao.checklists, checklist] })
                      setPopover(null)
                    }}
                    onFechar={() => setPopover(null)}
                  />
                )}
              </div>

              <div className="kanban-chip-anchor">
                <button
                  type="button"
                  className="kanban-chip"
                  onClick={(e) => {
                    e.stopPropagation()
                    setPopover(popover === 'membros' ? null : 'membros')
                  }}
                >
                  <Users size={14} />
                  Membros
                </button>
                {popover === 'membros' && (
                  <PopoverMembros
                    membrosQuadro={quadro.membros}
                    membrosCartao={cartao.membros.map((cm) => cm.usuario_id)}
                    onAlternar={alternarMembro}
                    onFechar={() => setPopover(null)}
                  />
                )}
              </div>

              <div className="kanban-chip-anchor">
                <button
                  type="button"
                  className="kanban-chip"
                  onClick={(e) => {
                    e.stopPropagation()
                    setGatilhoAnexo((g) => g + 1)
                  }}
                >
                  <Paperclip size={14} />
                  Anexo
                </button>
              </div>
            </div>

            {/* etiquetas */}
            <div className="kanban-modal-campo">
              <span className="kanban-modal-campo-rotulo">Etiquetas</span>
              <div className="kanban-modal-etiquetas">
                {cartao.etiquetas.map((ce) => (
                  <button
                    key={ce.etiqueta_id}
                    type="button"
                    className="kanban-etiqueta kanban-etiqueta-botao"
                    style={{ background: CORES_ETIQUETA[ce.etiqueta.cor] }}
                    onClick={() => setEtiquetaEditando(ce.etiqueta)}
                    title="Editar etiqueta"
                  >
                    {ce.etiqueta.nome ?? ''}
                    <Pencil size={12} className="kanban-etiqueta-lapis" />
                  </button>
                ))}
                <div className="kanban-chip-anchor">
                  <button
                    type="button"
                    className="kanban-etiqueta-mais"
                    title="Adicionar etiqueta"
                    onClick={(e) => {
                      e.stopPropagation()
                      setPopover(popover === 'etiquetas' ? null : 'etiquetas')
                    }}
                  >
                    <Plus size={16} />
                  </button>
                  {popover === 'etiquetas' && (
                    <PopoverEtiquetas
                      etiquetas={quadro.etiquetas}
                      etiquetasCartao={cartao.etiquetas.map((ce) => ce.etiqueta_id)}
                      onAlternar={alternarEtiqueta}
                      onCriar={async (dados) => {
                        const { etiqueta } = await quadrosApi.criarEtiqueta(quadroId, dados)
                        setQuadro((q) => (q ? { ...q, etiquetas: [...q.etiquetas, etiqueta] } : q))
                        await alternarEtiqueta(etiqueta.id)
                      }}
                      onAtualizar={(etiqueta) => {
                        setQuadro((q) =>
                          q
                            ? { ...q, etiquetas: q.etiquetas.map((e) => (e.id === etiqueta.id ? etiqueta : e)) }
                            : q,
                        )
                        setCartao((c) =>
                          c
                            ? {
                                ...c,
                                etiquetas: c.etiquetas.map((ce) =>
                                  ce.etiqueta_id === etiqueta.id ? { ...ce, etiqueta } : ce,
                                ),
                              }
                            : c,
                        )
                      }}
                      onRemover={async (etiqueta) => {
                        await quadrosApi.excluirEtiqueta(etiqueta.id)
                        setQuadro((q) =>
                          q ? { ...q, etiquetas: q.etiquetas.filter((e) => e.id !== etiqueta.id) } : q,
                        )
                        setCartao((c) =>
                          c
                            ? {
                                ...c,
                                etiquetas: c.etiquetas.filter((ce) => ce.etiqueta_id !== etiqueta.id),
                              }
                            : c,
                        )
                      }}
                      onFechar={() => setPopover(null)}
                    />
                  )}
                </div>

                {etiquetaEditando && (
                  <div className="kanban-modal-etiqueta-editor">
                    <EditorEtiqueta
                      etiqueta={etiquetaEditando}
                      onSalvar={async (dados) => {
                        const { etiqueta } = await quadrosApi.atualizarEtiqueta(etiquetaEditando.id, dados)
                        setQuadro((q) =>
                          q
                            ? { ...q, etiquetas: q.etiquetas.map((e) => (e.id === etiqueta.id ? etiqueta : e)) }
                            : q,
                        )
                        setCartao((c) =>
                          c
                            ? {
                                ...c,
                                etiquetas: c.etiquetas.map((ce) =>
                                  ce.etiqueta_id === etiqueta.id ? { ...ce, etiqueta } : ce,
                                ),
                              }
                            : c,
                        )
                        setEtiquetaEditando(null)
                      }}
                      onRemover={async () => {
                        await quadrosApi.excluirEtiqueta(etiquetaEditando.id)
                        setQuadro((q) =>
                          q ? { ...q, etiquetas: q.etiquetas.filter((e) => e.id !== etiquetaEditando.id) } : q,
                        )
                        setCartao((c) =>
                          c
                            ? {
                                ...c,
                                etiquetas: c.etiquetas.filter((ce) => ce.etiqueta_id !== etiquetaEditando.id),
                              }
                            : c,
                        )
                        setEtiquetaEditando(null)
                      }}
                      onFechar={() => setEtiquetaEditando(null)}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* descrição */}
            <div className="kanban-modal-secao">
              <div className="kanban-modal-secao-titulo">
                <AlignLeft size={18} />
                Descrição
                <button
                  type="button"
                  className="kanban-modal-secao-acao"
                  onClick={() => setGatilhoDescricao((g) => g + 1)}
                >
                  Editar
                </button>
              </div>
              <DescricaoCartao
                descricao={cartao.descricao}
                onSalvar={salvarDescricao}
                gatilho={gatilhoDescricao}
              />
            </div>

            {/* anexos */}
            <AnexosCartao
              cartao={cartao}
              onAtualizar={atualizarCartaoLocal}
              onRecarregar={carregar}
              gatilho={gatilhoAnexo}
            />

            {/* checklists */}
            <ChecklistCartao cartao={cartao} onAtualizar={atualizarCartaoLocal} onRecarregar={carregar} />
          </div>

          {/* ------------------------------------------ lateral atividade */}
          <ComentariosCartao cartao={cartao} onAtualizar={atualizarCartaoLocal} onRecarregar={carregar} />
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- descrição

function DescricaoCartao({
  descricao,
  onSalvar,
  gatilho = 0,
}: {
  descricao: string | null
  onSalvar: (d: string | null) => Promise<void>
  gatilho?: number
}) {
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(descricao ?? '')
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (editando) ref.current?.focus()
  }, [editando])

  // abre o editor quando o pai dispara (botão "Editar" do cabeçalho)
  useEffect(() => {
    if (gatilho > 0) {
      setTexto(descricao ?? '')
      setEditando(true)
    }
  }, [gatilho, descricao])

  // auto-grow do textarea
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, 108)}px`
  }, [texto, editando])

  const salvar = async () => {
    await onSalvar(texto.trim() || null)
    setEditando(false)
  }

  if (editando) {
    return (
      <div className="kanban-editor">
        <div className="kanban-editor-topo">
          <span className="kanban-editor-rotulo">Descrição</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="kanban-btn kanban-btn-primario" onClick={() => void salvar()}>
              Salvar
            </button>
            <button
              type="button"
              className="kanban-btn"
              onClick={() => {
                setTexto(descricao ?? '')
                setEditando(false)
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
        <textarea
          ref={ref}
          className="kanban-editor-area"
          value={texto}
          placeholder="Adicione uma descrição mais detalhada…"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setTexto(descricao ?? '')
              setEditando(false)
            }
          }}
        />
      </div>
    )
  }

  if (descricao) {
    return (
      <div className="kanban-descricao" onClick={() => { setTexto(descricao); setEditando(true) }}>
        <p className="kanban-descricao-texto">{descricao}</p>
        <span className="kanban-descricao-editar">Editar</span>
      </div>
    )
  }

  return (
    <button
      type="button"
      className="kanban-descricao kanban-descricao-vazia"
      onClick={() => { setTexto(''); setEditando(true) }}
    >
      <Plus size={16} />
      Adicione uma descrição mais detalhada…
    </button>
  )
}

// ---------------------------------------------------------------- criar checklist

function PopoverChecklistCriar({
  cartaoId,
  onCriado,
  onFechar,
}: {
  cartaoId: string
  onCriado: (checklist: Cartao['checklists'][number]) => void
  onFechar: () => void
}) {
  const [titulo, setTitulo] = useState('Checklist')

  const criar = async () => {
    const t = titulo.trim() || 'Checklist'
    const { checklist } = await quadrosApi.criarChecklist(cartaoId, t)
    onCriado(checklist)
  }

  return (
    <div className="kanban-popover kanban-popover-lateral">
      <div className="kanban-popover-titulo">
        Adicionar checklist
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>
      <input
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void criar()
        }}
        style={{
          width: '100%',
          padding: '6px 8px',
          borderRadius: 4,
          border: 'none',
          background: '#22272B',
          boxShadow: 'inset 0 0 0 2px #579DFF',
          color: '#B6C2CF',
          fontSize: 14,
          outline: 'none',
          marginBottom: 8,
        }}
      />
      <button type="button" className="kanban-btn kanban-btn-primario" onClick={() => void criar()}>
        Adicionar
      </button>
    </div>
  )
}

// ---------------------------------------------------------------- mover

function PopoverMover({
  quadro,
  colunaAtualNome,
  cartaoId,
  onMover,
  onFechar,
}: {
  quadro: QuadroCompleto
  colunaAtualNome: string
  cartaoId: string
  onMover: (novaColunaNome: string) => void
  onFechar: () => void
}) {
  const colunaAtual = quadro.colunas.find((c) => c.titulo === colunaAtualNome)

  const moverPara = async (colunaDestinoId: string, nomeDestino: string) => {
    const destino = quadro.colunas.find((c) => c.id === colunaDestinoId)
    const ultimo = destino?.cartoes[destino.cartoes.length - 1]
    await quadrosApi.moverCartao(cartaoId, {
      colunaDestinoId,
      cartaoAnteriorId: ultimo?.id ?? null,
      cartaoSeguinteId: null,
    })
    onMover(nomeDestino)
  }

  return (
    <div className="kanban-popover kanban-popover-lateral">
      <div className="kanban-popover-titulo">
        Mover cartão
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#9FADBC', marginBottom: 4 }}>Lista de destino</div>
      {quadro.colunas.map((coluna) => (
        <button
          key={coluna.id}
          type="button"
          className={`kanban-filtros-opcao${coluna.id === colunaAtual?.id ? ' ativo' : ''}`}
          onClick={() => void moverPara(coluna.id, coluna.titulo)}
        >
          {coluna.titulo}
        </button>
      ))}
    </div>
  )
}
