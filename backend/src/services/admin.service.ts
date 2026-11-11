/** Regras de negócio da área administrativa (SUPERADMIN). */

import crypto from 'node:crypto'
import bcrypt from 'bcrypt'
import { prisma } from '../repositories/prisma'
import type { Papel, Plano } from '../generated/prisma/client'
import { ConflictError, ForbiddenError, NotFoundError } from '../errors'

const CUSTO_BCRYPT = 12
const DIAS_MS = 24 * 60 * 60 * 1000

export interface FiltrosUsuarios {
  busca?: string
  papel?: Papel
  plano?: Plano
  status?: 'ativo' | 'inativo'
}

const CAMPOS_USUARIO = {
  id: true,
  nome: true,
  email: true,
  profissao: true,
  papel: true,
  plano: true,
  ativo: true,
  criado_em: true,
  atualizado_em: true,
} as const

export class AdminService {
  async resumo() {
    const agora = new Date()
    const seteDias = new Date(agora.getTime() - 7 * DIAS_MS)
    const trintaDias = new Date(agora.getTime() - 30 * DIAS_MS)

    const [
      usuarios,
      usuariosAtivos,
      novos7d,
      novos30d,
      obras,
      tarefas,
      ocorrencias,
      lancamentos,
      quadros,
      cartoes,
      comentarios,
      atividades,
      porPapel,
      porPlano,
      obrasPorStatus,
      tarefasPorStatus,
      recentes,
    ] = await Promise.all([
      prisma.usuario.count(),
      prisma.usuario.count({ where: { ativo: true } }),
      prisma.usuario.count({ where: { criado_em: { gte: seteDias } } }),
      prisma.usuario.count({ where: { criado_em: { gte: trintaDias } } }),
      prisma.obra.count(),
      prisma.tarefa.count(),
      prisma.ocorrencia.count(),
      prisma.lancamentoFinanceiro.count(),
      prisma.quadro.count(),
      prisma.cartao.count(),
      prisma.comentario.count(),
      prisma.atividade.count(),
      prisma.usuario.groupBy({ by: ['papel'], _count: { _all: true } }),
      prisma.usuario.groupBy({ by: ['plano'], _count: { _all: true } }),
      prisma.obra.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.tarefa.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.usuario.findMany({
        select: CAMPOS_USUARIO,
        orderBy: { criado_em: 'desc' },
        take: 6,
      }),
    ])

    return {
      totais: {
        usuarios,
        usuariosAtivos,
        obras,
        tarefas,
        ocorrencias,
        lancamentos,
        quadros,
        cartoes,
        comentarios,
        atividades,
      },
      crescimento: { novos7d, novos30d },
      porPapel: Object.fromEntries(porPapel.map((p) => [p.papel, p._count._all])),
      porPlano: Object.fromEntries(porPlano.map((p) => [p.plano, p._count._all])),
      obrasPorStatus: Object.fromEntries(obrasPorStatus.map((o) => [o.status, o._count._all])),
      tarefasPorStatus: Object.fromEntries(tarefasPorStatus.map((t) => [t.status, t._count._all])),
      recentes,
    }
  }

  async listarUsuarios(filtros?: FiltrosUsuarios) {
    const where: Record<string, unknown> = {}
    if (filtros?.busca) {
      where.OR = [
        { nome: { contains: filtros.busca, mode: 'insensitive' } },
        { email: { contains: filtros.busca, mode: 'insensitive' } },
      ]
    }
    if (filtros?.papel) where.papel = filtros.papel
    if (filtros?.plano) where.plano = filtros.plano
    if (filtros?.status) where.ativo = filtros.status === 'ativo'

    return prisma.usuario.findMany({
      where,
      select: CAMPOS_USUARIO,
      orderBy: { criado_em: 'desc' },
    })
  }

