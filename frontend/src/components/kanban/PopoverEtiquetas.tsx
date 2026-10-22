/** Popover de etiquetas do cartão: busca, seleção e criação/edição com paleta. */

import { useState } from 'react'
import { X, Pencil, Plus, Check } from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import { CORES_ETIQUETA } from './EtiquetaPill'
import { EditorEtiqueta } from './EditorEtiqueta'
import type { Etiqueta, CorEtiqueta } from '~/types/quadros'

export function PopoverEtiquetas({
  etiquetas,
  etiquetasCartao,
  onAlternar,
  onCriar,
  onAtualizar,
  onRemover,
  onFechar,
}: {
  etiquetas: Etiqueta[]
  etiquetasCartao: string[]
  onAlternar: (etiquetaId: string) => void
  onCriar: (dados: { nome?: string | null; cor: CorEtiqueta }) => Promise<void>
  onAtualizar: (etiqueta: Etiqueta) => void
  onRemover: (etiqueta: Etiqueta) => Promise<void>
  onFechar: () => void
}) {
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<Etiqueta | null>(null)
  const [criando, setCriando] = useState(false)

  const filtradas = etiquetas.filter((e) => (e.nome ?? '').toLowerCase().includes(busca.toLowerCase()))

  // ------------------------------------------------------------- edição
  if (editando) {
    return (
      <EditorEtiqueta
        lateral
        etiqueta={editando}
        onSalvar={async (dados) => {
          const { etiqueta } = await quadrosApi.atualizarEtiqueta(editando.id, dados)
          onAtualizar(etiqueta)
          setEditando(null)
        }}
        onRemover={async () => {
          await onRemover(editando)
          setEditando(null)
        }}
        onFechar={() => setEditando(null)}
      />
    )
  }

  // ------------------------------------------------------------ criação
  if (criando) {
    return (
      <EditorEtiqueta
        lateral
        etiqueta={null}
        onSalvar={async (dados) => {
          await onCriar({ nome: dados.nome, cor: dados.cor })
          setCriando(false)
        }}
        onFechar={() => setCriando(false)}
      />
    )
  }

  // ------------------------------------------------------------- lista
  return (
    <div className="kanban-popover kanban-popover-lateral" style={{ width: 304 }}>
      <div className="kanban-popover-titulo">
        Etiquetas
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>

      <input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar etiquetas…"
        className="kanban-popover-busca"
      />

      <div className="kanban-popover-lista">
        {filtradas.map((e) => {
          const marcada = etiquetasCartao.includes(e.id)
          return (
            <div key={e.id} className="kanban-popover-linha">
              <button
                type="button"
                className={`kanban-popover-item${marcada ? ' marcada' : ''}`}
                onClick={() => onAlternar(e.id)}
              >
                <span className="kanban-popover-item-cor" style={{ background: CORES_ETIQUETA[e.cor] }} />
                <span className="kanban-popover-item-nome">{e.nome ?? 'Sem nome'}</span>
                {marcada && <Check size={16} className="kanban-popover-check" />}
              </button>
              <button
                type="button"
                className="kanban-btn-icon"
                onClick={() => setEditando(e)}
                title="Editar etiqueta"
              >
                <Pencil size={14} />
              </button>
            </div>
          )
        })}
        {filtradas.length === 0 && (
          <div className="kanban-popover-vazio">Nenhuma etiqueta encontrada.</div>
        )}
      </div>

      <button type="button" className="kanban-popover-acoes" onClick={() => setCriando(true)}>
        <Plus size={14} />
        Criar uma nova etiqueta
      </button>
    </div>
  )
}
