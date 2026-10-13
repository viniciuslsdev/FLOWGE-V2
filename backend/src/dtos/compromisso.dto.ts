import { z } from 'zod'

export const criarCompromissoSchema = z.object({
  obra_id: z.string().uuid(),
  titulo: z.string().trim().min(2).max(200),
  descricao: z.string().trim().max(2000).optional(),
  data: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida.'),
  hora_inicio: z.string().optional(),
  hora_fim: z.string().optional(),
})
export type CriarCompromissoInput = z.infer<typeof criarCompromissoSchema>
export const atualizarCompromissoSchema = criarCompromissoSchema.partial()
