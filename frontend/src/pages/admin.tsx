/** Central administrativa (SUPERADMIN): visão geral, usuários, atividades e sistema. */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  CircleCheck,
  Clock,
  Copy,
  Cpu,
  Database,
  Download,
  Globe2,
  KeyRound,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  RefreshCw,
  Search,
  Server,
  Shield,
  SquareKanban,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  UserX,
  Wallet,
  X,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/auth'
import {
  ROTULOS_PAPEL,
  ROTULOS_PLANO,
  ROTULOS_STATUS_OBRA,
  ROTULOS_STATUS_TAREFA,
} from '../lib/constantes'
import { tempoRelativo } from '../lib/format'

interface UsuarioAdmin {
  id: string
  nome: string
  email: string
  profissao: string
  papel: string
  plano: string
  ativo: boolean
  criado_em: string
  atualizado_em: string
}

interface Resumo {
  totais: {
    usuarios: number
    usuariosAtivos: number
    obras: number
    tarefas: number
    ocorrencias: number
    lancamentos: number
    quadros: number
    cartoes: number
    comentarios: number
    atividades: number
  }
  crescimento: { novos7d: number; novos30d: number }
  porPapel: Record<string, number>
  porPlano: Record<string, number>
  obrasPorStatus: Record<string, number>
  tarefasPorStatus: Record<string, number>
  recentes: UsuarioAdmin[]
}

interface AtividadeAdmin {
  id: string
  descricao: string
  criado_em: string
  usuario: { id: string; nome: string; papel: string }
  obra: { id: string; nome: string }
}

interface Sistema {
  status: string
  banco: { status: string; latencia_ms: number; provedor: string }
  servidor: {
    uptime_s: number
    memoria_mb: number
    node: string
    regiao: string
    ambiente: string
    versao: string
  }
  contagens: { usuarios: number; obras: number; tarefas: number; quadros: number; cartoes: number }
  momento: string
}

type Aba = 'visao' | 'usuarios' | 'atividades' | 'sistema'

const ABAS: Array<{ id: Aba; rotulo: string; icone: ReactNode }> = [
  { id: 'visao', rotulo: 'Visão geral', icone: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'usuarios', rotulo: 'Usuários', icone: <Users className="h-4 w-4" /> },
  { id: 'atividades', rotulo: 'Atividades', icone: <Activity className="h-4 w-4" /> },
  { id: 'sistema', rotulo: 'Sistema', icone: <Server className="h-4 w-4" /> },
]

const CORES_PAPEL: Record<string, string> = {
  SUPERADMIN: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  ADMIN: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  ENGENHEIRO: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  TECNICO: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
}

const CORES_PAPEL_BARRA: Record<string, string> = {
  SUPERADMIN: 'bg-violet-500',
  ADMIN: 'bg-blue-500',
  ENGENHEIRO: 'bg-emerald-500',
  TECNICO: 'bg-amber-500',
}

const CORES_STATUS_OBRA: Record<string, string> = {
  PLANEJAMENTO: 'bg-slate-400',
  EM_ANDAMENTO: 'bg-blue-500',
  CONCLUIDA: 'bg-emerald-500',
  PAUSADA: 'bg-amber-500',
}

const CORES_STATUS_TAREFA: Record<string, string> = {
  A_FAZER: 'bg-slate-400',
  EM_ANDAMENTO: 'bg-blue-500',
  CONCLUIDA: 'bg-emerald-500',
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/)
  return `${partes[0]?.[0] ?? ''}${partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : ''}`.toUpperCase()
}

function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
}

function formatarUptime(segundos: number): string {
  const dias = Math.floor(segundos / 86400)
  const horas = Math.floor((segundos % 86400) / 3600)
  const minutos = Math.floor((segundos % 3600) / 60)
  if (dias > 0) return `${dias}d ${horas}h`
  if (horas > 0) return `${horas}h ${minutos}min`
  return `${minutos}min`
}

function pct(parte: number, total: number): number {
  if (!total) return 0
  return Math.round((parte / total) * 100)
}

