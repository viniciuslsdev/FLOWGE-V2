/** Painel lateral "Comentários e atividade" do modal do cartão (estilo Trello). */

import { useState } from 'react'
import { MessageSquare, Pencil, Trash2, EyeOff } from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import { useAuth } from '~/contexts/auth'
import { Avatar } from './Avatar'
import type { Cartao, Comentario } from '~/types/quadros'

function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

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
  const [detalhes, setDetalhes] = useState(true)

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
    <aside className="kanban-modal-lateral">
      <div className="kanban-modal-lateral-topo">
        <span className="kanban-modal-lateral-titulo">
          <MessageSquare size={16} />
          Comentários e atividade
        </span>
        {cartao.comentarios.length > 0 && (
          <button
            type="button"
            className="kanban-modal-lateral-toggle"
            onClick={() => setDetalhes((v) => !v)}
          >
            {detalhes ? <EyeOff size={14} /> : null}
            {detalhes ? 'Ocultar detalhes' : 'Mostrar detalhes'}
          </button>
        )}
      </div>

      {/* composer */}
      <div className="kanban-atividade-composer">
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void enviar()
            }
          }}
          placeholder="Escrever um comentário…"
          className="kanban-atividade-area"
        />
        <button
          type="button"
          className="kanban-btn kanban-btn-primario"
          onClick={() => void enviar()}
          disabled={enviando || !texto.trim()}
        >
          {enviando ? 'Enviando…' : 'Comentar'}
        </button>
        {erro && <div className="kanban-modal-erro">{erro}</div>}
      </div>

      {/* atividade */}
      {detalhes && (
        <div className="kanban-atividade-lista">
          {cartao.comentarios.length === 0 ? (
            <p className="kanban-atividade-vazia">Nenhuma atividade ainda.</p>
          ) : (
            cartao.comentarios.map((comentario) => {
              const ehAutor = usuario?.id === comentario.autor_id
              if (editandoId === comentario.id) {
                return (
                  <div key={comentario.id} className="kanban-atividade-item">
                    <Avatar nome={comentario.autor.nome} tamanho={32} />
                    <div className="kanban-atividade-corpo">
                      <span className="kanban-atividade-autor">{comentario.autor.nome}</span>
                      <textarea
                        value={textoEdicao}
                        onChange={(e) => setTextoEdicao(e.target.value)}
                        className="kanban-atividade-area"
                        autoFocus
                      />
                      <div className="kanban-atividade-acoes">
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
                <div key={comentario.id} className="kanban-atividade-item">
                  <Avatar nome={comentario.autor.nome} tamanho={32} />
                  <div className="kanban-atividade-corpo">
                    <span className="kanban-atividade-autor">{comentario.autor.nome}</span>
                    <span className="kanban-atividade-texto">{comentario.texto}</span>
                    <div className="kanban-atividade-rodape">
                      <span className="kanban-atividade-data">
                        {formatarDataHora(comentario.criado_em)}
                      </span>
                      {ehAutor && (
                        <span className="kanban-atividade-botoes">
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
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}
    </aside>
  )
}
