import { prisma } from './prisma'

export const compromissoRepository = {
  criar: (dados: any) => prisma.compromisso.create({ data: dados, include: { obra: { select: { id: true, nome: true } } } }),
  listarPorObra: (obraId: string) => prisma.compromisso.findMany({ where: { obra_id: obraId }, include: { obra: { select: { id: true, nome: true } } }, orderBy: { data: 'asc' } }),
  listarEntre: (inicio: string, fim: string, acessoUsuarioId?: string) => prisma.compromisso.findMany({
    where: {
      data: { gte: new Date(inicio), lte: new Date(fim) },
      ...(acessoUsuarioId
        ? {
            obra: {
              OR: [
                { dono_id: acessoUsuarioId },
                { membros: { some: { usuario_id: acessoUsuarioId } } },
              ],
            },
          }
        : {}),
    },
    include: { obra: { select: { id: true, nome: true } } },
    orderBy: { data: 'asc' },
  }),
  buscarPorId: (id: string) => prisma.compromisso.findUnique({ where: { id }, include: { obra: { select: { id: true, nome: true } } } }),
  excluir: (id: string) => prisma.compromisso.delete({ where: { id } }),
}
