/** Único ponto de acesso aos lançamentos financeiros. */

import type { LancamentoFinanceiro, Prisma } from '../generated/prisma/client'
import { prisma } from './prisma'

export class LancamentoRepository {
  async criar(dados: Prisma.LancamentoFinanceiroCreateInput): Promise<LancamentoFinanceiro> {
    return prisma.lancamentoFinanceiro.create({ data: dados })
  }

  async buscarPorId(id: string): Promise<LancamentoFinanceiro | null> {
    return prisma.lancamentoFinanceiro.findUnique({ where: { id } })
  }

  async listarPorObra(obraId: string): Promise<LancamentoFinanceiro[]> {
    return prisma.lancamentoFinanceiro.findMany({
      where: { obra_id: obraId },
      orderBy: { data: 'desc' },
    })
  }

  async atualizar(id: string, dados: Prisma.LancamentoFinanceiroUpdateInput): Promise<LancamentoFinanceiro> {
    return prisma.lancamentoFinanceiro.update({ where: { id }, data: dados })
  }

  async excluir(id: string): Promise<void> {
    await prisma.lancamentoFinanceiro.delete({ where: { id } })
  }

  async somarDespesas(obraId: string): Promise<number> {
    const resultado = await prisma.lancamentoFinanceiro.aggregate({
      where: { obra_id: obraId, tipo: 'DESPESA' },
      _sum: { valor: true },
    })
    return Number(resultado._sum.valor ?? 0)
  }
}

export const lancamentoRepository = new LancamentoRepository()