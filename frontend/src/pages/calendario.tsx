/** Página de calendário: tarefas e ocorrências por data. */

import { useEffect, useState, useCallback } from 'react'
import { api } from '../services/api'
import { formatarData } from '../lib/format'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'

interface Evento {
  id: string
  titulo: string
  data: string
  tipo: 'TAREFA' | 'OCORRENCIA' | 'COMPROMISSO'
  status: string
  obra: { nome: string }
}

export function CalendarioPage({ embutido = false }: { embutido?: boolean }) {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [mes, setMes] = useState(() => new Date())
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const [tarefas, ocorrencias, compromissos] = await Promise.all([
        api.get<{ dados: Array<{ id: string; titulo: string; prazo: string | null; status: string; obra: { nome: string } }> }>('/tarefas?limite=100'),
        api.get<{ dados: Array<{ id: string; titulo: string; data: string; status: string; obra: { nome: string } }> }>('/ocorrencias?limite=100'),
        api.get<{ compromissos: Array<{ id: string; titulo: string; data: string; hora_inicio: string | null; status?: string; obra: { nome: string } }> }>('/compromissos'),
      ])

      const lista: Evento[] = [
        ...tarefas.dados
          .filter((t) => t.prazo)
          .map((t) => ({
            id: `t-${t.id}`,
            titulo: t.titulo,
            data: t.prazo!,
            tipo: 'TAREFA' as const,
            status: t.status,
            obra: t.obra,
          })),
        ...ocorrencias.dados.map((o) => ({
          id: `o-${o.id}`,
          titulo: o.titulo,
          data: o.data,
          tipo: 'OCORRENCIA' as const,
          status: o.status,
          obra: o.obra,
        })),
        ...compromissos.compromissos.map((c) => ({
          id: `c-${c.id}`,
          titulo: c.titulo,
          data: c.data,
          tipo: 'COMPROMISSO' as const,
          status: c.status ?? 'PENDENTE',
          obra: c.obra,
        })),
      ]

      setEventos(lista)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar eventos.')
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => { carregar() }, [carregar])

  const ano = mes.getFullYear()
  const mesNum = mes.getMonth()
  const primeiroDia = new Date(ano, mesNum, 1)
  const ultimoDia = new Date(ano, mesNum + 1, 0)
  const diasNoMes = ultimoDia.getDate()
  const diaInicialSemana = primeiroDia.getDay()

  const eventosDoDia = (dia: number) => {
    const dataStr = `${ano}-${String(mesNum + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
    return eventos.filter((e) => e.data.startsWith(dataStr))
  }

  const nomeMes = mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!embutido && (
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Calendário</h1>
            <p className="text-sm text-[var(--cor-texto-suave)]">Prazos de tarefas e ocorrências</p>
          </div>
        )}
        <div className={`flex items-center gap-2 ${embutido ? 'ml-auto' : ''}`}>
          <button onClick={() => setMes(new Date(ano, mesNum - 1, 1))} className="rounded-[8px] border border-[var(--cor-borda)] p-2 hover:bg-[var(--cor-hover)]">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-28 text-center text-sm font-medium capitalize sm:min-w-40">{nomeMes}</span>
          <button onClick={() => setMes(new Date(ano, mesNum + 1, 1))} className="rounded-[8px] border border-[var(--cor-borda)] p-2 hover:bg-[var(--cor-hover)]">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
          <div className="min-w-[620px]">
          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-[var(--cor-texto-suave)]">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: diaInicialSemana }).map((_, i) => <div key={`v${i}`} />)}
            {Array.from({ length: diasNoMes }).map((_, i) => {
              const dia = i + 1
              const doDia = eventosDoDia(dia)
              const hoje = new Date()
              const ehHoje = hoje.getFullYear() === ano && hoje.getMonth() === mesNum && hoje.getDate() === dia
              return (
                <div
                  key={dia}
                  className={`min-h-20 rounded-[8px] border p-1.5 text-sm ${
                    ehHoje ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria-suave)]' : 'border-[var(--cor-borda)]'
                  }`}
                >
                  <div className={`mb-1 text-xs font-medium ${ehHoje ? 'text-[var(--cor-primaria)]' : ''}`}>{dia}</div>
                  {doDia.slice(0, 2).map((ev) => (
                    <div
                      key={ev.id}
                      className={`mb-0.5 truncate rounded px-1 py-0.5 text-[10px] ${
                        ev.tipo === 'TAREFA' ? 'bg-blue-50 text-blue-700' : ev.tipo === 'OCORRENCIA' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                      }`}
                      title={`${ev.titulo} — ${ev.obra.nome}`}
                    >
                      {ev.titulo}
                    </div>
                  ))}
                  {doDia.length > 2 && <div className="text-[10px] text-[var(--cor-texto-fraco)]">+{doDia.length - 2} mais</div>}
                </div>
              )
            })}
          </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[var(--cor-texto-suave)]">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> Tarefa (prazo)</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> Ocorrência</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Compromisso</span>
      </div>
    </div>
  )
}