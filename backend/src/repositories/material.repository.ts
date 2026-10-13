import { prisma } from './prisma'
export const materialRepository = {
  criar: (dados: any) => prisma.material.create({ data: dados, include: { fornecedor: { select: { id: true, nome: true } } } }),
  listarPorObra: (obraId: string) => prisma.material.findMany({ where: { obra_id: obraId }, include: { fornecedor: { select: { id: true, nome: true } } }, orderBy: { nome: 'asc' } }),
  buscarPorId: (id: string) => prisma.material.findUnique({ where: { id }, include: { fornecedor: { select: { id: true, nome: true } } } }),
  atualizar: (id: string, dados: any) => prisma.material.update({ where: { id }, data: dados, include: { fornecedor: { select: { id: true, nome: true } } } }),
  excluir: (id: string) => prisma.material.delete({ where: { id } }),
}
