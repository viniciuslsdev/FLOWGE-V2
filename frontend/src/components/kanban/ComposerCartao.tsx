/** Composer de novo cartão: textarea + botão azul + X. Enter adiciona e mantém aberto. */

import { useState, useRef, useEffect } from 'react'
import { X } from 'lucide-react'

export function ComposerCartao({
  onAdicionar,
  onFechar,
}: {
  onAdicionar: (titulo: string) => Promise<void>
  onFechar: () => void
}) {
  const [texto, setTexto] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    ref.current?.focus()
  }, [])

  const enviar = async () => {
    const titulo = texto.trim()
    if (!titulo) return
    await onAdicionar(titulo)
    setTexto('')
    ref.current?.focus()
  }

  return (
    <div className="kanban-composer" onClick={(e) => e.stopPropagation()}>
      <textarea
        ref={ref}
        value={texto}
        placeholder="Insira um título ou cole um link"
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            void enviar()
          }
          if (e.key === 'Escape') {
            onFechar()
          }
        }}
      />
      <div className="kanban-composer-acoes">
        <button type="button" className="kanban-btn kanban-btn-primario" onClick={() => void enviar()}>
          Adicionar cartão
        </button>
        <button type="button" className="kanban-btn-icon" onClick={onFechar} title="Fechar">
          <X size={18} />
        </button>
      </div>
    </div>
  )
}
