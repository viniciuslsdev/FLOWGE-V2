import { prisma } from './prisma'

export const documentoRepository = {
  criar: (dados: any) => prisma.documento.create({ data: dados }),
  listarPorObra: (obraId: string) => prisma.documento.findMany({ where: { obra_id: obraId }, orderBy: { criado_em: 'desc' } }),
  buscarPorId: (id: string) => prisma.documento.findUnique({ where: { id } }),
  buscarPorCaminho: (caminho: string) => prisma.documento.findFirst({ where: { caminho_arquivo: caminho } }),
  excluir: (id: string) => prisma.documento.delete({ where: { id } }),
}