  async alterarPapel(usuarioId: string, papel: Papel, solicitanteId: string) {
    if (usuarioId === solicitanteId) {
      throw new ForbiddenError('Você não pode alterar o próprio papel.')
    }
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } })
    if (!usuario) throw new NotFoundError('Usuário')

    if (usuario.papel === 'SUPERADMIN' && papel !== 'SUPERADMIN') {
      await this.garantirOutroSuperadmin(usuarioId)
    }

    return prisma.usuario.update({
      where: { id: usuarioId },
      data: { papel },
      select: CAMPOS_USUARIO,
    })
  }

  async alterarPlano(usuarioId: string, plano: Plano) {
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } })
    if (!usuario) throw new NotFoundError('Usuário')
    return prisma.usuario.update({
      where: { id: usuarioId },
      data: { plano },
      select: CAMPOS_USUARIO,
    })
  }

  async definirStatus(usuarioId: string, ativo: boolean, solicitanteId: string) {
    if (!ativo && usuarioId === solicitanteId) {
      throw new ForbiddenError('Você não pode desativar a própria conta.')
    }
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } })
    if (!usuario) throw new NotFoundError('Usuário')

    if (!ativo && usuario.papel === 'SUPERADMIN') {
      await this.garantirOutroSuperadmin(usuarioId)
    }

    return prisma.usuario.update({
      where: { id: usuarioId },
      data: { ativo },
      select: CAMPOS_USUARIO,
    })
  }

  async resetarSenha(usuarioId: string) {
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } })
    if (!usuario) throw new NotFoundError('Usuário')

    const senha_temporaria = `FlowGE#${crypto.randomBytes(4).toString('hex')}`
    await prisma.usuario.update({
      where: { id: usuarioId },
      data: {
        senha_hash: await bcrypt.hash(senha_temporaria, CUSTO_BCRYPT),
        token_version: { increment: 1 },
        tentativas_login: 0,
        bloqueado_ate: null,
      },
    })

    return { senha_temporaria }
  }

  async excluirUsuario(usuarioId: string, solicitanteId: string) {
    if (usuarioId === solicitanteId) {
      throw new ForbiddenError('Você não pode excluir a própria conta.')
    }
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } })
    if (!usuario) throw new NotFoundError('Usuário')

    if (usuario.papel === 'SUPERADMIN') {
      await this.garantirOutroSuperadmin(usuarioId)
    }

    const [obras, quadros, tarefas, ocorrencias] = await Promise.all([
      prisma.obra.count({ where: { dono_id: usuarioId } }),
      prisma.quadro.count({ where: { dono_id: usuarioId } }),
      prisma.tarefa.count({ where: { responsavel_id: usuarioId } }),
      prisma.ocorrencia.count({ where: { responsavel_id: usuarioId } }),
    ])

    if (obras + quadros + tarefas + ocorrencias > 0) {
      throw new ConflictError(
        'Este usuário possui obras, quadros, tarefas ou ocorrências vinculados. Desative a conta para preservar o histórico.',
      )
    }

    await prisma.usuario.delete({ where: { id: usuarioId } })
  }

  async listarAtividades(limite = 60) {
    return prisma.atividade.findMany({
      include: {
        usuario: { select: { id: true, nome: true, papel: true } },
        obra: { select: { id: true, nome: true } },
      },
      orderBy: { criado_em: 'desc' },
      take: Math.min(Math.max(limite, 1), 200),
    })
  }

  async sistema() {
    const inicio = Date.now()
    await prisma.$queryRaw`SELECT 1`
    const latencia = Date.now() - inicio

    const [usuarios, obras, tarefas, quadros, cartoes] = await Promise.all([
      prisma.usuario.count(),
      prisma.obra.count(),
      prisma.tarefa.count(),
      prisma.quadro.count(),
      prisma.cartao.count(),
    ])

    return {
      status: latencia < 800 ? 'operacional' : 'degradado',
      banco: {
        status: latencia < 800 ? 'ok' : 'lento',
        latencia_ms: latencia,
        provedor: 'PostgreSQL · Neon',
      },
      servidor: {
        uptime_s: Math.floor(process.uptime()),
        memoria_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
        node: process.version,
        regiao: process.env.VERCEL_REGION ?? 'local',
        ambiente: process.env.NODE_ENV ?? 'development',
        versao: process.env.npm_package_version ?? '1.0.0',
      },
      contagens: { usuarios, obras, tarefas, quadros, cartoes },
      momento: new Date().toISOString(),
    }
  }

  private async garantirOutroSuperadmin(usuarioId: string) {
    const outros = await prisma.usuario.count({
      where: { papel: 'SUPERADMIN', ativo: true, id: { not: usuarioId } },
    })
    if (outros === 0) {
      throw new ForbiddenError('É necessário manter ao menos um SUPERADMIN ativo.')
    }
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
