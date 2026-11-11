/** Único ponto de acesso aos registros de ocorrência. */

import type { Ocorrencia, Prisma } from '../generated/prisma/client'
import { prisma } from './prisma'

export interface FiltroOcorrencia {
  obraId?: string
  responsavelId?: string
  status?: string
  prioridade?: string
  pagina?: number
  limite?: number
  /** Restringe a ocorrências de obras das quais o usuário participa. */
  acessoUsuarioId?: string
}

export class OcorrenciaRepository {
  async criar(dados: Prisma.OcorrenciaCreateInput): Promise<Ocorrencia> {
    return prisma.ocorrencia.create({ data: dados })
  }

  async buscarPorId(id: string): Promise<Ocorrencia | null> {
    return prisma.ocorrencia.findUnique({
      where: { id },
      include: {
        obra: { select: { id: true, nome: true } },
        responsavel: { select: { id: true, nome: true, email: true } },
        anexos: true,
        etapas: { include: { etapa: { select: { id: true, nome: true } } } },
      },
    })
  }

  async listar(filtro: FiltroOcorrencia): Promise<{ ocorrencias: Ocorrencia[]; total: number }> {
    const { pagina = 1, limite = 20 } = filtro
    const where: Prisma.OcorrenciaWhereInput = {}

    if (filtro.obraId) where.obra_id = filtro.obraId
    if (filtro.responsavelId) where.responsavel_id = filtro.responsavelId
    if (filtro.status) where.status = filtro.status as never
    if (filtro.prioridade) where.prioridade = filtro.prioridade as never
    if (filtro.acessoUsuarioId) {
      where.obra = {
        OR: [
          { dono_id: filtro.acessoUsuarioId },
          { membros: { some: { usuario_id: filtro.acessoUsuarioId } } },
        ],
      }
    }

    const [ocorrencias, total] = await Promise.all([
      prisma.ocorrencia.findMany({
        where,
        include: {
          obra: { select: { id: true, nome: true } },
          responsavel: { select: { id: true, nome: true } },
          anexos: true,
          _count: { select: { anexos: true } },
        },
        orderBy: { criado_em: 'desc' },
        skip: (pagina - 1) * limite,
        take: limite,
      }),
      prisma.ocorrencia.count({ where }),
    ])

    return { ocorrencias, total }
  }

  async atualizar(id: string, dados: Prisma.OcorrenciaUpdateInput): Promise<Ocorrencia> {
    return prisma.ocorrencia.update({ where: { id }, data: dados })
  }

  async excluir(id: string): Promise<void> {
    await prisma.ocorrencia.delete({ where: { id } })
  }

  async criarVinculoEtapa(ocorrenciaId: string, etapaId: string) {
    return prisma.ocorrenciaEtapa.create({
      data: { ocorrencia_id: ocorrenciaId, etapa_id: etapaId },
    })
  }

  async removerVinculosEtapa(ocorrenciaId: string) {
    await prisma.ocorrenciaEtapa.deleteMany({ where: { ocorrencia_id: ocorrenciaId } })
  }
}

export const ocorrenciaRepository = new OcorrenciaRepository()