/** Painel de avisos: pendências em rolagem automática. */

import { BellRing, CalendarClock } from 'lucide-react'

export interface AvisoPendencia {
  id: string
  titulo: string
  obra?: { nome: string }
  prazo: string | null
  prioridade: string
}

const PRIORIDADE_COR: Record<string, string> = {
  URGENTE: 'var(--cor-perigo)',
  ALTA: 'var(--cor-atencao)',
  MEDIA: 'var(--cor-primaria)',
  BAIXA: 'var(--cor-texto-fraco)',
}

function prazoCurto(prazo: string | null): string {
  if (!prazo) return 'Sem prazo'
  const d = new Date(prazo)
  if (Number.isNaN(d.getTime())) return 'Sem prazo'
  return d.toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: 'short' })
}

function estaAtrasada(prazo: string | null): boolean {
  if (!prazo) return false
  const d = new Date(prazo)
  if (Number.isNaN(d.getTime())) return false
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  return d.getTime() < hoje.getTime()
}

export function PainelAvisos({ tarefas }: { tarefas: AvisoPendencia[] }) {
  const lista = tarefas ?? []
  const atrasadas = lista.filter((t) => estaAtrasada(t.prazo)).length

  return (
    <section className="painel flex flex-col overflow-hidden lg:h-[310px]">
      <div className="painel-cabecalho">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-[var(--cor-atencao)]" />
          <h2 className="text-[13px] font-semibold text-[var(--cor-texto)]">Avisos de pendência</h2>
          {lista.length > 0 && <span className="selo ml-1">{lista.length}</span>}
        </div>
        <span className="flex items-center gap-1.5 font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.14em] text-[var(--cor-texto-fraco)]">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--cor-atencao)] opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--cor-atencao)]" />
          </span>
          Ao vivo
        </span>
      </div>

      {lista.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-10 text-center">
          <CalendarClock className="h-5 w-5 text-[var(--cor-texto-fraco)]" />
          <p className="text-[12px] text-[var(--cor-texto-fraco)]">Nenhuma pendência com prazo.</p>
        </div>
      ) : (
        <>
          <div className="avisos-rolagem-area relative min-h-[280px] flex-1 overflow-hidden lg:min-h-0">
            <div
              className="avisos-rolagem"
              style={{ animationDuration: `${Math.max(18, lista.length * 3.5)}s` }}
            >
              {[0, 1].map((copia) => (
                <ul key={copia} aria-hidden={copia === 1} className="divide-y divide-[var(--cor-borda)]">
                  {lista.map((tarefa) => {
                    const atrasada = estaAtrasada(tarefa.prazo)
                    const cor = atrasada ? 'var(--cor-perigo)' : PRIORIDADE_COR[tarefa.prioridade] ?? 'var(--cor-primaria)'
                    return (
                      <li key={`${copia}-${tarefa.id}`} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ background: cor }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12px] font-medium text-[var(--cor-texto)]">
                            {tarefa.titulo}
                          </div>
                          <div className="truncate text-[10px] text-[var(--cor-texto-fraco)]">
                            {tarefa.obra?.nome ?? 'Sem obra'}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 font-[var(--fonte-mono)] text-[9.5px] tabular-nums ${
                            atrasada ? 'text-[var(--cor-perigo)]' : 'text-[var(--cor-texto-suave)]'
                          }`}
                        >
                          {atrasada ? `atrasada · ${prazoCurto(tarefa.prazo)}` : prazoCurto(tarefa.prazo)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              ))}
            </div>
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[var(--cor-superficie)] to-transparent"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[var(--cor-superficie)] to-transparent"
              aria-hidden
            />
          </div>
          <div className="border-t border-[var(--cor-borda)] px-4 py-2.5 sm:px-5">
            <div className="flex items-center justify-between text-[10.5px] text-[var(--cor-texto-suave)]">
              <span>{atrasadas > 0 ? `${atrasadas} fora do prazo` : 'Dentro do prazo'}</span>
              <span className="font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.1em] text-[var(--cor-texto-fraco)]">
                atualiza sozinho
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
