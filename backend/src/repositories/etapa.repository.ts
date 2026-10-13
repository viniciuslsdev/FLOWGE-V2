/** Único ponto de acesso aos registros de etapa. */

import type { Etapa, Prisma } from '../generated/prisma/client'
import { prisma } from './prisma'

export class EtapaRepository {
  async criar(dados: Prisma.EtapaCreateInput): Promise<Etapa> {
    return prisma.etapa.create({ data: dados })
  }

  async buscarPorId(id: string): Promise<Etapa | null> {
    return prisma.etapa.findUnique({ where: { id } })
  }

  async listarPorObra(obraId: string): Promise<Etapa[]> {
    return prisma.etapa.findMany({
      where: { obra_id: obraId },
      orderBy: { ordem: 'asc' },
    })
  }

  async atualizar(id: string, dados: Prisma.EtapaUpdateInput): Promise<Etapa> {
    return prisma.etapa.update({ where: { id }, data: dados })
  }

  async excluir(id: string): Promise<void> {
    await prisma.etapa.delete({ where: { id } })
  }
}

export const etapaRepository = new EtapaRepository()