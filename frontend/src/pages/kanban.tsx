/** Quadros estilo Trello com drag and drop. */

import { useEffect, useState, useCallback } from 'react'
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from '@dnd-kit/core'
import { api } from '../services/api'
import { Plus, X, GripVertical } from 'lucide-react'

interface Etiqueta { id: string; nome: string; cor: string }
interface CheckItem { id: string; texto: string; concluido: boolean; ordem: number }
interface Resp { usuario: { id: string; nome: string } }
interface Cartao {
  id: string
  coluna_id: string
  titulo: string
  descricao: string | null
  ordem: number
  prazo: string | null
  prioridade: string | null
  etiquetas: { etiqueta: Etiqueta }[]
  responsaveis: Resp[]
  checklist: CheckItem[]
}
interface Coluna { id: string; nome: string; ordem: number; cor: string | null; cartoes: Cartao[] }
interface Quadro { id: string; nome: string; descricao: string | null; cor: string | null; colunas: Coluna[]; etiquetas: Etiqueta[] }

const CORES_ETIQUETA = ['#61bd4f', '#f2d600', '#ff9f1a', '#eb5a46', '#c377e0', '#0079bf']

function CartaoView({ cartao, colunaId, onOpen }: { cartao: Cartao; colunaId: string; onOpen: (c: Cartao) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: cartao.id })
  const style = transform ? { transform: `translate3d(${transform.x}px,${transform.y}px,0)` } : undefined
  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onOpen(cartao)}
      className={`mb-2 cursor-pointer rounded-[8px] bg-[#22272b] p-2.5 text-sm shadow-sm ${isDragging ? 'opacity-60' : ''}`}
    >
      <div className="flex items-start gap-2">
        <button {...listeners} {...attributes} className="mt-0.5 cursor-grab text-[var(--cor-texto-fraco)]"><GripVertical className="h-3.5 w-3.5" /></button>
        <div className="min-w-0 flex-1">
          <div className="font-medium text-white">{cartao.titulo}</div>
          {cartao.etiquetas.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {cartao.etiquetas.map((e) => (
                <span key={e.etiqueta.id} className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-white" style={{ backgroundColor: e.etiqueta.cor }}>{e.etiqueta.nome}</span>
              ))}
            </div>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--cor-texto-fraco)]">
            {cartao.descricao && <span>≡ desc</span>}
            {cartao.checklist.length > 0 && (
              <span>☑ {cartao.checklist.filter((c) => c.concluido).length}/{cartao.checklist.length}</span>
            )}
            {cartao.prazo && <span>📅 {new Date(cartao.prazo).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</span>}
            {cartao.responsaveis.length > 0 && (
              <span className="flex -space-x-1">
                {cartao.responsaveis.map((r) => (
                  <span key={r.usuario.id} className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--cor-primaria)] text-[10px] font-bold text-white ring-1 ring-[#2c2c2c]" title={r.usuario.nome}>
                    {r.usuario.nome.charAt(0)}
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function KanbanPage() {
  const [quadros, setQuadros] = useState<Quadro[]>([])
  const [quadroId, setQuadroId] = useState<string | null>(null)
  const [quadro, setQuadro] = useState<Quadro | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [novoQuadro, setNovoQuadro] = useState('')
  const [novaColuna, setNovaColuna] = useState('')
  const [novoCartao, setNovoCartao] = useState<Record<string, string>>({})
  const [mostrarNovaColuna, setMostrarNovaColuna] = useState(false)
  const [cartaoSelecionado, setCartaoSelecionado] = useState<Cartao | null>(null)
  const [comentarios, setComentarios] = useState<Array<{ id: string; texto: string; criado_em: string; usuario: { id: string; nome: string } }>>([])
  const [filtroBusca, setFiltroBusca] = useState('')
  const [mostrarArquivados, setMostrarArquivados] = useState(false)
  const [arquivados, setArquivados] = useState<Cartao[]>([])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const carregarQuadros = useCallback(async () => {
    setCarregando(true)
    try {
      const r = await api.get<{ quadros: Quadro[] }>('/quadros')
      setQuadros(r.quadros)
      if (!quadroId && r.quadros.length > 0 && r.quadros[0]) setQuadroId(r.quadros[0].id)
      setErro('')
    } catch (e) { setErro((e as { mensagem?: string }).mensagem ?? 'Erro ao carregar quadros.') }
    finally { setCarregando(false) }
  }, [quadroId])

  const carregarQuadro = useCallback(async () => {
    if (!quadroId) { setQuadro(null); return }
    try { setQuadro(await api.get<Quadro>(`/quadros/${quadroId}`)) } catch (e) { setErro((e as { mensagem?: string }).mensagem ?? 'Erro ao carregar quadro.') }
  }, [quadroId])

  useEffect(() => { carregarQuadros() }, [carregarQuadros])
  useEffect(() => { carregarQuadro() }, [carregarQuadro])

  useEffect(() => {
    if (!cartaoSelecionado) { setComentarios([]); return }
    api.get<{ comentarios: Array<{ id: string; texto: string; criado_em: string; usuario: { id: string; nome: string } }> }>(`/quadros/cartoes/${cartaoSelecionado.id}/comentarios`).then((r) => setComentarios(r.comentarios)).catch(() => setComentarios([]))
  }, [cartaoSelecionado])

  async function criarQuadro(e: React.FormEvent) {
    e.preventDefault()
    if (!novoQuadro.trim()) return
    try {
      const r = await api.post<{ quadro: Quadro }>('/quadros', { nome: novoQuadro.trim() })
      setQuadros((q) => [r.quadro, ...q])
      setQuadroId(r.quadro.id)
      setNovoQuadro('')
    } catch (e) { alert((e as { mensagem?: string }).mensagem ?? 'Erro ao criar quadro.') }
  }

  async function criarColuna(e: React.FormEvent) {
    e.preventDefault()
    if (!quadroId || !novaColuna.trim()) return
    try {
      await api.post(`/quadros/${quadroId}/colunas`, { nome: novaColuna.trim() })
      setNovaColuna('')
      setMostrarNovaColuna(false)
      carregarQuadro()
    } catch (e) { alert((e as { mensagem?: string }).mensagem ?? 'Erro ao criar coluna.') }
  }

  async function atualizarCartao (id: string, dados: Record<string, unknown>) {
    try {
      const r = await api.put<{ cartao: Cartao }>(`/quadros/cartoes/${id}`, dados)
      setCartaoSelecionado(r.cartao)
      carregarQuadro()
    } catch (e) { alert((e as { mensagem?: string }).mensagem ?? 'Erro ao atualizar cartão.') }
  }

  async function criarEtiquetaQuadro () {
    const nome = prompt('Nome da etiqueta:')
    if (!nome || !quadroId) return
    try {
      await api.post(`/quadros/${quadroId}/etiquetas`, { nome, cor: CORES_ETIQUETA[Math.floor(Math.random()*CORES_ETIQUETA.length)] })
      carregarQuadro()
    } catch (e) { alert((e as { mensagem?: string }).mensagem ?? 'Erro.') }
  }

  async function toggleEtiqueta (cartao: Cartao, etiquetaId: string) {
    const tem = cartao.etiquetas.some((e) => e.etiqueta.id === etiquetaId)
    try {
      if (tem) await api.delete(`/quadros/cartoes/${cartao.id}/etiquetas/${etiquetaId}`)
      else await api.post(`/quadros/cartoes/${cartao.id}/etiquetas/${etiquetaId}`, { etiqueta_id: etiquetaId })
      await carregarQuadro()
      const atualizado = (await api.get<Quadro>(`/quadros/${quadroId}`)).colunas.flatMap((c) => c.cartoes).find((c) => c.id === cartao.id)
      if (atualizado) setCartaoSelecionado(atualizado)
    } catch (e) { alert((e as { mensagem?: string }).mensagem ?? 'Erro.') }
  }

  async function adicionarChecklist (cartao: Cartao, texto: string) {
    if (!texto.trim()) return
    try {
      await api.post(`/quadros/cartoes/${cartao.id}/checklist`, { texto })
      const atualizado = (await api.get<Quadro>(`/quadros/${quadroId}`)).colunas.flatMap((c) => c.cartoes).find((c) => c.id === cartao.id)
      if (atualizado) setCartaoSelecionado(atualizado)
      carregarQuadro()
    } catch (e) { alert((e as { mensagem?: string }).mensagem ?? 'Erro.') }
  }

  async function toggleChecklist (item: CheckItem) {
    try {
      await api.put(`/quadros/checklist/${item.id}`, { concluido: !item.concluido })
      if (cartaoSelecionado) {
        const atualizado = (await api.get<Quadro>(`/quadros/${quadroId}`)).colunas.flatMap((c) => c.cartoes).find((c) => c.id === cartaoSelecionado.id)
        if (atualizado) setCartaoSelecionado(atualizado)
      }
      carregarQuadro()
    } catch (e) { alert((e as { mensagem?: string }).mensagem ?? 'Erro.') }
  }

  async function criarCartao(colunaId: string) {
    const titulo = novoCartao[colunaId]?.trim()
    if (!titulo) return
    try {
      await api.post(`/quadros/colunas/${colunaId}/cartoes`, { titulo })
      setNovoCartao((n) => ({ ...n, [colunaId]: '' }))
      carregarQuadro()
    } catch (e) { alert((e as { mensagem?: string }).mensagem ?? 'Erro ao criar cartão.') }
  }

  function colunaDeCartao(cardId: string): string | null {
    if (!quadro) return null
    for (const c of quadro.colunas) if (c.cartoes.some((x) => x.id === cardId)) return c.id
    return null
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || !quadro) return
    const activeId = String(active.id)
    if (!activeId.startsWith('')) return

    const sourceColId = colunaDeCartao(activeId)
    if (!sourceColId) return

    let targetColId: string | null = null
    if (quadro.colunas.some((c) => c.id === over.id)) targetColId = String(over.id)
    else {
      const overCol = colunaDeCartao(String(over.id))
      targetColId = overCol
    }
    if (!targetColId) return

    const targetCol = quadro.colunas.find((c) => c.id === targetColId)!
    const sourceCol = quadro.colunas.find((c) => c.id === sourceColId)!
    const activeCard = sourceCol.cartoes.find((c) => c.id === activeId)!
    if (sourceColId === targetColId && sourceCol.cartoes.length === 1) return

    // remove from source
    sourceCol.cartoes = sourceCol.cartoes.filter((c) => c.id !== activeId)
    // determine index
    let index = targetCol.cartoes.length
    if (over.id !== targetColId) {
      const overIndex = targetCol.cartoes.findIndex((c) => c.id === over.id)
      if (overIndex >= 0) index = overIndex
    }
    targetCol.cartoes.splice(index, 0, { ...activeCard, coluna_id: targetColId, ordem: index })

    setQuadro({ ...quadro, colunas: [...quadro.colunas] })

    try {
      await api.put(`/quadros/cartoes/${activeId}`, { coluna_id: targetColId, ordem: index })
    } catch (e) {
      // rollback by reload
      carregarQuadro()
    }
  }

  if (carregando) return <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Kanban</h1>
          <p className="text-sm text-[var(--cor-texto-suave)]">Quadros de tarefas estilo Trello</p>
        </div>
        <form onSubmit={criarQuadro} className="flex gap-2">
          <input value={novoQuadro} onChange={(e) => setNovoQuadro(e.target.value)} placeholder="Novo quadro…" className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
          <button type="submit" className="rounded-[8px] bg-[var(--cor-primaria)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]"><Plus className="h-4 w-4" /></button>
        </form>
      </div>

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {quadros.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {quadros.map((q) => (
            <button key={q.id} onClick={() => setQuadroId(q.id)} className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium ${quadroId === q.id ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]' : 'border-[var(--cor-borda)] bg-[var(--cor-superficie)] text-[var(--cor-texto-suave)]'}`}>{q.nome}</button>
          ))}
        </div>
      )}

      {quadro ? (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[#005a87] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-white">{quadro.nome}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <input value={filtroBusca} onChange={(e) => setFiltroBusca(e.target.value)} placeholder="Filtrar cartões…" className="rounded-[8px] bg-white/10 px-3 py-1.5 text-xs text-white placeholder:text-white/40 outline-none focus:bg-white/15" />
              <button onClick={async () => { if (!quadroId) return; if (!mostrarArquivados) { const r = await api.get<{ cartoes: Cartao[] }>(`/quadros/${quadroId}/arquivados`); setArquivados(r.cartoes); setMostrarArquivados(true) } else { setMostrarArquivados(false) } }} className="rounded-[8px] bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20">
                {mostrarArquivados ? 'Ocultar arquivados' : 'Arquivados'}
              </button>
              <button onClick={() => setMostrarNovaColuna(!mostrarNovaColuna)} className="rounded-[8px] bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20">+ Coluna</button>
            </div>
          </div>
          {mostrarNovaColuna && (
            <form onSubmit={criarColuna} className="mb-3 flex gap-2">
              <input value={novaColuna} onChange={(e) => setNovaColuna(e.target.value)} placeholder="Nome da coluna" className="rounded-[8px] border border-white/20 bg-white/10 px-3 py-1.5 text-sm text-white outline-none placeholder:text-white/40 focus:border-white/40" />
              <button type="submit" className="rounded-[8px] bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white">Criar</button>
            </form>
          )}
          {mostrarArquivados && (
            <div className="mb-3 rounded-[10px] bg-white/5 p-3">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/70">Arquivados</div>
              <div className="space-y-2">
                {arquivados.length === 0 && <p className="text-xs text-white/50">Nenhum cartão arquivado.</p>}
                {arquivados.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded bg-[#22272b] px-3 py-2 text-sm text-white">
                    <span>{c.titulo}</span>
                    <button onClick={async () => { try { await api.put(`/quadros/cartoes/${c.id}/arquivar`, { arquivado: false }); setMostrarArquivados(false); carregarQuadro() } catch (e) { alert((e as { mensagem?: string }).mensagem) } }} className="text-xs text-[var(--cor-primaria)] hover:underline">Restaurar</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DndContext sensors={sensors} onDragEnd={onDragEnd}>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {quadro.colunas.map((coluna) => (
                <ColunaView
                  key={coluna.id}
                  coluna={coluna}
                  novoCartao={novoCartao[coluna.id] ?? ''}
                  setNovoCartao={(v) => setNovoCartao((n) => ({ ...n, [coluna.id]: v }))}
                  onCriarCartao={() => criarCartao(coluna.id)}
                  onAbrirCartao={(c) => setCartaoSelecionado(c)}
                  filtro={filtroBusca}
                />
              ))}
            </div>
          </DndContext>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cor-borda)] py-16">
          <p className="text-sm text-[var(--cor-texto-suave)]">Crie um quadro para começar.</p>
        </div>
      )}

      {cartaoSelecionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <input
                defaultValue={cartaoSelecionado.titulo}
                onBlur={(e) => atualizarCartao(cartaoSelecionado.id, { titulo: e.target.value })}
                className="w-full rounded-[6px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-2 py-1 text-base font-semibold outline-none focus:border-[var(--cor-primaria)]"
              />
              <button onClick={() => setCartaoSelecionado(null)} className="ml-2 rounded p-1 hover:bg-[var(--cor-hover)]"><X className="h-4 w-4" /></button>
            </div>

            <textarea
              defaultValue={cartaoSelecionado.descricao ?? ''}
              onBlur={(e) => atualizarCartao(cartaoSelecionado.id, { descricao: e.target.value })}
              placeholder="Descrição…"
              rows={3}
              className="mb-3 w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]"
            />

            <div className="mb-3">
              <div className="mb-1 text-xs font-medium text-[var(--cor-texto-suave)]">Prazo</div>
              <input
                type="date"
                defaultValue={cartaoSelecionado.prazo ? cartaoSelecionado.prazo.slice(0, 10) : ''}
                onChange={(e) => atualizarCartao(cartaoSelecionado.id, { prazo: e.target.value || null })}
                className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-1.5 text-sm outline-none focus:border-[var(--cor-primaria)]"
              />
            </div>

            <div className="mb-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--cor-texto-suave)]">Etiquetas</span>
                <button onClick={criarEtiquetaQuadro} className="text-xs text-[var(--cor-primaria)] hover:underline">+ nova</button>
              </div>
              <div className="flex flex-wrap gap-1">
                {quadro?.etiquetas.map((et) => {
                  const ativa = cartaoSelecionado.etiquetas.some((e) => e.etiqueta.id === et.id)
                  return (
                    <button key={et.id} onClick={() => toggleEtiqueta(cartaoSelecionado, et.id)} className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${ativa ? '' : 'opacity-40'}`} style={{ backgroundColor: et.cor }}>
                      {et.nome}
                    </button>
                  )
                })}
              </div>
            </div>


            <div className="mb-3 flex gap-2">
              <button onClick={async () => { if (!cartaoSelecionado) return; try { await api.post(`/quadros/cartoes/${cartaoSelecionado.id}/duplicar`, {}); await carregarQuadro(); setCartaoSelecionado(null) } catch (e) { alert((e as { mensagem?: string }).mensagem) } }} className="rounded-[8px] bg-white/10 px-3 py-1.5 text-xs text-white hover:bg-white/20">Duplicar</button>
              <button onClick={async () => { if (!cartaoSelecionado) return; try { await api.put(`/quadros/cartoes/${cartaoSelecionado.id}/arquivar`, { arquivado: true }); setCartaoSelecionado(null); carregarQuadro() } catch (e) { alert((e as { mensagem?: string }).mensagem) } }} className="rounded-[8px] bg-red-500/20 px-3 py-1.5 text-xs text-red-200 hover:bg-red-500/30">Arquivar</button>
            </div>

            <div className="mb-3">
              <div className="mb-1 text-xs font-medium text-[var(--cor-texto-suave)]">Comentários</div>
              <ul className="mb-2 space-y-1">
                {comentarios.map((cm) => (
                  <li key={cm.id} className="rounded bg-[var(--cor-fundo)] px-2 py-1.5 text-sm">
                    <div className="text-xs font-semibold text-[var(--cor-texto-suave)]">{cm.usuario.nome} · {new Date(cm.criado_em).toLocaleString('pt-BR', { timeZone: 'UTC' })}</div>
                    <div>{cm.texto}</div>
                  </li>
                ))}
              </ul>
              <form onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const t = String(f.get('texto') ?? ''); if (!t.trim() || !cartaoSelecionado) return; try { await api.post(`/quadros/cartoes/${cartaoSelecionado.id}/comentarios`, { texto: t }); const r = await api.get<{ comentarios: typeof comentarios }>(`/quadros/cartoes/${cartaoSelecionado.id}/comentarios`); setComentarios(r.comentarios); e.currentTarget.reset() } catch (e) { alert((e as { mensagem?: string }).mensagem) } }} className="flex gap-2">
                <input name="texto" placeholder="Escreva um comentário…" className="flex-1 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-1.5 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                <button type="submit" className="rounded-[8px] bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white">Enviar</button>
              </form>
            </div>
            <div className="mb-3">
              <div className="mb-1 text-xs font-medium text-[var(--cor-texto-suave)]">Checklist</div>
              <ul className="mb-2 space-y-1">
                {cartaoSelecionado.checklist.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={item.concluido} onChange={() => toggleChecklist(item)} />
                    <span className={item.concluido ? 'line-through text-[var(--cor-texto-fraco)]' : ''}>{item.texto}</span>
                  </li>
                ))}
              </ul>
              <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const t = String(f.get('texto') ?? ''); adicionarChecklist(cartaoSelecionado, t); e.currentTarget.reset() }} className="flex gap-2">
                <input name="texto" placeholder="Novo item…" className="flex-1 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-1.5 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                <button type="submit" className="rounded-[8px] bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white">Adicionar</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ColunaView({ coluna, novoCartao, setNovoCartao, onCriarCartao, onAbrirCartao, filtro }: { coluna: Coluna; novoCartao: string; setNovoCartao: (v: string) => void; onCriarCartao: () => void; onAbrirCartao: (c: Cartao) => void; filtro: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: coluna.id })
  return (
    <div ref={setNodeRef} className={`w-72 shrink-0 rounded-[10px] bg-[#1d2125] p-2.5 ${isOver ? 'ring-2 ring-[var(--cor-primaria)]' : ''}`}>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">{coluna.nome}</h3>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">{coluna.cartoes.length}</span>
      </div>
      <div className="min-h-10">
        {coluna.cartoes.filter((c) => !filtro || c.titulo.toLowerCase().includes(filtro.toLowerCase())).map((cartao) => (
          <CartaoView key={cartao.id} cartao={cartao} colunaId={coluna.id} onOpen={onAbrirCartao} />
        ))}
      </div>
      <div className="mt-2 space-y-2">
        <input
          value={novoCartao}
          onChange={(e) => setNovoCartao(e.target.value)}
          placeholder="+ Adicionar cartão"
          className="w-full rounded-[6px] bg-white/10 px-2 py-1.5 text-xs text-white placeholder:text-white/40 outline-none focus:bg-white/15"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onCriarCartao() } }}
        />
      </div>
    </div>
  )
}
