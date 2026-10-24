/** Seção de anexos dentro do modal do cartão — cards no estilo Trello. */

import { useRef, useState, useEffect } from 'react'
import { Paperclip, Trash2, Download, FileText, Image as ImageIcon, Plus } from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import { obterToken } from '~/services/api'
import {
  obterCapacidadesArquivos,
  enviarArquivoBlob,
  validarArquivo,
  type CapacidadesArquivos,
} from '~/services/arquivos'
import type { Cartao, AnexoCartao } from '~/types/quadros'

function iconeParaMime(mime: string) {
  if (mime.startsWith('image/')) return <ImageIcon size={20} />
  return <FileText size={20} />
}

function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function AnexosCartao({
  cartao,
  onAtualizar,
  onRecarregar,
  gatilho = 0,
}: {
  cartao: Cartao
  onAtualizar: (parcial: Partial<Cartao>) => void
  onRecarregar: () => void
  gatilho?: number
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [capacidades, setCapacidades] = useState<CapacidadesArquivos | null>(null)

  useEffect(() => {
    obterCapacidadesArquivos().then(setCapacidades).catch(() => {})
  }, [])

  // abre o seletor de arquivos quando o pai dispara (chip "Anexo")
  useEffect(() => {
    if (gatilho > 0) inputRef.current?.click()
  }, [gatilho])
  const enviar = async (arquivo: File) => {
    setEnviando(true)
    setErro('')
    try {
      if (capacidades?.modo === 'blob') {
        const erroValidacao = validarArquivo(arquivo, capacidades, true)
        if (erroValidacao) {
          setErro(erroValidacao)
          return
        }
        const { url, mime, tamanho, nome } = await enviarArquivoBlob(arquivo, 'cartao', cartao.id)
        const { anexo } = await quadrosApi.criarAnexoBlob(cartao.id, {
          nome_original: nome,
          mime_type: mime,
          tamanho_bytes: tamanho,
          caminho_arquivo: url,
        })
        onAtualizar({ anexos: [anexo, ...cartao.anexos] })
      } else {
        const { anexo } = await quadrosApi.criarAnexo(cartao.id, arquivo)
        onAtualizar({ anexos: [anexo, ...cartao.anexos] })
      }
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
        {cartao.anexos.length > 0 && (
          <span className="kanban-modal-secao-contagem">{cartao.anexos.length}</span>
        )}
      </div>

      {erro && <div className="kanban-modal-erro">{erro}</div>}

      <div className="kanban-anexos">
        {/* botão de envio */}
        <button
          type="button"
          className="kanban-anexo-anexar"
          onClick={() => inputRef.current?.click()}
          disabled={enviando}
        >
          <span className="kanban-anexo-anexar-icone">
            {enviando ? <Paperclip size={18} /> : <Plus size={18} />}
          </span>
          <span className="kanban-anexo-anexar-texto">
            {enviando ? 'Enviando…' : 'Anexar um arquivo'}
          </span>
        </button>

        {cartao.anexos.map((anexo) => (
          <div key={anexo.id} className="kanban-anexo">
            <span className="kanban-anexo-icone">{iconeParaMime(anexo.mime_type)}</span>
            <div className="kanban-anexo-info">
              <span className="kanban-anexo-nome" title={anexo.nome_original}>
                {anexo.nome_original}
              </span>
              <span className="kanban-anexo-data">{formatarData(anexo.criado_em)}</span>
            </div>
            <div className="kanban-anexo-acoes">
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
          </div>
        ))}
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
    </div>
  )
}
