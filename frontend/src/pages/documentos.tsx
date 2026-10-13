/** Página de documentos: anexos das ocorrências. */

import { useEffect, useState, useCallback } from 'react'
import { api } from '../services/api'
import { formatarData, formatarMoeda } from '../lib/format'
import { FolderOpen, FileText, Download } from 'lucide-react'

interface Obra { id: string; nome: string }

interface OcorrenciaComAnexos {
  id: string
  titulo: string
  data: string
  obra: Obra
  anexos: Array<{
    id: string
    nome_original: string
    caminho_arquivo: string
    tamanho_arquivo: number
    tipo_arquivo: string
  }>
}

export function DocumentosPage() {
  const [obras, setObras] = useState<Obra[]>([])
  const [obraSel, setObraSel] = useState('')
  const [ocorrencias, setOcorrencias] = useState<OcorrenciaComAnexos[]>([])
  const [documentos, setDocumentos] = useState<Array<{ id: string; nome: string; nome_original: string; categoria: string | null; tamanho_bytes: number; criado_em: string }>>([])
  const [carregando, setCarregando] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => { api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {}) }, [])

  const carregar = useCallback(async () => {
    if (!obraSel) { setOcorrencias([]); return }
    setCarregando(true)
    try {
      const [r, rd] = await Promise.all([
        api.get<{ dados: OcorrenciaComAnexos[] }>(`/ocorrencias?obraId=${obraSel}&limite=100`),
        api.get<{ documentos: Array<{ id: string; nome: string; nome_original: string; categoria: string | null; tamanho_bytes: number; criado_em: string }> }>(`/documentos?obraId=${obraSel}`),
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Documentos</h1>
        <p className="text-sm text-[var(--cor-texto-suave)]">Arquivos anexados às ocorrências</p>
      </div>

      <select value={obraSel} onChange={(e) => setObraSel(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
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
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Nenhum documento anexado.</div>
      ) : (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          <ul className="divide-y divide-[var(--cor-borda)]">
            {todosAnexos.map((a) => (
              <li key={a.id} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-[var(--cor-texto-fraco)]" />
                  <div>
                    <div className="text-sm font-medium">{a.nome_original}</div>
                    <div className="text-xs text-[var(--cor-texto-fraco)]">
                      {a.ocorrencia.titulo} · {formatarData(a.ocorrencia.data)} · {(a.tamanho_arquivo / 1024).toFixed(1)} KB
                    </div>
                  </div>
                </div>
                <a
                  href={`/api/v1/ocorrencias/anexos/${a.id}/download`}
                  className="flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs text-[var(--cor-primaria)] no-underline hover:bg-[var(--cor-hover)]"
                >
                  <Download className="h-3.5 w-3.5" /> Baixar
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Documentos enviados</h2>
          <label className="cursor-pointer rounded-[8px] bg-[var(--cor-primaria)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--cor-primaria-forte)]">
            <input type="file" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f || !obraSel) return
              setUploading(true)
              try {
                const form = new FormData()
                form.append('arquivo', f)
                form.append('obra_id', obraSel)
                form.append('nome', f.name)
                await api.post('/documentos', form, { formData: true, body: form } as never)
                carregar()
              } catch (err) { alert((err as { mensagem?: string }).mensagem ?? 'Erro ao enviar documento.') }
              finally { setUploading(false); e.target.value = '' }
            }} disabled={uploading || !obraSel} />
            {uploading ? 'Enviando…' : 'Enviar arquivo'}
          </label>
        </div>
        {documentos.length === 0 ? (
          <p className="text-sm text-[var(--cor-texto-fraco)]">Nenhum documento enviado.</p>
        ) : (
          <ul className="divide-y divide-[var(--cor-borda)]">
            {documentos.map((d) => (
              <li key={d.id} className="flex items-center justify-between px-2 py-2">
                <div>
                  <div className="text-sm font-medium">{d.nome}</div>
                  <div className="text-xs text-[var(--cor-texto-fraco)]">{d.categoria} · {new Date(d.criado_em).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} · {(d.tamanho_bytes/1024).toFixed(1)} KB</div>
                </div>
                <div className="flex gap-2">
                  <a href={`/api/v1/documentos/${d.id}/download`} className="rounded p-1 text-[var(--cor-primaria)] hover:bg-[var(--cor-hover)]"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg></a>
                  <button onClick={async () => { if (!confirm('Excluir documento?')) return; try { await api.delete(`/documentos/${d.id}`); carregar() } catch (e) { alert((e as { mensagem?: string }).mensagem) } }} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}