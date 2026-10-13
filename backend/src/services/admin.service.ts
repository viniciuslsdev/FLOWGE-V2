/** Regras de negócio da área administrativa (SUPERADMIN). */

import { prisma } from '../repositories/prisma'
import type { Papel, Plano } from '../generated/prisma/client'
import { ForbiddenError, NotFoundError } from '../errors'

export class AdminService {
  async resumo() {
    const [usuarios, obras, tarefas, ocorrencias, lancamentos] = await Promise.all([
      prisma.usuario.count(),
      prisma.obra.count(),
      prisma.tarefa.count(),
      prisma.ocorrencia.count(),
      prisma.lancamentoFinanceiro.count(),
    ])
    const porPapel = await prisma.usuario.groupBy({ by: ['papel'], _count: { _all: true } })
    const porPlano = await prisma.usuario.groupBy({ by: ['plano'], _count: { _all: true } })
    return {
      totais: { usuarios, obras, tarefas, ocorrencias, lancamentos },
      porPapel: Object.fromEntries(porPapel.map((p) => [p.papel, p._count._all])),
      porPlano: Object.fromEntries(porPlano.map((p) => [p.plano, p._count._all])),
    }
  }

  async listarUsuarios(filtros?: { busca?: string; papel?: Papel; plano?: Plano }) {
    const where: Record<string, unknown> = {}
    if (filtros?.busca) {
      where.OR = [
        { nome: { contains: filtros.busca, mode: 'insensitive' } },
        { email: { contains: filtros.busca, mode: 'insensitive' } },
      ]
    }
    if (filtros?.papel) where.papel = filtros.papel
    if (filtros?.plano) where.plano = filtros.plano
    return prisma.usuario.findMany({
      where,
      select: { id: true, nome: true, email: true, profissao: true, papel: true, plano: true, criado_em: true, atualizado_em: true },
      orderBy: { criado_em: 'desc' },
    })
  }

  async alterarPapel(usuarioId: string, papel: Papel) {
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } })
    if (!usuario) throw new NotFoundError('Usuário')
    return prisma.usuario.update({
      where: { id: usuarioId },
      data: { papel },
      select: { id: true, nome: true, email: true, profissao: true, papel: true, plano: true, criado_em: true, atualizado_em: true },
    })
  }

  async alterarPlano(usuarioId: string, plano: Plano) {
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } })
    if (!usuario) throw new NotFoundError('Usuário')
    return prisma.usuario.update({
      where: { id: usuarioId },
      data: { plano },
      select: { id: true, nome: true, email: true, profissao: true, papel: true, plano: true, criado_em: true, atualizado_em: true },
    })
  }

  validarPapel(papel: string): Papel {
    const aceitos: Papel[] = ['SUPERADMIN', 'ADMIN', 'ENGENHEIRO', 'TECNICO']
    if (!aceitos.includes(papel as Papel)) throw new ForbiddenError('Papel inválido.')
    return papel as Papel
  }

  validarPlano(plano: string): Plano {
    const aceitos: Plano[] = ['FREE', 'PRO']
    if (!aceitos.includes(plano as Plano)) throw new ForbiddenError('Plano inválido.')
    return plano as Plano
  }
}

export const adminService = new AdminService()
