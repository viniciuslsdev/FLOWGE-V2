/** Único ponto de acesso aos registros de tarefa. */

import type { Prisma, Tarefa } from '../generated/prisma/client'
import { prisma } from './prisma'

export interface FiltroTarefa {
  obraId?: string
  responsavelId?: string
  status?: string
  prioridade?: string
  atrasadas?: boolean
  busca?: string
  pagina?: number
  limite?: number
  /** Restringe a tarefas de obras das quais o usuário participa. */
  acessoUsuarioId?: string
}

export class TarefaRepository {
  async criar(dados: Prisma.TarefaCreateInput): Promise<Tarefa> {
    return prisma.tarefa.create({ data: dados })
  }

  async buscarPorId(id: string): Promise<Tarefa | null> {
    return prisma.tarefa.findUnique({
      where: { id },
      include: { obra: { select: { id: true, nome: true } }, responsavel: { select: { id: true, nome: true, email: true } } },
    })
  }

  async listar(filtro: FiltroTarefa): Promise<{ tarefas: Tarefa[]; total: number }> {
    const { pagina = 1, limite = 20 } = filtro
    const where: Prisma.TarefaWhereInput = {}

    if (filtro.obraId) where.obra_id = filtro.obraId
    if (filtro.responsavelId) where.responsavel_id = filtro.responsavelId
    if (filtro.status && filtro.status !== 'ATRASADA') where.status = filtro.status as never
    if (filtro.prioridade) where.prioridade = filtro.prioridade as never
    if (filtro.acessoUsuarioId) {
      where.obra = {
        OR: [
          { dono_id: filtro.acessoUsuarioId },
          { membros: { some: { usuario_id: filtro.acessoUsuarioId } } },
        ],
      }
    }
    if (filtro.busca) {
      where.OR = [
        { titulo: { contains: filtro.busca, mode: 'insensitive' } },
        { descricao: { contains: filtro.busca, mode: 'insensitive' } },
      ]
    }

    if (filtro.status === 'ATRASADA' || filtro.atrasadas) {
      where.prazo = { lt: new Date() }
      where.status = { not: 'CONCLUIDA' }
    }

    const [tarefas, total] = await Promise.all([
      prisma.tarefa.findMany({
        where,
        include: {
          obra: { select: { id: true, nome: true } },
          responsavel: { select: { id: true, nome: true, email: true } },
        },
        orderBy: { criado_em: 'desc' },
        skip: (pagina - 1) * limite,
        take: limite,
      }),
      prisma.tarefa.count({ where }),
    ])

    return { tarefas, total }
  }

  async atualizar(id: string, dados: Prisma.TarefaUpdateInput): Promise<Tarefa> {
    return prisma.tarefa.update({ where: { id }, data: dados })
  }

  async excluir(id: string): Promise<void> {
    await prisma.tarefa.delete({ where: { id } })
  }

  async contarPorObraENaoConcluidas(obraId: string): Promise<number> {
    return prisma.tarefa.count({ where: { obra_id: obraId, status: { not: 'CONCLUIDA' } } })
  }
}

export const tarefaRepository = new TarefaRepository()