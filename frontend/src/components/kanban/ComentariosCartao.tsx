/** Seção de atividade/comentários dentro do modal do cartão. */

import { useState } from 'react'
import { MessageSquare, Pencil, Trash2 } from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import { useAuth } from '~/contexts/auth'
import { Avatar } from './Avatar'
import type { Cartao, Comentario } from '~/types/quadros'

export function ComentariosCartao({
  cartao,
  onAtualizar,
  onRecarregar,
}: {
  cartao: Cartao
  onAtualizar: (parcial: Partial<Cartao>) => void
  onRecarregar: () => void
}) {
  const { usuario } = useAuth()
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [textoEdicao, setTextoEdicao] = useState('')
  const [erro, setErro] = useState('')

  const enviar = async () => {
    const t = texto.trim()
    if (!t) return
    setEnviando(true)
    setErro('')
    try {
      const { comentario } = await quadrosApi.criarComentario(cartao.id, t)
      onAtualizar({ comentarios: [comentario, ...cartao.comentarios] })
      setTexto('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao enviar o comentário.')
    } finally {
      setEnviando(false)
    }
  }

  const salvarEdicao = async (comentario: Comentario) => {
    const t = textoEdicao.trim()
    if (!t) return
    try {
      const { comentario: atualizado } = await quadrosApi.atualizarComentario(comentario.id, t)
      onAtualizar({
        comentarios: cartao.comentarios.map((c) => (c.id === comentario.id ? atualizado : c)),
      })
      setEditandoId(null)
    } catch {
      onRecarregar()
      setEditandoId(null)
    }
  }

  const excluir = async (comentarioId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este comentário?')) return
    onAtualizar({ comentarios: cartao.comentarios.filter((c) => c.id !== comentarioId) })
    try {
      await quadrosApi.excluirComentario(comentarioId)
    } catch {
      onRecarregar()
    }
  }

  return (
    <div className="kanban-modal-secao">
      <div className="kanban-modal-secao-titulo">
        <MessageSquare size={18} />
        Atividade
      </div>

      {/* composer */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {usuario && <Avatar nome={usuario.nome} tamanho={32} />}
        <div style={{ flex: 1 }}>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void enviar()
              }
            }}
            placeholder="Escreva um comentário…"
            className="kanban-modal-textarea"
            style={{ minHeight: 56 }}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button
              type="button"
              className="kanban-btn kanban-btn-primario"
              onClick={() => void enviar()}
              disabled={enviando || !texto.trim()}
            >
              {enviando ? 'Enviando…' : 'Comentar'}
            </button>
          </div>
          {erro && <div style={{ color: '#F87168', fontSize: 12, marginTop: 8 }}>{erro}</div>}
        </div>
      </div>

      {/* lista */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {cartao.comentarios.map((comentario) => {
          const ehAutor = usuario?.id === comentario.autor_id
          if (editandoId === comentario.id) {
            return (
              <div key={comentario.id} style={{ display: 'flex', gap: 8 }}>
                <Avatar nome={comentario.autor.nome} tamanho={32} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: '#9FADBC', marginBottom: 4 }}>{comentario.autor.nome}</div>
                  <textarea
                    value={textoEdicao}
                    onChange={(e) => setTextoEdicao(e.target.value)}
                    className="kanban-modal-textarea"
                    style={{ minHeight: 56 }}
                    autoFocus
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button
                      type="button"
                      className="kanban-btn kanban-btn-primario"
                      onClick={() => void salvarEdicao(comentario)}
                    >
                      Salvar
                    </button>
                    <button type="button" className="kanban-btn" onClick={() => setEditandoId(null)}>
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )
          }
          return (
            <div key={comentario.id} style={{ display: 'flex', gap: 8 }}>
              <Avatar nome={comentario.autor.nome} tamanho={32} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#B6C2CF' }}>{comentario.autor.nome}</span>
                  <span style={{ fontSize: 11, color: '#8C9BAB' }}>
                    {new Date(comentario.criado_em).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {ehAutor && (
                    <span style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
                      <button
                        type="button"
                        className="kanban-btn-icon"
                        onClick={() => {
                          setEditandoId(comentario.id)
                          setTextoEdicao(comentario.texto)
                        }}
                        title="Editar"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="kanban-btn-icon"
                        onClick={() => void excluir(comentario.id)}
                        title="Excluir"
                        style={{ color: '#F87168' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 14, color: '#B6C2CF', whiteSpace: 'pre-wrap' }}>{comentario.texto}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
