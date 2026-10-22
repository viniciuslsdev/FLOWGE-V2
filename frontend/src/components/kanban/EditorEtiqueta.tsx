/** Editor de etiqueta no estilo Trello: nome + paleta de cores + salvar/remover. */

import { useEffect, useRef, useState } from 'react'
import { Check, Trash2 } from 'lucide-react'
import { CORES_ETIQUETA, ORDEM_CORES } from './EtiquetaPill'
import type { CorEtiqueta, Etiqueta } from '~/types/quadros'

export function EditorEtiqueta({
  etiqueta,
  onSalvar,
  onRemover,
  onFechar,
  lateral = false,
}: {
  etiqueta: Etiqueta | null
  onSalvar: (dados: { nome: string | null; cor: CorEtiqueta }) => Promise<void> | void
  onRemover?: () => Promise<void> | void
  onFechar: () => void
  /** Abre à esquerda (sidebar do modal) ou abaixo do elemento (coluna principal). */
  lateral?: boolean
}) {
  const [nome, setNome] = useState(etiqueta?.nome ?? '')
  const [cor, setCor] = useState<CorEtiqueta>(etiqueta?.cor ?? 'VERDE')
  const [salvando, setSalvando] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const salvar = async () => {
    setSalvando(true)
    try {
      await onSalvar({ nome: nome.trim() || null, cor })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div
      className={`kanban-popover kanban-editor-etiqueta${lateral ? ' kanban-popover-lateral' : ''}`}
      style={{ width: 280 }}
    >
      <div className="kanban-popover-titulo">
        {etiqueta ? 'Editar etiqueta' : 'Criar etiqueta'}
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <span aria-hidden>✕</span>
        </button>
      </div>

      <input
        ref={inputRef}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void salvar()
        }}
        placeholder="Nome da etiqueta"
        className="kanban-editor-etiqueta-nome"
      />

      <div className="kanban-editor-etiqueta-rotulo">Cor</div>
      <div className="kanban-editor-etiqueta-paleta">
        {ORDEM_CORES.map((c) => {
          const ativo = cor === c
          return (
            <button
              key={c}
              type="button"
              className={`kanban-editor-etiqueta-cor${ativo ? ' ativo' : ''}`}
              style={{ background: CORES_ETIQUETA[c] }}
              onClick={() => setCor(c)}
              title={c.toLowerCase()}
              aria-label={c.toLowerCase()}
              aria-pressed={ativo}
            >
              {ativo && <Check size={16} strokeWidth={3} />}
            </button>
          )
        })}
      </div>

      <div className="kanban-editor-etiqueta-acoes">
        <button
          type="button"
          className="kanban-btn kanban-btn-primario"
          onClick={() => void salvar()}
          disabled={salvando}
        >
          {salvando ? 'Salvando…' : 'Salvar'}
        </button>
        {etiqueta && onRemover && (
          <button
            type="button"
            className="kanban-btn kanban-btn-perigo"
            onClick={() => void onRemover()}
          >
            <Trash2 size={14} />
            Remover
          </button>
        )}
      </div>
    </div>
  )
}
