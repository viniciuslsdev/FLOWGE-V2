/** Página de administração (SUPERADMIN). */

import { useEffect, useState, useCallback } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/auth'
import { ROTULOS_PAPEL, ROTULOS_PLANO } from '../lib/constantes'
import { Shield, Users, Building2, ListTodo, AlertTriangle, Wallet } from 'lucide-react'

interface Usuario {
  id: string
  nome: string
  email: string
  profissao: string
  papel: string
  plano: string
  criado_em: string
}

interface Resumo {
  totais: { usuarios: number; obras: number; tarefas: number; ocorrencias: number; lancamentos: number }
  porPapel: Record<string, number>
  porPlano: Record<string, number>
}

export function AdminPage() {
  const { usuario } = useAuth()
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const [r, u] = await Promise.all([
        api.get<Resumo>('/admin/resumo'),
        api.get<{ usuarios: Usuario[] }>(`/admin/usuarios${busca ? `?busca=${encodeURIComponent(busca)}` : ''}`),
      ])
      setResumo(r)
      setUsuarios(u.usuarios)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Sem acesso ou erro ao carregar admin.')
    } finally {
      setCarregando(false)
    }
  }, [busca])

  useEffect(() => { carregar() }, [carregar])

  async function alterarPapel(id: string, papel: string) {
    try {
      await api.patch(`/admin/usuarios/${id}/papel`, { papel })
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao alterar papel.')
    }
  }

  async function alterarPlano(id: string, plano: string) {
    try {
      await api.patch(`/admin/usuarios/${id}/plano`, { plano })
      carregar()
    } catch (err) {
      alert((err as { mensagem?: string }).mensagem ?? 'Erro ao alterar plano.')
    }
  }

  if (usuario?.papel !== 'SUPERADMIN') {
    return (
      <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        Acesso restrito à equipe FlowGE.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Administração</h1>
        <p className="text-sm text-[var(--cor-texto-suave)]">Gestão de usuários, papéis e planos</p>
      </div>

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {resumo && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <Card icon={<Users className="h-4 w-4" />} label="Usuários" valor={resumo.totais.usuarios} />
          <Card icon={<Building2 className="h-4 w-4" />} label="Obras" valor={resumo.totais.obras} />
          <Card icon={<ListTodo className="h-4 w-4" />} label="Tarefas" valor={resumo.totais.tarefas} />
          <Card icon={<AlertTriangle className="h-4 w-4" />} label="Ocorrências" valor={resumo.totais.ocorrencias} />
          <Card icon={<Wallet className="h-4 w-4" />} label="Lançamentos" valor={resumo.totais.lancamentos} />
        </div>
      )}

      <input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar usuário por nome ou e-mail…"
        className="w-full rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]"
      />

      {carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : (
        <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--cor-borda)] text-left text-xs text-[var(--cor-texto-suave)]">
                <th className="px-4 py-2 font-medium">Nome</th>
                <th className="px-4 py-2 font-medium">E-mail</th>
                <th className="px-4 py-2 font-medium">Papel</th>
                <th className="px-4 py-2 font-medium">Plano</th>
                <th className="px-4 py-2 font-medium">Desde</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cor-borda)]">
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{u.nome}</div>
                    <div className="text-xs text-[var(--cor-texto-fraco)]">{u.profissao}</div>
                  </td>
                  <td className="px-4 py-2.5 text-xs">{u.email}</td>
                  <td className="px-4 py-2.5">
                    <select value={u.papel} onChange={(e) => alterarPapel(u.id, e.target.value)} className="rounded-[6px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-2 py-1 text-xs">
                      {Object.entries(ROTULOS_PAPEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <select value={u.plano} onChange={(e) => alterarPlano(u.id, e.target.value)} className="rounded-[6px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-2 py-1 text-xs">
                      {Object.entries(ROTULOS_PLANO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--cor-texto-fraco)]">{new Date(u.criado_em).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Card({ icon, label, valor }: { icon: React.ReactNode; label: string; valor: number }) {
  return (
    <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
      <div className="flex items-center gap-2 text-xs text-[var(--cor-texto-suave)]">{icon} {label}</div>
      <div className="mt-1 text-xl font-semibold">{valor}</div>
    </div>
  )
}
