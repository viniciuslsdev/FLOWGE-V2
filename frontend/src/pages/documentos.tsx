/** Página de documentos: anexos das ocorrências e arquivos enviados por obra. */

import { useEffect, useState, useCallback } from 'react'
import { put } from '@vercel/blob/client'
import { api, API_URL_BASE, obterToken } from '../services/api'
import { formatarData } from '../lib/format'
import { FolderOpen, FileText, Download, Trash2, UploadCloud, Loader2 } from 'lucide-react'

interface Obra { id: string; nome: string }

interface Documento {
  id: string
  nome: string
  nome_original: string
  categoria: string | null
  mime_type: string
  caminho_arquivo: string
  tamanho_bytes: number
  criado_em: string
}

interface OcorrenciaComAnexos {
  id: string
  titulo: string
  data: string
  obra: Obra
  anexos: Array<{
    id: string
    nome_original: string
    caminho_arquivo: string
    mime_type: string
  }>
}

interface Capacidades {
  modo: 'blob' | 'servidor'
  limite_bytes: number
  tipos: string[]
}

const EXT_PARA_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

const EXTENSOES_ACEITAS = Object.keys(EXT_PARA_MIME).map((ext) => `.${ext}`).join(',')

function formatarTamanho(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
  return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`
}

function tipoDoArquivo(arquivo: File): string {
  if (arquivo.type) return arquivo.type
  const extensao = arquivo.name.split('.').pop()?.toLowerCase() ?? ''
  return EXT_PARA_MIME[extensao] ?? ''
}

export function DocumentosPage() {
  const [obras, setObras] = useState<Obra[]>([])
  const [obraSel, setObraSel] = useState('')
  const [ocorrencias, setOcorrencias] = useState<OcorrenciaComAnexos[]>([])
  const [documentos, setDocumentos] = useState<Documento[]>([])
  const [capacidades, setCapacidades] = useState<Capacidades | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progresso, setProgresso] = useState(0)
  const [erro, setErro] = useState('')
  const [baixando, setBaixando] = useState('')

  useEffect(() => {
    api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {})
    api.get<Capacidades>('/documentos/capacidades').then(setCapacidades).catch(() => {})
  }, [])

  const carregar = useCallback(async () => {
    if (!obraSel) {
      setOcorrencias([])
      setDocumentos([])
      return
    }
    setCarregando(true)
    try {
      const [r, rd] = await Promise.all([
        api.get<{ dados: OcorrenciaComAnexos[] }>(`/ocorrencias?obraId=${obraSel}&limite=100`),
        api.get<{ documentos: Documento[] }>(`/documentos?obraId=${obraSel}`),
      ])
      setOcorrencias(r.dados)
      setDocumentos(rd.documentos)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar documentos.')
    } finally {
      setCarregando(false)
    }
  }, [obraSel])

  useEffect(() => { carregar() }, [carregar])

  const todosAnexos = ocorrencias.flatMap((o) =>
    (o.anexos ?? []).map((a) => ({ ...a, ocorrencia: o })),
  )

  async function baixar(caminho: string, nome: string) {
    const token = obterToken()
    if (!token) return
    setBaixando(caminho)
    setErro('')
    try {
      const resposta = await fetch(`${API_URL_BASE}${caminho}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!resposta.ok) throw new Error('Falha no download')
      const blob = await resposta.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = nome
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setErro('Não foi possível baixar o arquivo. Tente novamente.')
    } finally {
      setBaixando('')
    }
  }

  async function enviar(arquivo: File) {
    if (!obraSel) {
      setErro('Selecione uma obra antes de enviar o arquivo.')
      return
    }

    const mime = tipoDoArquivo(arquivo)
    const limite = capacidades?.limite_bytes ?? 4 * 1024 * 1024

    if (!mime || (capacidades && !capacidades.tipos.includes(mime))) {
      setErro('Tipo de arquivo não suportado. Use PDF, imagem, Word ou Excel.')
      return
    }
    if (arquivo.size > limite) {
      setErro(`Arquivo maior que o limite de ${formatarTamanho(limite)}.`)
      return
    }

    setUploading(true)
    setProgresso(0)
    setErro('')
    try {
      if (capacidades?.modo === 'blob') {
        const { clientToken, pathname } = await api.post<{ clientToken: string; pathname: string }>(
          '/documentos/token',
          { obra_id: obraSel, mime_type: mime, tamanho_bytes: arquivo.size },
        )

        const blob = await put(pathname, arquivo, {
          access: 'private',
          token: clientToken,
          contentType: mime,
          onUploadProgress: ({ percentage }) => setProgresso(Math.round(percentage)),
        })

        await api.post('/documentos/blob', {
          obra_id: obraSel,
          nome: arquivo.name.replace(/\.[^.]+$/, ''),
          nome_original: arquivo.name,
          mime_type: mime,
          tamanho_bytes: arquivo.size,
          caminho_arquivo: blob.url,
        })
      } else {
        setProgresso(60)
        const form = new FormData()
        form.append('arquivo', arquivo)
        form.append('obra_id', obraSel)
        form.append('nome', arquivo.name.replace(/\.[^.]+$/, ''))
        await api.post('/documentos', form, { formData: true, body: form } as never)
        setProgresso(100)
      }

      await carregar()
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao enviar documento. Tente novamente.')
    } finally {
      setUploading(false)
      setProgresso(0)
    }
  }

  async function excluir(id: string) {
    if (!confirm('Excluir este documento?')) return
    try {
      await api.delete(`/documentos/${id}`)
      await carregar()
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao excluir documento.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Documentos</h1>
        <p className="text-sm text-[var(--cor-texto-suave)]">Arquivos das obras e anexos de ocorrências</p>
      </div>

      <select
        value={obraSel}
        onChange={(e) => setObraSel(e.target.value)}
        className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] sm:w-auto sm:min-w-[260px]"
      >
        <option value="">Selecione uma obra</option>
        {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {!obraSel ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cor-borda)] py-16">
          <FolderOpen className="mb-3 h-10 w-10 text-[var(--cor-texto-fraco)]" />
          <p className="text-sm text-[var(--cor-texto-suave)]">Selecione uma obra para ver os documentos.</p>
        </div>
      ) : carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : todosAnexos.length === 0 ? (
        <div className="py-8 text-center text-sm text-[var(--cor-texto-suave)]">Nenhum documento anexado às ocorrências.</div>
      ) : (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          <ul className="divide-y divide-[var(--cor-borda)]">
            {todosAnexos.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-5 w-5 shrink-0 text-[var(--cor-texto-fraco)]" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{a.nome_original}</div>
                    <div className="text-xs text-[var(--cor-texto-fraco)]">
                      {a.ocorrencia.titulo} · {formatarData(a.ocorrencia.data)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => baixar(`/ocorrencias/anexos/${a.id}/download`, a.nome_original)}
                  disabled={baixando === `/ocorrencias/anexos/${a.id}/download`}
                  className="flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs text-[var(--cor-primaria)] hover:bg-[var(--cor-hover)] disabled:opacity-50"
                >
                  {baixando === `/ocorrencias/anexos/${a.id}/download`
                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    : <Download className="h-3.5 w-3.5" />}
                  Baixar
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {obraSel && (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Arquivos da obra</h2>
              <p className="mt-0.5 text-xs text-[var(--cor-texto-fraco)]">
                PDF, imagens, Word e Excel · até {formatarTamanho(capacidades?.limite_bytes ?? 4 * 1024 * 1024)}
              </p>
            </div>
            <label
              className={`flex cursor-pointer items-center gap-2 rounded-[8px] bg-[var(--cor-primaria)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--cor-primaria-forte)] ${
                uploading ? 'cursor-wait opacity-70' : ''
              }`}
            >
              <input
                type="file"
                className="hidden"
                accept={EXTENSOES_ACEITAS}
                onChange={async (e) => {
                  const arquivo = e.target.files?.[0]
                  if (arquivo) await enviar(arquivo)
                  e.target.value = ''
                }}
                disabled={uploading}
              />
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {uploading ? `Enviando… ${progresso}%` : 'Enviar arquivo'}
            </label>
          </div>

          {uploading && (
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-[var(--cor-hover)]">
              <div
                className="h-full rounded-full bg-[var(--cor-primaria)] transition-all"
                style={{ width: `${progresso}%` }}
              />
            </div>
          )}

          {documentos.length === 0 ? (
            <p className="py-4 text-sm text-[var(--cor-texto-fraco)]">Nenhum arquivo enviado para esta obra.</p>
          ) : (
            <ul className="divide-y divide-[var(--cor-borda)]">
              {documentos.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-1 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText className="h-5 w-5 shrink-0 text-[var(--cor-texto-fraco)]" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{d.nome_original}</div>
                      <div className="text-xs text-[var(--cor-texto-fraco)]">
                        {d.categoria ? `${d.categoria} · ` : ''}
                        {new Date(d.criado_em).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} · {formatarTamanho(d.tamanho_bytes)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => baixar(`/documentos/${d.id}/download`, d.nome_original)}
                      disabled={baixando === `/documentos/${d.id}/download`}
                      title="Baixar"
                      className="rounded p-2 text-[var(--cor-primaria)] hover:bg-[var(--cor-hover)] disabled:opacity-50"
                    >
                      {baixando === `/documentos/${d.id}/download`
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <Download className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => excluir(d.id)}
                      title="Excluir"
                      className="rounded p-2 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
