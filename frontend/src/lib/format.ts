/** Funções de formatação em pt-BR. */

export function formatarMoeda(valor: number | string): string {
  const n = typeof valor === 'string' ? Number(valor) : valor
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)
}

export function formatarData(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' })
}

export function formatarDataHora(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return d.toLocaleString('pt-BR', { timeZone: 'UTC', dateStyle: 'short', timeStyle: 'short' })
}

export function formatarPercentual(valor: number): string {
  return `${valor}%`
}

export function tempoRelativo(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  const agora = new Date()
  const diff = agora.getTime() - d.getTime()
  const minutos = Math.floor(diff / 60000)
  const horas = Math.floor(minutos / 60)
  const dias = Math.floor(horas / 24)

  if (minutos < 1) return 'agora'
  if (minutos < 60) return `há ${minutos}min`
  if (horas < 24) return `há ${horas}h`
  if (dias < 30) return `há ${dias}d`
  return formatarData(d)
}