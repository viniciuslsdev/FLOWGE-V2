/** Seção de checklists dentro do modal do cartão. */

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import type { Cartao, Checklist, ChecklistItem } from '~/types/quadros'

export function ChecklistCartao({
  cartao,
  onAtualizar,
  onRecarregar,
}: {
  cartao: Cartao
  onAtualizar: (parcial: Partial<Cartao>) => void
  onRecarregar: () => void
}) {
  if (cartao.checklists.length === 0) return null

  return (
    <div className="kanban-modal-secao">
      <div className="kanban-modal-secao-titulo">Checklists</div>
      {cartao.checklists.map((checklist) => (
        <ChecklistBloco
          key={checklist.id}
          checklist={checklist}
          onAtualizarChecklist={(novo) => {
            onAtualizar({
              checklists: cartao.checklists.map((c) => (c.id === novo.id ? novo : c)),
            })
          }}
          onExcluirChecklist={async (id) => {
            await quadrosApi.excluirChecklist(id)
            onAtualizar({
              checklists: cartao.checklists.filter((c) => c.id !== id),
            })
          }}
          onRecarregar={onRecarregar}
        />
      ))}
    </div>
  )
}

function ChecklistBloco({
  checklist,
  onAtualizarChecklist,
  onExcluirChecklist,
  onRecarregar,
}: {
  checklist: Checklist
  onAtualizarChecklist: (c: Checklist) => void
  onExcluirChecklist: (id: string) => Promise<void>
  onRecarregar: () => void
}) {
  const [adicionando, setAdicionando] = useState(false)
  const [novoItem, setNovoItem] = useState('')

  const total = checklist.itens.length
  const concluidos = checklist.itens.filter((i) => i.concluido).length
  const pct = total === 0 ? 0 : Math.round((concluidos / total) * 100)

  const alternarItem = async (item: ChecklistItem) => {
    const novoConcluido = !item.concluido
    // otimista
    onAtualizarChecklist({
      ...checklist,
      itens: checklist.itens.map((i) => (i.id === item.id ? { ...i, concluido: novoConcluido } : i)),
    })
    try {
      await quadrosApi.atualizarItemChecklist(item.id, { concluido: novoConcluido })
    } catch {
      onRecarregar()
    }
  }

  const adicionarItem = async () => {
    const texto = novoItem.trim()
    if (!texto) return
    const { item } = await quadrosApi.criarItemChecklist(checklist.id, texto)
    onAtualizarChecklist({ ...checklist, itens: [...checklist.itens, item] })
    setNovoItem('')
    setAdicionando(true)
  }

  const excluirItem = async (id: string) => {
    onAtualizarChecklist({ ...checklist, itens: checklist.itens.filter((i) => i.id !== id) })
    try {
      await quadrosApi.excluirItemChecklist(id)
    } catch {
      onRecarregar()
    }
  }

  return (
    <div className="kanban-checklist">
      <div className="kanban-checklist-topo">
        <span className="kanban-checklist-titulo">{checklist.titulo}</span>
        <button
          type="button"
          className="kanban-btn kanban-btn-perigo"
          onClick={() => void onExcluirChecklist(checklist.id)}
        >
          <Trash2 size={14} />
          Excluir
        </button>
      </div>

      {total > 0 && (
        <div className="kanban-checklist-progresso">
          <span className="kanban-checklist-pct">{pct}%</span>
          <div className="kanban-checklist-barra">
            <div
              className={`kanban-checklist-barra-fill${pct === 100 ? ' completa' : ''}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      <div className="kanban-checklist-itens">
        {checklist.itens.map((item) => (
          <div key={item.id} className="kanban-checklist-item">
            <input
              type="checkbox"
              checked={item.concluido}
              onChange={() => void alternarItem(item)}
              style={{ width: 16, height: 16, accentColor: '#579DFF', cursor: 'pointer' }}
            />
            <span className={`kanban-checklist-item-texto${item.concluido ? ' concluido' : ''}`}>
              {item.texto}
            </span>
            <button
              type="button"
              className="kanban-btn-icon"
              onClick={() => void excluirItem(item.id)}
              title="Excluir item"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {adicionando ? (
        <div style={{ marginTop: 8 }}>
          <textarea
            value={novoItem}
            onChange={(e) => setNovoItem(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void adicionarItem()
              }
              if (e.key === 'Escape') setAdicionando(false)
            }}
            className="kanban-modal-textarea"
            placeholder="Adicionar um item"
            style={{ minHeight: 36 }}
            autoFocus
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button type="button" className="kanban-btn kanban-btn-primario" onClick={() => void adicionarItem()}>
              Adicionar
            </button>
            <button type="button" className="kanban-btn" onClick={() => setAdicionando(false)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="kanban-checklist-adicionar" onClick={() => setAdicionando(true)}>
          Adicionar um item
        </button>
      )}
    </div>
  )
}
