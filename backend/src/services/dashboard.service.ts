/** Regras de negócio do dashboard. */

import { prisma } from '../repositories/prisma'
import { obraRepository } from '../repositories/obra.repository'
import type { UsuarioPublico } from '../dtos/usuario.dto'

export class DashboardService {
  async resumo(usuario: UsuarioPublico, opcoes: { obras?: number; tarefas?: number; atividades?: number }) {
    const limiteObras = Math.min(opcoes.obras ?? 5, 10)
    const limiteTarefas = Math.min(opcoes.tarefas ?? 10, 20)
    const limiteAtividades = Math.min(opcoes.atividades ?? 10, 50)

    const filtroObra = usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN'
      ? {}
      : {
          OR: [
            { dono_id: usuario.id },
            { membros: { some: { usuario_id: usuario.id } } },
          ],
        }

    const filtroTarefa = usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN'
      ? {}
      : {
          obra: {
            OR: [
              { dono_id: usuario.id },
              { membros: { some: { usuario_id: usuario.id } } },
            ],
          },
        }

    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    const amanha = new Date(hoje)
    amanha.setDate(amanha.getDate() + 1)

    const [obrasAtivas, obrasPlanejamento, tarefasPendentes, tarefasHoje, tarefasAtrasadas, tarefasCriticas, ocorrenciasAbertas, obrasBrutas, proximasTarefas, atividades] =
      await Promise.all([
        prisma.obra.count({ where: { ...filtroObra, status: { in: ['EM_ANDAMENTO', 'PAUSADA'] } } }),
        prisma.obra.count({ where: { ...filtroObra, status: 'PLANEJAMENTO' } }),
        prisma.tarefa.count({ where: { ...filtroTarefa, status: { not: 'CONCLUIDA' } } }),
        prisma.tarefa.count({ where: { ...filtroTarefa, prazo: { gte: hoje, lt: amanha }, status: { not: 'CONCLUIDA' } } }),
        prisma.tarefa.count({ where: { ...filtroTarefa, prazo: { lt: hoje }, status: { not: 'CONCLUIDA' } } }),
        prisma.tarefa.count({ where: { ...filtroTarefa, prioridade: 'ALTA', status: { not: 'CONCLUIDA' } } }),
        prisma.ocorrencia.count({ where: { ...(usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN' ? {} : { obra: filtroObra }), status: { not: 'RESOLVIDA' } } }),
        prisma.obra.findMany({
          where: filtroObra,
          orderBy: { criado_em: 'desc' },
          take: limiteObras,
          include: { etapas: { select: { status: true } } },
        }),
        prisma.tarefa.findMany({
          where: { ...filtroTarefa, prazo: { not: null }, status: { not: 'CONCLUIDA' } },
          include: { obra: { select: { id: true, nome: true } }, responsavel: { select: { id: true, nome: true } } },
          orderBy: { prazo: 'asc' },
          take: limiteTarefas,
        }),
        prisma.atividade.findMany({
          where: usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN'
            ? {}
            : { obra: { OR: [{ dono_id: usuario.id }, { membros: { some: { usuario_id: usuario.id } } }] } },
          include: { usuario: { select: { id: true, nome: true } }, obra: { select: { id: true, nome: true } } },
          orderBy: { criado_em: 'desc' },
          take: limiteAtividades,
        }),
      ])

    const obras = obrasBrutas.map(({ etapas, ...obra }) => ({
      ...obra,
      progresso:
        etapas.length > 0
          ? Math.round((etapas.filter((e) => e.status === 'CONCLUIDA').length / etapas.length) * 100)
          : 0,
    }))

    return {
      contagens: {
        obrasAtivas,
        obrasPlanejamento,
        tarefasPendentes,
        tarefasVencendoHoje: tarefasHoje,
        tarefasAtrasadas,
        tarefasCriticas,
        ocorrenciasAbertas,
      },
      obras,
      proximasTarefas,
      atividades,
    }
  }
}

export const dashboardService = new DashboardService()