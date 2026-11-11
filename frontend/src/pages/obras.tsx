/** Página de lista de obras. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'

import { api } from '../services/api'
import { ROTULOS_STATUS_OBRA, COR_STATUS_OBRA } from '../lib/constantes'

interface Obra {
  id: string
  nome: string
  cidade: string
  uf: string
  status: string
  progresso: number
  endereco: string
  cliente: string
  criado_em: string
}

const FILTROS = [
  { id: 'TODAS', rotulo: 'Todas' },
  { id: 'EM_ANDAMENTO', rotulo: 'Em andamento' },
  { id: 'PLANEJAMENTO', rotulo: 'Planejamento' },
  { id: 'CONCLUIDA', rotulo: 'Concluídas' },
  { id: 'PAUSADA', rotulo: 'Pausadas' },
] as const

const FORM_VAZIO = {
  nome: '',
  cidade: '',
  uf: '',
  endereco: '',
  cliente: '',
  orcamento: '',
  data_inicio: '',
}

export function ObrasPage() {
  const [obras, setObras] = useState<Obra[]>([])
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<string>('TODAS')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState(FORM_VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const params = busca ? `?busca=${encodeURIComponent(busca)}` : ''
      const resposta = await api.get<{ obras: Obra[] }>(`/obras${params}`)
      setObras(resposta.obras)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar obras.')
    } finally {
      setCarregando(false)
    }
  }, [busca])

  useEffect(() => {
    const timer = setTimeout(carregar, 300)
    return () => clearTimeout(timer)
  }, [carregar])

  async function handleCriar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErroForm('')
    try {
      await api.post('/obras', {
        ...form,
        orcamento: Number(form.orcamento),
        data_inicio: form.data_inicio || undefined,
      })
      setMostrarForm(false)
      setForm(FORM_VAZIO)
      void carregar()
    } catch (err) {
      setErroForm((err as { mensagem?: string }).mensagem ?? 'Erro ao criar obra.')
    } finally {
      setSalvando(false)
    }
  }

  const obrasFiltradas = obras.filter((obra) => filtro === 'TODAS' || obra.status === filtro)
  const contagem = (status: string) => obras.filter((o) => o.status === status).length

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="rotulo-tecnico">Carteira · Obras</div>
          <h1 className="titulo-pagina mt-1">Obras</h1>
          <p className="subtitulo-pagina">
            {obras.length} obra{obras.length !== 1 ? 's' : ''} sob acompanhamento · {contagem('EM_ANDAMENTO')} em execução
          </p>
        </div>
        <button type="button" onClick={() => setMostrarForm((v) => !v)} className="botao-primario">
          {mostrarForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {mostrarForm ? 'Fechar cadastro' : 'Nova obra'}
        </button>
      </header>

      {mostrarForm && (
        <form onSubmit={handleCriar} className="painel surgir overflow-hidden">
          <div className="painel-cabecalho">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[var(--cor-primaria)]" />
              <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Cadastrar obra</h2>
            </div>
            <span className="rotulo-tecnico text-[8.5px]">Ficha 01</span>
          </div>
          <div className="p-4 sm:p-5">
            {erroForm && (
              <div className="aviso aviso-erro mb-4" role="alert">
                {erroForm}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="obra-nome" className="campo-rotulo">Nome da obra *</label>
                <input
                  id="obra-nome"
                  required
                  placeholder="Ex.: Residencial Vista Norte"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  className="campo"
                />
              </div>
              <div>
                <label htmlFor="obra-cliente" className="campo-rotulo">Cliente</label>
                <input
                  id="obra-cliente"
                  placeholder="Construtora ou pessoa física"
                  value={form.cliente}
                  onChange={(e) => setForm({ ...form, cliente: e.target.value })}
                  className="campo"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="obra-endereco" className="campo-rotulo">Endereço</label>
                <input
                  id="obra-endereco"
                  placeholder="Rua, número, bairro"
                  value={form.endereco}
                  onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                  className="campo"
                />
              </div>
              <div>
                <label htmlFor="obra-cidade" className="campo-rotulo">Cidade *</label>
                <input
                  id="obra-cidade"
                  required
                  placeholder="Cidade"
                  value={form.cidade}
                  onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                  className="campo"
                />
              </div>
              <div>
                <label htmlFor="obra-uf" className="campo-rotulo">UF *</label>
                <input
                  id="obra-uf"
                  required
                  maxLength={2}
                  placeholder="SP"
                  value={form.uf}
                  onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })}
                  className="campo font-[var(--fonte-mono)] uppercase"
                />
              </div>
              <div>
                <label htmlFor="obra-orcamento" className="campo-rotulo">Orçamento (R$)</label>
                <input
                  id="obra-orcamento"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0,00"
                  value={form.orcamento}
                  onChange={(e) => setForm({ ...form, orcamento: e.target.value })}
                  className="campo font-[var(--fonte-mono)]"
                />
              </div>
              <div>
                <label htmlFor="obra-inicio" className="campo-rotulo">Início</label>
                <input
                  id="obra-inicio"
                  type="date"
                  value={form.data_inicio}
                  onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
                  className="campo font-[var(--fonte-mono)]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setMostrarForm(false)} className="botao-fantasma">
                Cancelar
              </button>
              <button type="submit" disabled={salvando} className="botao-primario">
                {salvando ? 'Salvando…' : 'Criar obra'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="painel flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, cidade ou cliente…"
            className="campo campo-icone"
            aria-label="Buscar obras"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          <SlidersHorizontal className="mr-1 hidden h-3.5 w-3.5 shrink-0 text-[var(--cor-texto-fraco)] sm:block" />
          {FILTROS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFiltro(item.id)}
              className={`h-7 whitespace-nowrap rounded-[7px] px-2.5 font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.06em] transition-colors ${
                filtro === item.id
                  ? 'bg-[var(--cor-texto)] text-[var(--cor-fundo)]'
                  : 'text-[var(--cor-texto-suave)] hover:bg-[var(--cor-hover)]'
              }`}
            >
              {item.rotulo}
              {item.id !== 'TODAS' && (
                <span className="ml-1 opacity-60">{contagem(item.id)}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {erro && (
        <div className="aviso aviso-erro" role="alert">
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="esqueleto h-[190px]" />
          ))}
        </div>
      ) : obrasFiltradas.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--cor-borda-forte)] bg-[var(--cor-superficie)]/50 py-16">
          <span className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
            <Building2 className="h-5 w-5 text-[var(--cor-texto-fraco)]" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-[var(--cor-texto)]">
            {busca || filtro !== 'TODAS' ? 'Nenhuma obra encontrada' : 'Sua carteira está vazia'}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[var(--cor-texto-fraco)]">
            {busca || filtro !== 'TODAS'
              ? 'Ajuste a busca ou o filtro de status.'
              : 'Cadastre a primeira obra para começar a acompanhar.'}
          </p>
          {!busca && filtro === 'TODAS' && (
            <button type="button" onClick={() => setMostrarForm(true)} className="botao-secundario mt-4">
              <Plus className="h-4 w-4" /> Criar primeira obra
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {obrasFiltradas.map((obra, indice) => (
            <Link
              key={obra.id}
              to="/obras/$obraId"
              params={{ obraId: obra.id }}
              className="painel group relative overflow-hidden p-4 no-underline transition-all hover:-translate-y-0.5 hover:border-[var(--cor-borda-forte)] hover:shadow-[var(--sombra-2)] sm:p-5"
            >
              <span className="absolute inset-x-0 top-0 h-[3px] bg-[var(--cor-primaria)] opacity-0 transition-opacity group-hover:opacity-100" />
              <div className="flex items-start justify-between gap-3">
                <span className="font-[var(--fonte-mono)] text-[9px] tracking-[0.12em] text-[var(--cor-texto-fraco)]">
                  OBRA {String(indice + 1).padStart(2, '0')}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-[var(--fonte-mono)] text-[8.5px] font-semibold uppercase tracking-[0.07em] ${
                    COR_STATUS_OBRA[obra.status] ?? ''
                  }`}
                >
                  {ROTULOS_STATUS_OBRA[obra.status] ?? obra.status}
                </span>
              </div>

              <h3 className="mt-3 line-clamp-2 font-[var(--fonte-titulo)] text-[17px] font-semibold leading-tight tracking-[-0.025em] text-[var(--cor-texto)] transition-colors group-hover:text-[var(--cor-primaria)]">
                {obra.nome}
              </h3>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[var(--cor-texto-fraco)]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {obra.cidade}/{obra.uf}
                </span>
                {obra.cliente && (
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span className="truncate">{obra.cliente}</span>
                  </span>
                )}
              </div>

              <div className="mt-4 border-t border-[var(--cor-borda)] pt-3">
                <div className="mb-1.5 flex items-end justify-between">
                  <span className="font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.12em] text-[var(--cor-texto-fraco)]">
                    Execução
                  </span>
                  <span className="font-[var(--fonte-mono)] text-[17px] font-semibold leading-none tracking-[-0.05em] text-[var(--cor-texto)]">
                    {obra.progresso}
                    <span className="ml-0.5 text-[10px] text-[var(--cor-texto-fraco)]">%</span>
                  </span>
                </div>
                <div className="medidor">
                  <span style={{ width: `${obra.progresso}%` }} />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.1em] text-[var(--cor-texto-fraco)]">
                  <CalendarDays className="h-3 w-3" />
                  {new Date(obra.criado_em).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                </span>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--cor-primaria)]">
                  Abrir <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
