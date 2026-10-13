/** Gerenciamento de tema claro/escuro. */

const CHAVE_TEMA = 'flowge.tema'

export type Tema = 'claro' | 'escuro'

export function obterTema(): Tema {
  if (typeof window === 'undefined') return 'claro'
  const salvo = window.localStorage.getItem(CHAVE_TEMA)
  return salvo === 'escuro' ? 'escuro' : 'claro'
}

export function aplicarTema(tema: Tema): void {
  if (typeof window === 'undefined') return
  const html = document.documentElement
  if (tema === 'escuro') html.classList.add('dark')
  else html.classList.remove('dark')
  window.localStorage.setItem(CHAVE_TEMA, tema)
}

export function alternarTema(): Tema {
  const atual = obterTema()
  const novo: Tema = atual === 'escuro' ? 'claro' : 'escuro'
  aplicarTema(novo)
  return novo
}

export function inicializarTema(): void {
  aplicarTema(obterTema())
}
