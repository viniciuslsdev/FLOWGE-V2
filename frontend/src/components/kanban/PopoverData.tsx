/** Popover de data de entrega do cartão. */

import { useState } from 'react'
import { X } from 'lucide-react'

function paraInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function PopoverData({
  dataEntrega,
  onSalvar,
  onFechar,
}: {
  dataEntrega: string | null
  onSalvar: (data: string | null) => Promise<void>
  onFechar: () => void
}) {
  const [valor, setValor] = useState(paraInput(dataEntrega))

  return (
    <div className="kanban-popover" style={{ top: '100%', left: 0, marginTop: 4 }}>
      <div className="kanban-popover-titulo">
        Data de entrega
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>
      <input
        type="datetime-local"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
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
          colorScheme: 'dark',
        }}
      />
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="kanban-btn kanban-btn-primario"
          onClick={() => {
            void onSalvar(valor ? new Date(valor).toISOString() : null)
            onFechar()
          }}
        >
          Salvar
        </button>
        {dataEntrega && (
          <button
            type="button"
            className="kanban-btn kanban-btn-perigo"
            onClick={() => {
              void onSalvar(null)
              onFechar()
            }}
          >
            Remover
          </button>
        )}
      </div>
    </div>
  )
}
