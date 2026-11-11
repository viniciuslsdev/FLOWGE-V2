/** Painel de urgências: pendências em rolagem automática dentro do hero. */

import { Siren, Clock3 } from 'lucide-react'

export interface PendenciaUrgente {
  id: string
  titulo: string
  prazo: string | null
  prioridade: string
  obra?: { nome: string }
}

const PRIORIDADE_COR: Record<string, string> = {
  URGENTE: 'var(--cor-perigo)',
  ALTA: 'var(--cor-atencao)',
  MEDIA: 'var(--cor-primaria)',
  BAIXA: 'var(--cor-texto-fraco)',
}

function dataCurta(prazo: string | null): string {
  if (!prazo) return 'Sem prazo'
  const d = new Date(prazo)
  if (Number.isNaN(d.getTime())) return 'Sem prazo'
  return d.toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: 'short' })
}

function atrasada(prazo: string | null): boolean {
  if (!prazo) return false
  const d = new Date(prazo)
  if (Number.isNaN(d.getTime())) return false
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  return d.getTime() < hoje.getTime()
}

/** Ordena por urgência: fora do prazo, depois prioridade, depois prazo mais próximo. */
export function ordenarUrgencias<T extends PendenciaUrgente>(lista: T[]): T[] {
  const peso = { URGENTE: 0, ALTA: 1, MEDIA: 2, BAIXA: 3 }
  return [...lista].sort((a, b) => {
    const atraso = Number(atrasada(b.prazo)) - Number(atrasada(a.prazo))
    if (atraso !== 0) return atraso
    const prio = (peso[a.prioridade as keyof typeof peso] ?? 3) - (peso[b.prioridade as keyof typeof peso] ?? 3)
    if (prio !== 0) return prio
    const prazoA = a.prazo ? new Date(a.prazo).getTime() : Number.MAX_SAFE_INTEGER
    const prazoB = b.prazo ? new Date(b.prazo).getTime() : Number.MAX_SAFE_INTEGER
    return prazoA - prazoB
  })
}

export function PainelUrgencias({ pendencias }: { pendencias: PendenciaUrgente[] }) {
  const lista = ordenarUrgencias(pendencias)
  const foraDoPrazo = lista.filter((p) => atrasada(p.prazo)).length

  return (
    <div className="relative flex h-[268px] flex-col overflow-hidden rounded-[14px] border border-white/12 bg-white/[0.04] lg:h-[300px]">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Siren className="h-3.5 w-3.5 text-[var(--cor-atencao)]" />
          <span className="font-[var(--fonte-mono)] text-[9px] uppercase tracking-[0.18em] text-white/70">
            Pendências urgentes
          </span>
          {lista.length > 0 && (
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-[var(--fonte-mono)] text-[8.5px] text-white/80">
              {lista.length}
            </span>
          )}
        </div>
        <span className="flex items-center gap-1.5 font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.12em] text-white/45">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--cor-atencao)] opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--cor-atencao)]" />
          </span>
          ao vivo
        </span>
      </div>

      {lista.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-8 text-center">
          <Clock3 className="h-4 w-4 text-white/35" />
          <p className="text-[11.5px] text-white/45">Nenhuma pendência com prazo em aberto.</p>
        </div>
      ) : (
        <>
          <div className="avisos-rolagem-area relative min-h-0 flex-1 overflow-hidden">
            <div
              className="avisos-rolagem"
              style={{ animationDuration: `${Math.max(20, lista.length * 4)}s` }}
            >
              {[0, 1].map((copia) => (
                <ul key={copia} aria-hidden={copia === 1} className="divide-y divide-white/8">
                  {lista.map((item) => {
                    const fora = atrasada(item.prazo)
                    const cor = fora
                      ? 'var(--cor-perigo)'
                      : PRIORIDADE_COR[item.prioridade] ?? 'var(--cor-primaria)'
                    return (
                      <li key={`${copia}-${item.id}`} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: cor }} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12px] font-medium text-white/90">{item.titulo}</div>
                          <div className="truncate text-[10px] text-white/45">{item.obra?.nome ?? 'Sem obra'}</div>
                        </div>
                        <span
                          className={`shrink-0 font-[var(--fonte-mono)] text-[9px] tabular-nums ${
                            fora ? 'text-[var(--cor-perigo)]' : 'text-white/55'
                          }`}
                        >
                          {fora ? `atrasada · ${dataCurta(item.prazo)}` : dataCurta(item.prazo)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              ))}
            </div>
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[var(--cor-sidebar)] to-transparent"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[var(--cor-sidebar)] to-transparent"
              aria-hidden
            />
          </div>
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-2">
            <span className="text-[10.5px] text-white/55">
              {foraDoPrazo > 0 ? `${foraDoPrazo} fora do prazo` : 'Tudo dentro do prazo'}
            </span>
            <span className="font-[var(--fonte-mono)] text-[8.5px] uppercase tracking-[0.12em] text-white/35">
              atualiza sozinho
            </span>
          </div>
        </>
      )}
    </div>
  )
}
