/** Único ponto de acesso aos registros de atividade (feed). */

import type { Atividade, Prisma } from '../generated/prisma/client'
import { prisma } from './prisma'

export class AtividadeRepository {
  async criar(dados: Prisma.AtividadeCreateInput): Promise<Atividade> {
    return prisma.atividade.create({ data: dados })
  }

  async listar(filtro: { obraId?: string; limite?: number }): Promise<Atividade[]> {
    const where: Prisma.AtividadeWhereInput = {}
    if (filtro.obraId) where.obra_id = filtro.obraId

    return prisma.atividade.findMany({
      where,
      include: {
        usuario: { select: { id: true, nome: true } },
        obra: { select: { id: true, nome: true } },
      },
      orderBy: { criado_em: 'desc' },
      take: filtro.limite ?? 50,
    })
  }
}

export const atividadeRepository = new AtividadeRepository()