export function AdminPage() {
  const { usuario } = useAuth()
  const autorizado = usuario?.papel === 'SUPERADMIN'

  const [aba, setAba] = useState<Aba>('visao')
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([])
  const [atividades, setAtividades] = useState<AtividadeAdmin[]>([])
  const [sistema, setSistema] = useState<Sistema | null>(null)
  const [carregandoResumo, setCarregandoResumo] = useState(true)
  const [carregandoUsuarios, setCarregandoUsuarios] = useState(true)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [senhaTemp, setSenhaTemp] = useState<{ nome: string; senha: string } | null>(null)
  const [copiado, setCopiado] = useState(false)

  const [busca, setBusca] = useState('')
  const [papelFiltro, setPapelFiltro] = useState('')
  const [planoFiltro, setPlanoFiltro] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('')
  const [buscaAplicada, setBuscaAplicada] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setBuscaAplicada(busca.trim()), 300)
    return () => clearTimeout(timer)
  }, [busca])

  const carregarResumo = useCallback(async () => {
    const dados = await api.get<Resumo>('/admin/resumo', { cache: false })
    setResumo(dados)
  }, [])

  const carregarUsuarios = useCallback(async () => {
    const params = new URLSearchParams()
    if (buscaAplicada) params.set('busca', buscaAplicada)
    if (papelFiltro) params.set('papel', papelFiltro)
    if (planoFiltro) params.set('plano', planoFiltro)
    if (statusFiltro) params.set('status', statusFiltro)
    const query = params.toString()
    const dados = await api.get<{ usuarios: UsuarioAdmin[] }>(
      `/admin/usuarios${query ? `?${query}` : ''}`,
      { cache: false },
    )
    setUsuarios(dados.usuarios)
  }, [buscaAplicada, papelFiltro, planoFiltro, statusFiltro])

  const carregarAtividades = useCallback(async () => {
    const dados = await api.get<{ atividades: AtividadeAdmin[] }>('/admin/atividades?limite=60', {
      cache: false,
    })
    setAtividades(dados.atividades)
  }, [])

  const carregarSistema = useCallback(async () => {
    const dados = await api.get<Sistema>('/admin/sistema', { cache: false })
    setSistema(dados)
  }, [])

  const carregarTudo = useCallback(async () => {
    if (!autorizado) return
    setErro('')
    setCarregandoResumo(true)
    setCarregandoUsuarios(true)
    try {
      await Promise.all([
        carregarResumo(),
        carregarUsuarios(),
        aba === 'atividades' ? carregarAtividades() : Promise.resolve(),
        aba === 'sistema' ? carregarSistema() : Promise.resolve(),
      ])
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar o painel administrativo.')
    } finally {
      setCarregandoResumo(false)
      setCarregandoUsuarios(false)
    }
  }, [autorizado, aba, carregarResumo, carregarUsuarios, carregarAtividades, carregarSistema])

  useEffect(() => {
    if (!autorizado) return
    setCarregandoResumo(true)
    carregarResumo()
      .catch((err) =>
        setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar o painel.'),
      )
      .finally(() => setCarregandoResumo(false))
  }, [autorizado, carregarResumo])

  useEffect(() => {
    if (!autorizado) return
    setCarregandoUsuarios(true)
    carregarUsuarios()
      .catch((err) =>
        setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar usuários.'),
      )
      .finally(() => setCarregandoUsuarios(false))
  }, [autorizado, carregarUsuarios])

  useEffect(() => {
    if (!autorizado) return
    if (aba === 'atividades' && atividades.length === 0) {
      carregarAtividades().catch(() => setErro('Erro ao carregar atividades.'))
    }
    if (aba === 'sistema' && !sistema) {
      carregarSistema().catch(() => setErro('Erro ao carregar dados do sistema.'))
    }
  }, [aba, autorizado, atividades.length, sistema, carregarAtividades, carregarSistema])

  const notificar = (texto: string) => {
    setAviso(texto)
    setErro('')
    window.setTimeout(() => setAviso(''), 4000)
  }

  async function executar(acao: () => Promise<void>, sucesso: string) {
    try {
      await acao()
      notificar(sucesso)
      await Promise.all([carregarUsuarios(), carregarResumo()])
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Não foi possível concluir a ação.')
      setAviso('')
    }
  }

  function alterarPapel(u: UsuarioAdmin, papel: string) {
    void executar(
      async () => {
        await api.patch(`/admin/usuarios/${u.id}/papel`, { papel })
      },
      `Papel de ${u.nome} atualizado para ${ROTULOS_PAPEL[papel]}.`,
    )
  }

  function alterarPlano(u: UsuarioAdmin, plano: string) {
    void executar(
      async () => {
        await api.patch(`/admin/usuarios/${u.id}/plano`, { plano })
      },
      `Plano de ${u.nome} atualizado para ${ROTULOS_PLANO[plano]}.`,
    )
  }

  function alternarStatus(u: UsuarioAdmin) {
    void executar(
      async () => {
        await api.patch(`/admin/usuarios/${u.id}/status`, { ativo: !u.ativo })
      },
      `${u.nome} foi ${u.ativo ? 'desativado' : 'reativado'}.`,
    )
  }

  function excluir(u: UsuarioAdmin) {
    const confirmado = window.confirm(
      `Excluir definitivamente a conta de ${u.nome}? Esta ação não pode ser desfeita.`,
    )
    if (!confirmado) return
    void executar(
      async () => {
        await api.delete(`/admin/usuarios/${u.id}`)
      },
      `Conta de ${u.nome} excluída.`,
    )
  }

  async function resetarSenha(u: UsuarioAdmin) {
    try {
      const { senha_temporaria } = await api.post<{ senha_temporaria: string }>(
        `/admin/usuarios/${u.id}/senha`,
      )
      setCopiado(false)
      setSenhaTemp({ nome: u.nome, senha: senha_temporaria })
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao redefinir a senha.')
    }
  }

  function exportarCsv() {
    const linhas = [
      ['nome', 'email', 'profissao', 'papel', 'plano', 'status', 'criado_em'],
      ...usuarios.map((u) => [
        u.nome,
        u.email,
        u.profissao,
        u.papel,
        u.plano,
        u.ativo ? 'ativo' : 'inativo',
        u.criado_em,
      ]),
    ]
    const csv = linhas
      .map((linha) => linha.map((campo) => `"${String(campo).replaceAll('"', '""')}"`).join(','))
      .join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `flowge-usuarios-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const totaisUsuarios = useMemo(() => {
    if (!resumo) return 0
    return Object.values(resumo.porPapel).reduce((soma, valor) => soma + valor, 0)
  }, [resumo])

  if (!autorizado) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-6 py-16 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--cor-perigo-suave)] text-[var(--cor-perigo)]">
          <Shield className="h-7 w-7" />
        </div>
        <h1 className="text-lg font-semibold">Acesso restrito</h1>
        <p className="mt-1 max-w-sm text-sm text-[var(--cor-texto-suave)]">
          Esta área é exclusiva da equipe mantenedora do FlowGE.
        </p>
        <a
          href="/dashboard"
          className="mt-5 inline-flex items-center gap-2 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white no-underline hover:bg-[var(--cor-primaria-forte)]"
        >
          Voltar ao dashboard
        </a>
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="relative overflow-hidden rounded-[16px] border border-[var(--cor-sidebar-borda)] bg-[var(--cor-sidebar)] p-5 text-white shadow-[var(--sombra-2)] sm:p-7">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
          aria-hidden
        />
        <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full border border-white/10" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 right-28 h-44 w-44 rounded-full border border-dashed border-white/10" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[var(--cor-primaria)] shadow-[0_10px_24px_-14px_rgba(23,71,199,0.9)]">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-[var(--fonte-titulo)] text-xl font-semibold tracking-[-0.03em] sm:text-2xl">Central de comando</h1>
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 font-[var(--fonte-mono)] text-[9px] font-semibold uppercase tracking-[0.1em] text-white/70">
                  Super Admin
                </span>
              </div>
              <p className="mt-1 text-sm text-white/60">
                Controle usuários, planos, atividades e a saúde da plataforma.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-white/75">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--cor-acento)] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--cor-acento)]" />
              </span>
              {sistema?.status === 'degradado' ? 'Sistema degradado' : 'Sistema operacional'}
            </span>
            <button
              type="button"
              onClick={() => void carregarTudo()}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-white/80 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${carregandoResumo || carregandoUsuarios ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>
        </div>
      </section>

      <nav className="grid grid-cols-2 gap-1 painel p-1 sm:flex">
        {ABAS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setAba(item.id)}
            className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] px-2 py-2 text-xs font-medium transition-colors sm:flex-none sm:gap-2 sm:px-3 sm:text-sm ${
              aba === item.id
                ? 'bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]'
                : 'text-[var(--cor-texto-suave)] hover:bg-[var(--cor-hover)] hover:text-[var(--cor-texto)]'
            }`}
          >
            <span className="hidden sm:block">{item.icone}</span>
            {item.rotulo}
          </button>
        ))}
      </nav>

      {erro && (
        <div className="flex items-start justify-between gap-3 aviso aviso-erro">
          <span>{erro}</span>
          <button type="button" onClick={() => setErro('')} aria-label="Fechar aviso">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {aviso && (
        <div className="flex items-start gap-2 aviso aviso-sucesso">
          <Check className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{aviso}</span>
        </div>
      )}

      {aba === 'visao' && (
        <VisaoGeral
          resumo={resumo}
          carregando={carregandoResumo}
          totalUsuarios={totaisUsuarios}
          onIrParaUsuarios={() => setAba('usuarios')}
          onIrParaAtividades={() => setAba('atividades')}
          onIrParaSistema={() => setAba('sistema')}
        />
      )}

      {aba === 'usuarios' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Usuários</h2>
              <p className="text-sm text-[var(--cor-texto-suave)]">
                {usuarios.length} conta(s) encontrada(s)
                {resumo ? ` · ${resumo.totais.usuariosAtivos} ativa(s)` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={exportarCsv}
              className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]"
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cor-texto-fraco)]" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome ou e-mail…"
                className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] py-2 pl-10 pr-3 text-sm outline-none focus:border-[var(--cor-primaria)]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={papelFiltro}
                onChange={(e) => setPapelFiltro(e.target.value)}
                aria-label="Filtrar por papel"
                className="min-w-0 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-2 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]"
              >
                <option value="">Papéis</option>
                {Object.entries(ROTULOS_PAPEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <select
                value={planoFiltro}
                onChange={(e) => setPlanoFiltro(e.target.value)}
                aria-label="Filtrar por plano"
                className="min-w-0 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-2 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]"
              >
                <option value="">Planos</option>
                {Object.entries(ROTULOS_PLANO).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <select
                value={statusFiltro}
                onChange={(e) => setStatusFiltro(e.target.value)}
                aria-label="Filtrar por status"
                className="min-w-0 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-2 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]"
              >
                <option value="">Status</option>
                <option value="ativo">Ativos</option>
                <option value="inativo">Inativos</option>
              </select>
            </div>
          </div>

          {carregandoUsuarios ? (
            <div className="py-12 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
          ) : usuarios.length === 0 ? (
            <div className="painel-plano border-dashed py-12 text-center text-sm text-[var(--cor-texto-suave)]">
              Nenhum usuário encontrado com esses filtros.
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto painel md:block">
                <table className="w-full min-w-[900px] text-sm">
                  <thead>
                    <tr className="border-b border-[var(--cor-borda)] text-left text-xs text-[var(--cor-texto-suave)]">
                      <th className="px-4 py-3 font-medium">Usuário</th>
                      <th className="px-4 py-3 font-medium">Papel</th>
                      <th className="px-4 py-3 font-medium">Plano</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Desde</th>
                      <th className="px-4 py-3 text-right font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cor-borda)]">
                    {usuarios.map((u) => (
                      <tr key={u.id} className={u.ativo ? '' : 'opacity-60'}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar nome={u.nome} />
                            <div className="min-w-0">
                              <div className="truncate font-medium">{u.nome}</div>
                              <div className="truncate text-xs text-[var(--cor-texto-fraco)]">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.papel}
                            onChange={(e) => alterarPapel(u, e.target.value)}
                            disabled={u.id === usuario?.id}
                            className="rounded-[6px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-2 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {Object.entries(ROTULOS_PAPEL).map(([k, v]) => (
                              <option key={k} value={k}>{v}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.plano}
                            onChange={(e) => alterarPlano(u, e.target.value)}
                            className="rounded-[6px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-2 py-1 text-xs"
                          >
                            {Object.entries(ROTULOS_PLANO).map(([k, v]) => (
                              <option key={k} value={k}>{v}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <BotaoStatus ativo={u.ativo} onClick={() => alternarStatus(u)} />
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--cor-texto-fraco)]">
                          {formatarData(u.criado_em)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => void resetarSenha(u)}
                              title="Redefinir senha"
                              className="rounded-[6px] p-2 text-[var(--cor-texto-suave)] hover:bg-[var(--cor-primaria-suave)] hover:text-[var(--cor-primaria)]"
                            >
                              <KeyRound className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => excluir(u)}
                              disabled={u.id === usuario?.id}
                              title="Excluir conta"
                              className="rounded-[6px] p-2 text-[var(--cor-texto-suave)] hover:bg-[var(--cor-perigo-suave)] hover:text-[var(--cor-perigo)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 md:hidden">
                {usuarios.map((u) => (
                  <div
                    key={u.id}
                    className={`painel p-4 ${
                      u.ativo ? '' : 'opacity-70'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Avatar nome={u.nome} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{u.nome}</div>
                        <div className="truncate text-xs text-[var(--cor-texto-fraco)]">{u.email}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${CORES_PAPEL[u.papel] ?? ''}`}>
                            {ROTULOS_PAPEL[u.papel] ?? u.papel}
                          </span>
                          <span className="rounded-full bg-[var(--cor-fundo)] px-2 py-0.5 text-[11px] font-medium text-[var(--cor-texto-suave)]">
                            {ROTULOS_PLANO[u.plano] ?? u.plano}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${u.ativo ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'}`}>
                            {u.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <select
                        value={u.papel}
                        onChange={(e) => alterarPapel(u, e.target.value)}
                        disabled={u.id === usuario?.id}
                        aria-label={`Papel de ${u.nome}`}
                        className="campo disabled:opacity-60"
                      >
                        {Object.entries(ROTULOS_PAPEL).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                      <select
                        value={u.plano}
                        onChange={(e) => alterarPlano(u, e.target.value)}
                        aria-label={`Plano de ${u.nome}`}
                        className="campo"
                      >
                        {Object.entries(ROTULOS_PLANO).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => alternarStatus(u)}
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-[8px] border px-3 py-2 text-xs font-medium ${
                          u.ativo
                            ? 'border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/10'
                        }`}
                      >
                        {u.ativo ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                        {u.ativo ? 'Desativar' : 'Reativar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void resetarSenha(u)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--cor-borda)] px-3 py-2 text-xs font-medium hover:bg-[var(--cor-hover)]"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Nova senha
                      </button>
                      <button
                        type="button"
                        onClick={() => excluir(u)}
                        disabled={u.id === usuario?.id}
                        className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40 dark:border-red-500/30 dark:hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Excluir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {aba === 'atividades' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Atividades recentes</h2>
              <p className="text-sm text-[var(--cor-texto-suave)]">
                Últimos movimentos registrados em toda a plataforma.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void carregarAtividades()}
              className="inline-flex shrink-0 items-center gap-2 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Atualizar</span>
            </button>
          </div>

          {atividades.length === 0 ? (
            <div className="painel-plano border-dashed py-12 text-center text-sm text-[var(--cor-texto-suave)]">
              Nenhuma atividade registrada ainda.
            </div>
          ) : (
            <ol className="space-y-2">
              {atividades.map((a) => (
                <li
                  key={a.id}
                  className="flex items-start gap-3 painel p-4"
                >
                  <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${CORES_PAPEL[a.usuario.papel] ?? 'bg-[var(--cor-fundo)]'}`}>
                    {iniciais(a.usuario.nome)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{a.descricao}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--cor-texto-fraco)]">
                      <span className="font-medium text-[var(--cor-texto-suave)]">{a.usuario.nome}</span>
                      <span>·</span>
                      <a href={`/obras/${a.obra.id}`} className="no-underline hover:text-[var(--cor-primaria)]">
                        {a.obra.nome}
                      </a>
                      <span>·</span>
                      <span>{tempoRelativo(a.criado_em)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {aba === 'sistema' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Saúde do sistema</h2>
              <p className="text-sm text-[var(--cor-texto-suave)]">
                Monitoramento da API, banco de dados e infraestrutura.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void carregarSistema()}
              className="inline-flex shrink-0 items-center gap-2 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Atualizar</span>
            </button>
          </div>

          {!sistema ? (
            <div className="py-12 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
          ) : (
            <>
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        <CircleCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold capitalize">{sistema.status}</div>
                        <div className="text-xs text-[var(--cor-texto-suave)]">{sistema.banco.provedor}</div>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      {sistema.banco.latencia_ms} ms
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Metrica rotulo="Uptime" valor={formatarUptime(sistema.servidor.uptime_s)} />
                    <Metrica rotulo="Memória" valor={`${sistema.servidor.memoria_mb} MB`} />
                    <Metrica rotulo="Região" valor={sistema.servidor.regiao} />
                    <Metrica rotulo="Ambiente" valor={sistema.servidor.ambiente} />
                  </div>
                </div>

                <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Database className="h-4 w-4 text-[var(--cor-primaria)]" />
                    Banco de dados
                  </div>
                  <div className="space-y-2 text-sm">
                    <Linha rotulo="Status" valor={sistema.banco.status} />
                    <Linha rotulo="Latência" valor={`${sistema.banco.latencia_ms} ms`} />
                    <Linha rotulo="Provedor" valor={sistema.banco.provedor} />
                  </div>
                </div>

                <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Cpu className="h-4 w-4 text-[var(--cor-primaria)]" />
                    Servidor
                  </div>
                  <div className="space-y-2 text-sm">
                    <Linha rotulo="Node.js" valor={sistema.servidor.node} />
                    <Linha rotulo="Versão" valor={sistema.servidor.versao} />
                    <Linha rotulo="Plataforma" valor={sistema.servidor.regiao} />
                  </div>
                </div>

                <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Globe2 className="h-4 w-4 text-[var(--cor-primaria)]" />
                    Dados armazenados
                  </div>
                  <div className="space-y-2 text-sm">
                    <Linha rotulo="Usuários" valor={String(sistema.contagens.usuarios)} />
                    <Linha rotulo="Obras" valor={String(sistema.contagens.obras)} />
                    <Linha rotulo="Tarefas" valor={String(sistema.contagens.tarefas)} />
                    <Linha rotulo="Quadros" valor={String(sistema.contagens.quadros)} />
                    <Linha rotulo="Cartões" valor={String(sistema.contagens.cartoes)} />
                  </div>
                </div>

                <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Clock className="h-4 w-4 text-[var(--cor-primaria)]" />
                    Última verificação
                  </div>
                  <p className="text-sm text-[var(--cor-texto-suave)]">
                    {new Date(sistema.momento).toLocaleString('pt-BR')}
                  </p>
                  <p className="mt-2 text-xs text-[var(--cor-texto-fraco)]">
                    Os indicadores são coletados em tempo real a cada atualização.
                  </p>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {senhaTemp && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
          onClick={() => setSenhaTemp(null)}
          role="presentation"
        >
          <div
            className="w-full rounded-t-[16px] bg-[var(--cor-superficie)] p-5 shadow-2xl sm:max-w-md sm:rounded-[16px]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-senha-temp"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="titulo-senha-temp" className="text-base font-semibold">Senha temporária</h2>
                  <p className="text-xs text-[var(--cor-texto-suave)]">{senhaTemp.nome}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSenhaTemp(null)}
                className="rounded-[6px] p-1.5 text-[var(--cor-texto-suave)] hover:bg-[var(--cor-hover)]"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-3">
              <code className="min-w-0 flex-1 break-all text-sm font-semibold">{senhaTemp.senha}</code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(senhaTemp.senha).then(() => {
                    setCopiado(true)
                    window.setTimeout(() => setCopiado(false), 2000)
                  })
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[var(--cor-primaria)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--cor-primaria-forte)]"
              >
                {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiado ? 'Copiado' : 'Copiar'}
              </button>
            </div>

            <p className="mt-3 text-xs text-[var(--cor-texto-suave)]">
              Compartilhe com o usuário por um canal seguro. Por segurança, esta senha não será
              exibida novamente. Peça para alterá-la após o primeiro acesso.
            </p>

            <button
              type="button"
              onClick={() => setSenhaTemp(null)}
              className="mt-4 w-full rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]"
            >
              Concluir
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function VisaoGeral({
  resumo,
  carregando,
  totalUsuarios,
  onIrParaUsuarios,
  onIrParaAtividades,
  onIrParaSistema,
}: {
  resumo: Resumo | null
  carregando: boolean
  totalUsuarios: number
  onIrParaUsuarios: () => void
  onIrParaAtividades: () => void
  onIrParaSistema: () => void
}) {
  if (carregando && !resumo) {
    return <div className="py-16 text-center text-sm text-[var(--cor-texto-suave)]">Carregando indicadores…</div>
  }
  if (!resumo) return null

  const t = resumo.totais

  return (
    <section className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <CardStat
          rotulo="Usuários"
          valor={t.usuarios}
          detalhe={`${t.usuariosAtivos} ativos · +${resumo.crescimento.novos7d} em 7d`}
          icone={<Users className="h-4 w-4" />}
          cor="bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
        />
        <CardStat
          rotulo="Obras"
          valor={t.obras}
          detalhe="Portfólio total"
          icone={<Building2 className="h-4 w-4" />}
          cor="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
        />
        <CardStat
          rotulo="Tarefas"
          valor={t.tarefas}
          detalhe={`${resumo.tarefasPorStatus.CONCLUIDA ?? 0} concluídas`}
          icone={<ListTodo className="h-4 w-4" />}
          cor="bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
        />
        <CardStat
          rotulo="Quadros"
          valor={t.quadros}
          detalhe={`${t.cartoes} cartões`}
          icone={<SquareKanban className="h-4 w-4" />}
          cor="bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
        />
        <CardStat
          rotulo="Ocorrências"
          valor={t.ocorrencias}
          detalhe="Registradas"
          icone={<AlertTriangle className="h-4 w-4" />}
          cor="bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
        />
        <CardStat
          rotulo="Lançamentos"
          valor={t.lancamentos}
          detalhe="Financeiro"
          icone={<Wallet className="h-4 w-4" />}
          cor="bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Users className="h-4 w-4 text-[var(--cor-primaria)]" />
              Distribuição de usuários
            </div>
            <span className="text-xs text-[var(--cor-texto-fraco)]">{totalUsuarios} contas</span>
          </div>

          <div className="space-y-3">
            {Object.entries(ROTULOS_PAPEL).map(([chave, rotulo]) => {
              const valor = resumo.porPapel[chave] ?? 0
              return (
                <Barra
                  key={chave}
                  rotulo={rotulo}
                  valor={valor}
                  percentual={pct(valor, totalUsuarios)}
                  cor={CORES_PAPEL_BARRA[chave]}
                />
              )
            })}
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-[var(--cor-borda)] pt-4 text-xs text-[var(--cor-texto-suave)]">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              +{resumo.crescimento.novos7d} novos em 7 dias · +{resumo.crescimento.novos30d} em 30 dias
            </span>
          </div>
        </div>

        <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4 text-[var(--cor-primaria)]" />
            Operação
          </div>

          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--cor-texto-fraco)]">
            Obras por status
          </div>
          <div className="mb-5 space-y-2.5">
            {Object.entries(ROTULOS_STATUS_OBRA).map(([chave, rotulo]) => {
              const valor = resumo.obrasPorStatus[chave] ?? 0
              return (
                <Barra
                  key={chave}
                  rotulo={rotulo}
                  valor={valor}
                  percentual={pct(valor, t.obras)}
                  cor={CORES_STATUS_OBRA[chave]}
                />
              )
            })}
          </div>

          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--cor-texto-fraco)]">
            Tarefas por status
          </div>
          <div className="space-y-2.5">
            {Object.entries(ROTULOS_STATUS_TAREFA).map(([chave, rotulo]) => {
              const valor = resumo.tarefasPorStatus[chave] ?? 0
              return (
                <Barra
                  key={chave}
                  rotulo={rotulo}
                  valor={valor}
                  percentual={pct(valor, t.tarefas)}
                  cor={CORES_STATUS_TAREFA[chave]}
                />
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <UserCheck className="h-4 w-4 text-[var(--cor-primaria)]" />
              Contas recentes
            </div>
            <button
              type="button"
              onClick={onIrParaUsuarios}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cor-primaria)] hover:underline"
            >
              Gerenciar
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <ul className="divide-y divide-[var(--cor-borda)]">
            {resumo.recentes.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-2.5">
                <Avatar nome={u.nome} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{u.nome}</div>
                  <div className="truncate text-xs text-[var(--cor-texto-fraco)]">{u.email}</div>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${CORES_PAPEL[u.papel] ?? ''}`}>
                  {ROTULOS_PAPEL[u.papel] ?? u.papel}
                </span>
                <span className="hidden shrink-0 text-xs text-[var(--cor-texto-fraco)] sm:block">
                  {formatarData(u.criado_em)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[14px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <MessageSquare className="h-4 w-4 text-[var(--cor-primaria)]" />
            Atalhos
          </div>
          <div className="space-y-2">
            <Atalho
              icone={<Users className="h-4 w-4" />}
              titulo="Gerenciar usuários"
              descricao="Papéis, planos e acesso"
              onClick={onIrParaUsuarios}
            />
            <Atalho
              icone={<Activity className="h-4 w-4" />}
              titulo="Ver atividades"
              descricao="Movimentações recentes"
              onClick={onIrParaAtividades}
            />
            <Atalho
              icone={<Server className="h-4 w-4" />}
              titulo="Saúde do sistema"
              descricao="API, banco e infraestrutura"
              onClick={onIrParaSistema}
            />
          </div>

          <div className="mt-4 rounded-[10px] bg-[var(--cor-fundo)] px-3 py-2.5 text-xs text-[var(--cor-texto-suave)]">
            <span className="font-semibold text-[var(--cor-texto)]">{t.comentarios}</span> comentários e{' '}
            <span className="font-semibold text-[var(--cor-texto)]">{t.atividades}</span> atividades
            registradas.
          </div>
        </div>
      </div>
    </section>
  )
}

function CardStat({
  rotulo,
  valor,
  detalhe,
  icone,
  cor,
}: {
  rotulo: string
  valor: number
  detalhe: string
  icone: ReactNode
  cor: string
}) {
  return (
    <div className="painel p-3.5 sm:p-4">
      <div className={`mb-3 flex h-8 w-8 items-center justify-center rounded-[8px] ${cor}`}>{icone}</div>
      <div className="text-2xl font-semibold leading-none">{valor}</div>
      <div className="mt-1.5 text-xs font-medium">{rotulo}</div>
      <div className="mt-0.5 truncate text-[11px] text-[var(--cor-texto-fraco)]">{detalhe}</div>
    </div>
  )
}

function Barra({
  rotulo,
  valor,
  percentual,
  cor,
}: {
  rotulo: string
  valor: number
  percentual: number
  cor?: string
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3 text-xs">
        <span className="text-[var(--cor-texto-suave)]">{rotulo}</span>
        <span className="font-medium">
          {valor} <span className="text-[var(--cor-texto-fraco)]">({percentual}%)</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--cor-fundo)]">
        <div
          className={`h-full rounded-full ${cor ?? 'bg-[var(--cor-primaria)]'}`}
          style={{ width: `${percentual}%` }}
        />
      </div>
    </div>
  )
}

function Metrica({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-[10px] bg-[var(--cor-fundo)] px-3 py-2">
      <div className="text-[11px] text-[var(--cor-texto-fraco)]">{rotulo}</div>
      <div className="truncate text-sm font-semibold">{valor}</div>
    </div>
  )
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[var(--cor-texto-suave)]">{rotulo}</span>
      <span className="truncate font-medium">{valor}</span>
    </div>
  )
}

function Atalho({
  icone,
  titulo,
  descricao,
  onClick,
}: {
  icone: ReactNode
  titulo: string
  descricao: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-[10px] border border-[var(--cor-borda)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--cor-hover)]"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]">
        {icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{titulo}</span>
        <span className="block truncate text-xs text-[var(--cor-texto-fraco)]">{descricao}</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--cor-texto-fraco)]" />
    </button>
  )
}

function Avatar({ nome }: { nome: string }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cor-primaria-suave)] text-xs font-semibold text-[var(--cor-primaria)]">
      {iniciais(nome)}
    </span>
  )
}

function BotaoStatus({ ativo, onClick }: { ativo: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="switch"
      aria-checked={ativo}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
        ativo
          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-500/15 dark:text-red-300'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ativo ? 'bg-emerald-500' : 'bg-red-500'}`} />
      {ativo ? 'Ativo' : 'Inativo'}
    </button>
  )
}
