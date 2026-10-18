/** Seção de anexos dentro do modal do cartão. */

import { useRef, useState } from 'react'
import { Paperclip, Trash2, Download, FileText, Image as ImageIcon } from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import { obterToken } from '~/services/api'
import type { Cartao, AnexoCartao } from '~/types/quadros'

function iconeParaMime(mime: string) {
  if (mime.startsWith('image/')) return <ImageIcon size={16} />
  return <FileText size={16} />
}

export function AnexosCartao({
  cartao,
  onAtualizar,
  onRecarregar,
}: {
  cartao: Cartao
  onAtualizar: (parcial: Partial<Cartao>) => void
  onRecarregar: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  const enviar = async (arquivo: File) => {
    setEnviando(true)
    setErro('')
    try {
      const { anexo } = await quadrosApi.criarAnexo(cartao.id, arquivo)
      onAtualizar({ anexos: [anexo, ...cartao.anexos] })
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao enviar o anexo.')
    } finally {
      setEnviando(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const baixar = async (anexo: AnexoCartao) => {
    const token = obterToken()
    if (!token) return
    try {
      const resp = await fetch(quadrosApi.urlAnexo(anexo.id), {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!resp.ok) throw new Error('Falha no download')
      const blob = await resp.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = anexo.nome_original
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setErro('Erro ao baixar o anexo.')
    }
  }

  const excluir = async (anexoId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este anexo?')) return
    onAtualizar({ anexos: cartao.anexos.filter((a) => a.id !== anexoId) })
    try {
      await quadrosApi.excluirAnexo(anexoId)
    } catch {
      onRecarregar()
    }
  }

  return (
    <div className="kanban-modal-secao">
      <div className="kanban-modal-secao-titulo">
        <Paperclip size={18} />
        Anexos
      </div>

      <input
        ref={inputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void enviar(f)
        }}
      />
      <button
        type="button"
        className="kanban-modal-sidebar-btn"
        onClick={() => inputRef.current?.click()}
        disabled={enviando}
        style={{ marginBottom: 12 }}
      >
        <Paperclip size={16} />
        {enviando ? 'Enviando…' : 'Adicionar anexo'}
      </button>

      {erro && <div style={{ color: '#F87168', fontSize: 12, marginBottom: 8 }}>{erro}</div>}

      {cartao.anexos.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {cartao.anexos.map((anexo) => (
            <div key={anexo.id} className="kanban-anexo">
              <span className="kanban-anexo-icone">{iconeParaMime(anexo.mime_type)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="kanban-anexo-nome">{anexo.nome_original}</div>
                <div style={{ fontSize: 11, color: '#8C9BAB' }}>
                  {new Date(anexo.criado_em).toLocaleDateString('pt-BR')}
                </div>
              </div>
              <button
                type="button"
                className="kanban-btn-icon"
                onClick={() => void baixar(anexo)}
                title="Baixar"
              >
                <Download size={16} />
              </button>
              <button
                type="button"
                className="kanban-btn-icon"
                onClick={() => void excluir(anexo.id)}
                title="Excluir"
                style={{ color: '#F87168' }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
