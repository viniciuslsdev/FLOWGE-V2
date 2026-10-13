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

function CartaoView({ cartao, colunaId }: { cartao: Cartao; colunaId: string }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: cartao.id })
  const style = transform ? { transform: `translate3d(${transform.x}px,${transform.y}px,0)` } : undefined
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`mb-2 rounded-[8px] bg-[#2c2c2c] p-2.5 text-sm shadow-sm ${isDragging ? 'opacity-60' : ''}`}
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
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[#0b1f3a] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">{quadro.nome}</h2>
            <button onClick={() => setMostrarNovaColuna(!mostrarNovaColuna)} className="rounded-[8px] bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20">+ Coluna</button>
          </div>
          {mostrarNovaColuna && (
            <form onSubmit={criarColuna} className="mb-3 flex gap-2">
              <input value={novaColuna} onChange={(e) => setNovaColuna(e.target.value)} placeholder="Nome da coluna" className="rounded-[8px] border border-white/20 bg-white/10 px-3 py-1.5 text-sm text-white outline-none placeholder:text-white/40 focus:border-white/40" />
              <button type="submit" className="rounded-[8px] bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white">Criar</button>
            </form>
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
    </div>
  )
}

function ColunaView({ coluna, novoCartao, setNovoCartao, onCriarCartao }: { coluna: Coluna; novoCartao: string; setNovoCartao: (v: string) => void; onCriarCartao: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: coluna.id })
  return (
    <div ref={setNodeRef} className={`w-72 shrink-0 rounded-[10px] bg-[#1a2b4a] p-2.5 ${isOver ? 'ring-2 ring-[var(--cor-primaria)]' : ''}`}>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">{coluna.nome}</h3>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">{coluna.cartoes.length}</span>
      </div>
      <div className="min-h-10">
        {coluna.cartoes.map((cartao) => (
          <CartaoView key={cartao.id} cartao={cartao} colunaId={coluna.id} />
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
