/** Único ponto de acesso aos registros de membro de obra. */

import type { ObraMembro, Prisma } from '../generated/prisma/client'
import { prisma } from './prisma'

export class ObraMembroRepository {
  async criar(dados: Prisma.ObraMembroCreateInput): Promise<ObraMembro> {
    return prisma.obraMembro.create({ data: dados })
  }

  async buscar(obraId: string, usuarioId: string): Promise<ObraMembro | null> {
    return prisma.obraMembro.findUnique({
      where: { obra_id_usuario_id: { obra_id: obraId, usuario_id: usuarioId } },
    })
  }

  async listarPorObra(obraId: string): Promise<ObraMembro[]> {
    return prisma.obraMembro.findMany({
      where: { obra_id: obraId },
      include: { usuario: { select: { id: true, nome: true, email: true, profissao: true, papel: true } } },
    })
  }

  async excluir(obraId: string, usuarioId: string): Promise<void> {
    await prisma.obraMembro.delete({
      where: { obra_id_usuario_id: { obra_id: obraId, usuario_id: usuarioId } },
    })
  }
}

export const obraMembroRepository = new ObraMembroRepository()