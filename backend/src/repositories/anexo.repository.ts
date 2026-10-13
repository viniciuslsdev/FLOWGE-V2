/** Único ponto de acesso aos registros de anexo. */

import type { Anexo, Prisma } from '../generated/prisma/client'
import { prisma } from './prisma'

export class AnexoRepository {
  async criar(dados: Prisma.AnexoCreateInput): Promise<Anexo> {
    return prisma.anexo.create({ data: dados })
  }

  async buscarPorId(id: string): Promise<Anexo | null> {
    return prisma.anexo.findUnique({ where: { id } })
  }

  async listarPorOcorrencia(ocorrenciaId: string): Promise<Anexo[]> {
    return prisma.anexo.findMany({ where: { ocorrencia_id: ocorrenciaId } })
  }

  async excluir(id: string): Promise<void> {
    await prisma.anexo.delete({ where: { id } })
  }
}

export const anexoRepository = new AnexoRepository()