import { prisma } from './prisma'

export const compromissoRepository = {
  criar: (dados: any) => prisma.compromisso.create({ data: dados, include: { obra: { select: { id: true, nome: true } } } }),
  listarPorObra: (obraId: string) => prisma.compromisso.findMany({ where: { obra_id: obraId }, include: { obra: { select: { id: true, nome: true } } }, orderBy: { data: 'asc' } }),
  listarEntre: (inicio: string, fim: string) => prisma.compromisso.findMany({ where: { data: { gte: new Date(inicio), lte: new Date(fim) } }, include: { obra: { select: { id: true, nome: true } } }, orderBy: { data: 'asc' } }),
  buscarPorId: (id: string) => prisma.compromisso.findUnique({ where: { id }, include: { obra: { select: { id: true, nome: true } } } }),
  excluir: (id: string) => prisma.compromisso.delete({ where: { id } }),
}
