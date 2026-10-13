/** Único ponto de acesso aos registros de obra. */

import type { Obra, Prisma } from '../generated/prisma/client'
import { prisma } from './prisma'

export interface FiltroObra {
  busca?: string
  status?: string
}

export class ObraRepository {
  async criar(dados: Prisma.ObraCreateInput): Promise<Obra> {
    return prisma.obra.create({ data: dados })
  }

  async buscarPorId(id: string): Promise<Obra | null> {
    return prisma.obra.findUnique({ where: { id } })
  }

  async listarPorUsuario(usuarioId: string, filtro: FiltroObra = {}): Promise<Obra[]> {
    const condicoes: Prisma.ObraWhereInput[] = [
      { dono_id: usuarioId },
      { membros: { some: { usuario_id: usuarioId } } },
    ]

    if (filtro.busca) {
      condicoes.push({
        OR: [
          { nome: { contains: filtro.busca, mode: 'insensitive' } },
          { cliente: { contains: filtro.busca, mode: 'insensitive' } },
          { cidade: { contains: filtro.busca, mode: 'insensitive' } },
        ],
      })
    }

    if (filtro.status) {
      condicoes.push({ status: filtro.status as never })
    }

    return prisma.obra.findMany({
      where: { AND: condicoes },
      orderBy: { criado_em: 'desc' },
    })
  }

  async listarTodas(filtro: FiltroObra = {}): Promise<Obra[]> {
    const where: Prisma.ObraWhereInput = {}

    if (filtro.busca) {
      where.OR = [
        { nome: { contains: filtro.busca, mode: 'insensitive' } },
        { cliente: { contains: filtro.busca, mode: 'insensitive' } },
      ]
    }

    if (filtro.status) where.status = filtro.status as never

    return prisma.obra.findMany({ where, orderBy: { criado_em: 'desc' } })
  }

  async atualizar(id: string, dados: Prisma.ObraUpdateInput): Promise<Obra> {
    return prisma.obra.update({ where: { id }, data: dados })
  }

  async excluir(id: string): Promise<void> {
    await prisma.obra.delete({ where: { id } })
  }

  async contarObraMembros(obraId: string): Promise<number> {
    return prisma.obraMembro.count({ where: { obra_id: obraId } })
  }

  async contarEtapas(obraId: string): Promise<{ total: number; concluidas: number }> {
    const [total, concluidas] = await Promise.all([
      prisma.etapa.count({ where: { obra_id: obraId } }),
      prisma.etapa.count({ where: { obra_id: obraId, status: 'CONCLUIDA' } }),
    ])
    return { total, concluidas }
  }

  async contarObrasEmAndamentoPorUsuario(usuarioId: string): Promise<number> {
    return prisma.obra.count({
      where: {
        status: 'EM_ANDAMENTO',
        OR: [{ dono_id: usuarioId }, { membros: { some: { usuario_id: usuarioId } } }],
      },
    })
  }
}

export const obraRepository = new ObraRepository()