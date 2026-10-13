/** Extrai um parâmetro de rota como string (Express 5 pode retornar string[]). */

import type { Request } from 'express'

export function param(req: Request, nome: string): string {
  const valor = req.params[nome]
  if (Array.isArray(valor)) return valor[0] ?? ''
  return valor ?? ''
}