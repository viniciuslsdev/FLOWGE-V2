import { prisma } from './prisma'
export const fornecedorRepository = {
  criar: (dados: any) => prisma.fornecedor.create({ data: dados }),
  listarPorObra: (obraId: string) => prisma.fornecedor.findMany({ where: { obra_id: obraId }, orderBy: { nome: 'asc' } }),
  buscarPorId: (id: string) => prisma.fornecedor.findUnique({ where: { id } }),
  atualizar: (id: string, dados: any) => prisma.fornecedor.update({ where: { id }, data: dados }),
  excluir: (id: string) => prisma.fornecedor.delete({ where: { id } }),
}
