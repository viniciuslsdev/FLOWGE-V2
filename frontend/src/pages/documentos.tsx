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
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => { api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {}) }, [])

  const carregar = useCallback(async () => {
    if (!obraSel) { setOcorrencias([]); return }
    setCarregando(true)
    try {
      const r = await api.get<{ dados: OcorrenciaComAnexos[] }>(`/ocorrencias?obraId=${obraSel}&limite=100`)
      setOcorrencias(r.dados)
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
    </div>
  )
}