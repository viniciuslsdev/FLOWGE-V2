/** Popover de compartilhar quadro: lista membros e permite adicionar/remover. */

import { useState } from 'react'
import { X, Trash2 } from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import { Avatar } from './Avatar'
import type { QuadroCompleto } from '~/types/quadros'

export function PopoverCompartilhar({
  quadro,
  onAtualizarMembros,
  onFechar,
}: {
  quadro: QuadroCompleto
  onAtualizarMembros: (membros: QuadroCompleto['membros']) => void
  onFechar: () => void
}) {
  const [email, setEmail] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const [erro, setErro] = useState('')
  const [removendoId, setRemovendoId] = useState<string | null>(null)

  const adicionar = async () => {
    const e = email.trim()
    if (!e) return
    setAdicionando(true)
    setErro('')
    try {
      await quadrosApi.adicionarMembro(quadro.id, e)
      const { membros } = await quadrosApi.listarMembros(quadro.id)
      onAtualizarMembros(membros)
      setEmail('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao adicionar membro.')
    } finally {
      setAdicionando(false)
    }
  }

  const remover = async (usuarioId: string) => {
    setRemovendoId(usuarioId)
    setErro('')
    try {
      await quadrosApi.removerMembro(quadro.id, usuarioId)
      onAtualizarMembros(quadro.membros.filter((m) => m.usuario_id !== usuarioId))
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao remover membro.')
    } finally {
      setRemovendoId(null)
    }
  }

  return (
    <div className="kanban-popover" style={{ top: 40, right: 0, width: 320 }}>
      <div className="kanban-popover-titulo">
        Compartilhar quadro
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>

      {/* adicionar por email */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void adicionar()
          }}
          placeholder="E-mail do usuário"
          className="kanban-popover-busca"
          style={{ marginBottom: 0 }}
        />
        <button
          type="button"
          className="kanban-btn kanban-btn-primario"
          onClick={() => void adicionar()}
          disabled={adicionando || !email.trim()}
        >
          {adicionando ? '…' : 'Adicionar'}
        </button>
      </div>

      {erro && (
        <div style={{ color: '#F87168', fontSize: 12, marginBottom: 8 }}>{erro}</div>
      )}

      {/* membros atuais */}
      <div className="kanban-popover-lista" style={{ maxHeight: 260 }}>
        {quadro.membros.map((m) => {
          const ehDono = m.usuario_id === quadro.dono_id
          return (
            <div key={m.usuario_id} className="kanban-popover-opcao" style={{ cursor: 'default' }}>
              <Avatar nome={m.usuario.nome} tamanho={32} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, color: '#B6C2CF' }}>{m.usuario.nome}</div>
                <div style={{ fontSize: 11, color: '#8C9BAB' }}>{ehDono ? 'Proprietário' : m.papel === 'ADMIN' ? 'Administrador' : 'Membro'}</div>
              </div>
              {!ehDono && (
                <button
                  type="button"
                  className="kanban-btn-icon"
                  onClick={() => void remover(m.usuario_id)}
                  disabled={removendoId === m.usuario_id}
                  title="Remover membro"
                  style={{ color: '#F87168' }}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
