/** Composer de nova lista: botão translúcido ou formulário com input azul. */

import { useState, useRef, useEffect } from 'react'
import { X, Plus } from 'lucide-react'

export function ComposerColuna({
  onAdicionar,
}: {
  onAdicionar: (titulo: string) => Promise<void>
}) {
  const [aberto, setAberto] = useState(false)
  const [titulo, setTitulo] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (aberto) inputRef.current?.focus()
  }, [aberto])

  const enviar = async () => {
    const t = titulo.trim()
    if (!t) return
    await onAdicionar(t)
    setTitulo('')
    inputRef.current?.focus()
  }

  if (!aberto) {
    return (
      <button type="button" className="kanban-adicionar-lista" onClick={() => setAberto(true)}>
        <Plus size={18} />
        Adicionar outra lista
      </button>
    )
  }

  return (
    <div className="kanban-form-lista">
      <input
        ref={inputRef}
        value={titulo}
        placeholder="Insira o título da lista..."
        onChange={(e) => setTitulo(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            void enviar()
          }
          if (e.key === 'Escape') {
            setAberto(false)
            setTitulo('')
          }
        }}
      />
      <div className="kanban-form-lista-acoes">
        <button type="button" className="kanban-btn kanban-btn-primario" onClick={() => void enviar()}>
          Adicionar lista
        </button>
        <button
          type="button"
          className="kanban-btn-icon"
          onClick={() => {
            setAberto(false)
            setTitulo('')
          }}
          title="Fechar"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  )
}
