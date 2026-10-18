/** Popover de membros do cartão: busca + lista com check. */

import { useState } from 'react'
import { X, Check } from 'lucide-react'
import { Avatar } from './Avatar'
import type { QuadroMembro } from '~/types/quadros'

export function PopoverMembros({
  membrosQuadro,
  membrosCartao,
  onAlternar,
  onFechar,
}: {
  membrosQuadro: QuadroMembro[]
  membrosCartao: string[]
  onAlternar: (usuarioId: string) => void
  onFechar: () => void
}) {
  const [busca, setBusca] = useState('')

  const filtrados = membrosQuadro.filter((m) =>
    m.usuario.nome.toLowerCase().includes(busca.toLowerCase()),
  )

  return (
    <div className="kanban-popover" style={{ top: '100%', left: 0, marginTop: 4 }}>
      <div className="kanban-popover-titulo">
        Membros
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>
      <input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Pesquisar membros"
        className="kanban-popover-busca"
      />
      <div className="kanban-popover-lista">
        {filtrados.map((m) => {
          const marcado = membrosCartao.includes(m.usuario_id)
          return (
            <button
              key={m.usuario_id}
              type="button"
              className="kanban-popover-opcao"
              onClick={() => onAlternar(m.usuario_id)}
            >
              <Avatar nome={m.usuario.nome} tamanho={32} />
              <span className="kanban-popover-opcao-nome">{m.usuario.nome}</span>
              {marcado && <Check size={16} className="kanban-popover-check" />}
            </button>
          )
        })}
        {filtrados.length === 0 && (
          <div className="kanban-popover-vazio">Nenhum membro encontrado.</div>
        )}
      </div>
    </div>
  )
}
