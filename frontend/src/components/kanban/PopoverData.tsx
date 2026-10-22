/** Popover de data de entrega do cartão — com atalhos rápidos (estilo Trello). */

import { useState } from 'react'
import { X, CalendarDays } from 'lucide-react'

function paraInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Início do dia (meio-dia, para não cair no dia anterior por fuso). */
function inicioDoDia(base: Date): Date {
  const d = new Date(base)
  d.setHours(12, 0, 0, 0)
  return d
}

const ATALHOS: { rotulo: string; calcular: () => Date }[] = [
  { rotulo: 'Hoje', calcular: () => inicioDoDia(new Date()) },
  { rotulo: 'Amanhã', calcular: () => { const d = new Date(); d.setDate(d.getDate() + 1); return inicioDoDia(d) } },
  { rotulo: 'Próxima semana', calcular: () => { const d = new Date(); d.setDate(d.getDate() + 7); return inicioDoDia(d) } },
]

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
    <div className="kanban-popover kanban-popover-lateral">
      <div className="kanban-popover-titulo">
        Data de entrega
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>

      <div className="kanban-popover-atalhos">
        {ATALHOS.map((a) => (
          <button
            key={a.rotulo}
            type="button"
            className="kanban-popover-atalho"
            onClick={() => {
              const data = a.calcular().toISOString()
              setValor(paraInput(data))
              void onSalvar(data)
              onFechar()
            }}
          >
            <CalendarDays size={14} />
            {a.rotulo}
          </button>
        ))}
      </div>

      <div className="kanban-popover-divisor" />

      <input
        type="datetime-local"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        className="kanban-popover-data"
      />

      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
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
