/** Página de ocorrências. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/auth'
import { ROTULOS_STATUS_OCORRENCIA, ROTULOS_PRIORIDADE, COR_STATUS_OCORRENCIA, COR_PRIORIDADE } from '../lib/constantes'
import { formatarData } from '../lib/format'
import { obterCapacidadesArquivos, enviarArquivoBlob, validarArquivo, type CapacidadesArquivos } from '../services/arquivos'
import { Plus, AlertTriangle } from 'lucide-react'
import type { MembroObra } from '../types/obras'

interface Obra { id: string; nome: string }

interface Ocorrencia {
  id: string
  titulo: string
  descricao: string
  local: string
  data: string
  status: string
  prioridade: string
  obra: Obra
  responsavel: { nome: string } | null
  _count?: { anexos: number }
}

interface RespostaOcorrencias {
  dados: Ocorrencia[]
  paginacao: { pagina: number; limite: number; total: number; totalPaginas: number }
}

export function OcorrenciasPage({ obraId }: { obraId?: string }) {
  const obraFixa = obraId ?? ''
  const { usuario } = useAuth()
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([])
  const [obras, setObras] = useState<Obra[]>([])
  const [membros, setMembros] = useState<MembroObra[]>([])
  const [filtroObra, setFiltroObra] = useState(obraFixa)
  const [filtroStatus, setFiltroStatus] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')
  const [form, setForm] = useState({ titulo: '', descricao: '', obraId: obraFixa, local: '', data: new Date().toISOString().slice(0, 10), responsavelId: '', prioridade: 'MEDIA' })
  const [capacidades, setCapacidades] = useState<CapacidadesArquivos | null>(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const params = new URLSearchParams()
      if (filtroObra) params.set('obraId', filtroObra)
      if (filtroStatus) params.set('status', filtroStatus)
      const qs = params.toString()
      const resposta = await api.get<RespostaOcorrencias>(`/ocorrencias${qs ? `?${qs}` : ''}`)
      setOcorrencias(resposta.dados)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar ocorrências.')
    } finally {
      setCarregando(false)
    }
  }, [filtroObra, filtroStatus])

  useEffect(() => { carregar() }, [carregar])
  useEffect(() => {
    if (obraId) return
    api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {})
  }, [obraId])
  useEffect(() => { obterCapacidadesArquivos().then(setCapacidades).catch(() => {}) }, [])

  const obraSelecionada = form.obraId || obraFixa

  useEffect(() => {
    let ativo = true
    if (!obraSelecionada) {
      setMembros([])
      return
    }
    api.get<{ membros: MembroObra[] }>(`/obras/${obraSelecionada}/membros`)
      .then((r) => {
        if (!ativo) return
        setMembros(r.membros)
        setForm((f) => {
          if (f.responsavelId && r.membros.some((m) => m.usuario_id === f.responsavelId)) return f
          const padrao = r.membros.find((m) => m.usuario_id === usuario?.id)?.usuario_id ?? r.membros[0]?.usuario_id ?? ''
          return { ...f, responsavelId: padrao }
        })
      })
      .catch(() => {
        if (ativo) setMembros([])
      })
    return () => {
      ativo = false
    }
  }, [obraSelecionada, usuario?.id])

  const responsavelPadrao =
    membros.find((m) => m.usuario_id === usuario?.id)?.usuario_id ?? membros[0]?.usuario_id ?? ''

  async function handleCriar(e: FormEvent) {
    e.preventDefault()
    if (!obraSelecionada) {
      setErroForm('Selecione a obra.')
      return
    }
    if (!form.responsavelId) {
      setErroForm('Selecione o responsável.')
      return
    }
    setSalvando(true)
    setErroForm('')
    try {
      await api.post('/ocorrencias', {
        titulo: form.titulo,
        descricao: form.descricao,
        obra_id: obraSelecionada,
        local: form.local,
        data: form.data,
        responsavel_id: form.responsavelId,
        prioridade: form.prioridade,
      })
      setMostrarForm(false)
      setForm({ titulo: '', descricao: '', obraId: obraFixa, local: '', data: new Date().toISOString().slice(0, 10), responsavelId: responsavelPadrao, prioridade: 'MEDIA' })
      carregar()
    } catch (err) {
      setErroForm((err as { mensagem?: string }).mensagem ?? 'Erro ao criar ocorrência.')
    } finally {
      setSalvando(false)
    }
  }

  const [enviandoAnexo, setEnviandoAnexo] = useState<string | null>(null)

  async function enviarAnexos(id: string, files: FileList | null) {
    if (!files || files.length === 0) return
    const arquivos = Array.from(files)
    if (arquivos.length > 5) {
      alert('Máximo de 5 arquivos por vez.')
      return
    }

    setEnviandoAnexo(id)
    try {
      if (capacidades?.modo === 'blob') {
        for (const arquivo of arquivos) {
          const erroValidacao = validarArquivo(arquivo, capacidades)
          if (erroValidacao) {
            alert(erroValidacao)
            return
          }
          const { url, mime, tamanho, nome } = await enviarArquivoBlob(arquivo, 'ocorrencia', id)
          await api.post(`/ocorrencias/${id}/anexos/blob`, {
            nome_original: nome,
            mime_type: mime,
            tamanho_bytes: tamanho,
            caminho_arquivo: url,
          })
        }
      } else {
        const form = new FormData()
        arquivos.forEach((f) => form.append('arquivos', f))
        await api.post(`/ocorrencias/${id}/anexos`, form, { formData: true, body: form } as never)
      }
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao enviar anexo.')
    } finally {
      setEnviandoAnexo(null)
    }
  }

  async function mudarStatus(id: string, status: string) {
    try {
      await api.patch(`/ocorrencias/${id}`, { status })
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao atualizar status.')
    }
  }

  async function excluir(id: string) {
    if (!confirm('Excluir esta ocorrência?')) return
    try {
      await api.delete(`/ocorrencias/${id}`)
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao excluir.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ocorrências</h1>
          <p className="text-sm text-[var(--cor-texto-suave)]">{ocorrencias.length} ocorrência{ocorrencias.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setMostrarForm(!mostrarForm)} className="flex items-center gap-2 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]">
          <Plus className="h-4 w-4" /> Nova ocorrência
        </button>
      </div>

      {mostrarForm && (
        <form onSubmit={handleCriar} className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          {erroForm && <div className="mb-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erroForm}</div>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required placeholder="Título *" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            {!obraId && (
              <select required value={form.obraId} onChange={(e) => setForm({ ...form, obraId: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
                <option value="">Selecione a obra *</option>
                {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
              </select>
            )}
            <select required value={form.responsavelId} onChange={(e) => setForm({ ...form, responsavelId: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
              <option value="">Selecione o responsável *</option>
              {membros.map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.usuario.nome}</option>)}
            </select>
            <textarea required placeholder="Descrição *" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)] sm:col-span-2" rows={2} />
            <input required placeholder="Local (ex: 2º andar) *" value={form.local} onChange={(e) => setForm({ ...form, local: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
            <div className="flex gap-2">
              <input required type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} className="flex-1 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
              <select value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
                {Object.entries(ROTULOS_PRIORIDADE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={salvando} className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)] disabled:opacity-50">
              {salvando ? 'Salvando…' : 'Criar ocorrência'}
            </button>
            <button type="button" onClick={() => setMostrarForm(false)} className="rounded-[8px] border border-[var(--cor-borda)] px-4 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]">Cancelar</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {!obraId && (
          <select value={filtroObra} onChange={(e) => setFiltroObra(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
            <option value="">Todas as obras</option>
            {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        )}
        <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
          <option value="">Todos os status</option>
          {Object.entries(ROTULOS_STATUS_OCORRENCIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : ocorrencias.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cor-borda)] py-16">
          <AlertTriangle className="mb-3 h-10 w-10 text-[var(--cor-texto-fraco)]" />
          <p className="text-sm text-[var(--cor-texto-suave)]">Nenhuma ocorrência encontrada.</p>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          <ul className="divide-y divide-[var(--cor-borda)]">
            {ocorrencias.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{o.titulo}</div>
                  <div className="text-xs text-[var(--cor-texto-fraco)]">
                    {o.obra.nome} {o.local && `· ${o.local}`} · {formatarData(o.data)} {o.responsavel && `· ${o.responsavel.nome}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_PRIORIDADE[o.prioridade] ?? ''}`}>
                    {ROTULOS_PRIORIDADE[o.prioridade] ?? o.prioridade}
                  </span>
                  <select value={o.status} onChange={(e) => mudarStatus(o.id, e.target.value)} className={`rounded-full border-0 px-2 py-0.5 text-xs font-medium ${COR_STATUS_OCORRENCIA[o.status] ?? ''}`}>
                    {Object.entries(ROTULOS_STATUS_OCORRENCIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <label className="cursor-pointer rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-blue-50 hover:text-blue-600" title="Anexar arquivos">
                    <input type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => enviarAnexos(o.id, e.target.files)} disabled={enviandoAnexo === o.id} />
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.657-5.657l-6.415 6.586a6 6 0 108.486 8.485L20.5 13" /></svg>
                  </label>
                  {(o._count?.anexos ?? 0) > 0 && (
                    <span className="rounded-full bg-[var(--cor-fundo)] px-1.5 py-0.5 text-[10px] text-[var(--cor-texto-suave)]">
                      {o._count?.anexos} anexo{(o._count?.anexos ?? 0) > 1 ? 's' : ''}
                    </span>
                  )}
                  <button onClick={() => excluir(o.id)} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600">
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}