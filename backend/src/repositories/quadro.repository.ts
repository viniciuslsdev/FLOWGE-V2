/** Único ponto de acesso aos registros de quadro (estilo Trello). */

import type { Quadro, Prisma } from '../generated/prisma/client'
import { prisma } from './prisma'

export type QuadroCompleto = Prisma.QuadroGetPayload<{
  include: {
    membros: { include: { usuario: { select: { id: true; nome: true; email: true } } } }
    etiquetas: true
    colunas: {
      include: {
        cartoes: {
          include: {
            etiquetas: { include: { etiqueta: true } }
            membros: { include: { usuario: { select: { id: true; nome: true; email: true } } } }
            checklists: { include: { itens: true } }
            comentarios: { select: { id: true } }
            anexos: { select: { id: true } }
          }
        }
      }
    }
  }
}>

const cartaoInclude = {
  coluna: { select: { id: true, quadro_id: true } },
  etiquetas: { include: { etiqueta: true } },
  membros: { include: { usuario: { select: { id: true, nome: true, email: true } } } },
  checklists: { include: { itens: { orderBy: { posicao: 'asc' as const } } }, orderBy: { posicao: 'asc' as const } },
  comentarios: {
    include: { autor: { select: { id: true, nome: true, email: true } } },
    orderBy: { criado_em: 'desc' as const },
  },
  anexos: { orderBy: { criado_em: 'desc' as const } },
} satisfies Prisma.CartaoInclude

const colunaInclude = {
  cartoes: { include: cartaoInclude, orderBy: { posicao: 'asc' as const } },
} satisfies Prisma.ColunaInclude

const quadroInclude = {
  membros: { include: { usuario: { select: { id: true, nome: true, email: true } } } },
  etiquetas: true,
  colunas: { include: colunaInclude, orderBy: { posicao: 'asc' as const } },
} satisfies Prisma.QuadroInclude

/** Quadro na listagem, com contagens de listas e cartões para o card da home. */
export type QuadroListagem = Prisma.QuadroGetPayload<{
  include: {
    membros: true
    _count: { select: { colunas: true } }
    colunas: { select: { _count: { select: { cartoes: true } } } }
  }
}> & { total_colunas: number; total_cartoes: number }

export class QuadroRepository {
  // ---------------------------------------------------------------- quadros

  async listarPorUsuario(usuarioId: string, obraId?: string): Promise<QuadroListagem[]> {
    const quadros = await prisma.quadro.findMany({
      where: {
        AND: [
          { OR: [{ dono_id: usuarioId }, { membros: { some: { usuario_id: usuarioId } } }] },
          ...(obraId ? [{ obra_id: obraId }] : []),
        ],
      },
      include: {
        membros: true,
        _count: { select: { colunas: true } },
        colunas: { select: { _count: { select: { cartoes: true } } } },
      },
      orderBy: [{ favorito: 'desc' }, { atualizado_em: 'desc' }],
    })

    return quadros.map((quadro) => ({
      ...quadro,
      total_colunas: quadro._count.colunas,
      total_cartoes: quadro.colunas.reduce((soma, c) => soma + c._count.cartoes, 0),
    }))
  }

  async buscarPorId(id: string): Promise<QuadroCompleto | null> {
    return prisma.quadro.findUnique({ where: { id }, include: quadroInclude })
  }

  async criar(data: Prisma.QuadroCreateInput): Promise<Prisma.QuadroGetPayload<{ include: { membros: true } }>> {
    return prisma.quadro.create({ data, include: { membros: true } })
  }

  async atualizar(id: string, data: Prisma.QuadroUpdateInput): Promise<Quadro> {
    return prisma.quadro.update({ where: { id }, data })
  }

  async excluir(id: string): Promise<void> {
    await prisma.quadro.delete({ where: { id } })
  }

  // ----------------------------------------------------------------- membros

  async buscarMembro(quadroId: string, usuarioId: string) {
    return prisma.quadroMembro.findUnique({
      where: { quadro_id_usuario_id: { quadro_id: quadroId, usuario_id: usuarioId } },
    })
  }

  async criarMembro(data: Prisma.QuadroMembroCreateInput) {
    return prisma.quadroMembro.create({ data })
  }

  async listarMembros(quadroId: string) {
    return prisma.quadroMembro.findMany({
      where: { quadro_id: quadroId },
      include: { usuario: { select: { id: true, nome: true, email: true } } },
    })
  }

  async excluirMembro(quadroId: string, usuarioId: string): Promise<void> {
    await prisma.quadroMembro.delete({
      where: { quadro_id_usuario_id: { quadro_id: quadroId, usuario_id: usuarioId } },
    })
  }

  // ----------------------------------------------------------------- colunas

  async listarColunas(quadroId: string) {
    return prisma.coluna.findMany({
      where: { quadro_id: quadroId },
      include: colunaInclude,
      orderBy: { posicao: 'asc' },
    })
  }

  async buscarColuna(id: string) {
    return prisma.coluna.findUnique({ where: { id } })
  }

  async criarColuna(data: Prisma.ColunaCreateInput) {
    return prisma.coluna.create({ data, include: colunaInclude })
  }

  async atualizarColuna(id: string, data: Prisma.ColunaUpdateInput) {
    return prisma.coluna.update({ where: { id }, data, include: colunaInclude })
  }

  async excluirColuna(id: string): Promise<void> {
    await prisma.coluna.delete({ where: { id } })
  }

  async atualizarPosicoesColunas(atualizacoes: Array<{ id: string; posicao: number }>): Promise<void> {
    await prisma.$transaction(
      atualizacoes.map((a) => prisma.coluna.update({ where: { id: a.id }, data: { posicao: a.posicao } })),
    )
  }

  // ----------------------------------------------------------------- cartões

  async buscarCartao(id: string) {
    return prisma.cartao.findUnique({ where: { id }, include: cartaoInclude })
  }

  async criarCartao(data: Prisma.CartaoCreateInput) {
    return prisma.cartao.create({ data, include: cartaoInclude })
  }

  async atualizarCartao(id: string, data: Prisma.CartaoUpdateInput) {
    return prisma.cartao.update({ where: { id }, data, include: cartaoInclude })
  }

  async excluirCartao(id: string): Promise<void> {
    await prisma.cartao.delete({ where: { id } })
  }

  async listarCartoesColuna(colunaId: string, excluirId?: string) {
    return prisma.cartao.findMany({
      where: { coluna_id: colunaId, ...(excluirId ? { id: { not: excluirId } } : {}) },
      orderBy: { posicao: 'asc' },
      select: { id: true, posicao: true },
    })
  }

  async atualizarPosicoesCartoes(atualizacoes: Array<{ id: string; posicao: number }>): Promise<void> {
    await prisma.$transaction(
      atualizacoes.map((a) => prisma.cartao.update({ where: { id: a.id }, data: { posicao: a.posicao } })),
    )
  }

  // --------------------------------------------------------------- etiquetas

  async listarEtiquetas(quadroId: string) {
    return prisma.etiqueta.findMany({ where: { quadro_id: quadroId } })
  }

  async criarEtiqueta(data: Prisma.EtiquetaCreateInput) {
    return prisma.etiqueta.create({ data })
  }

  async buscarEtiqueta(id: string) {
    return prisma.etiqueta.findUnique({ where: { id } })
  }

  async atualizarEtiqueta(id: string, data: Prisma.EtiquetaUpdateInput) {
    return prisma.etiqueta.update({ where: { id }, data })
  }

  async excluirEtiqueta(id: string): Promise<void> {
    await prisma.etiqueta.delete({ where: { id } })
  }

  async associarEtiqueta(cartaoId: string, etiquetaId: string) {
    return prisma.cartaoEtiqueta.upsert({
      where: { cartao_id_etiqueta_id: { cartao_id: cartaoId, etiqueta_id: etiquetaId } },
      create: { cartao_id: cartaoId, etiqueta_id: etiquetaId },
      update: {},
    })
  }

  async desassociarEtiqueta(cartaoId: string, etiquetaId: string): Promise<void> {
    await prisma.cartaoEtiqueta.deleteMany({ where: { cartao_id: cartaoId, etiqueta_id: etiquetaId } })
  }

  // ---------------------------------------------------------------- membros de cartão

  async associarMembroCartao(cartaoId: string, usuarioId: string) {
    return prisma.cartaoMembro.upsert({
      where: { cartao_id_usuario_id: { cartao_id: cartaoId, usuario_id: usuarioId } },
      create: { cartao_id: cartaoId, usuario_id: usuarioId },
      update: {},
    })
  }

  async desassociarMembroCartao(cartaoId: string, usuarioId: string): Promise<void> {
    await prisma.cartaoMembro.deleteMany({ where: { cartao_id: cartaoId, usuario_id: usuarioId } })
  }

  // -------------------------------------------------------------- checklists

  async criarChecklist(data: Prisma.ChecklistCreateInput) {
    return prisma.checklist.create({ data, include: { itens: { orderBy: { posicao: 'asc' } } } })
  }

  async buscarChecklist(id: string) {
    return prisma.checklist.findUnique({ where: { id }, include: { cartao: { include: { coluna: true } } } })
  }

  async atualizarChecklist(id: string, data: Prisma.ChecklistUpdateInput) {
    return prisma.checklist.update({ where: { id }, data, include: { itens: { orderBy: { posicao: 'asc' } } } })
  }

  async excluirChecklist(id: string): Promise<void> {
    await prisma.checklist.delete({ where: { id } })
  }

  async criarItemChecklist(data: Prisma.ChecklistItemCreateInput) {
    return prisma.checklistItem.create({ data })
  }

  async buscarItemChecklist(id: string) {
    return prisma.checklistItem.findUnique({
      where: { id },
      include: { checklist: { include: { cartao: { include: { coluna: true } } } } },
    })
  }

  async atualizarItemChecklist(id: string, data: Prisma.ChecklistItemUpdateInput) {
    return prisma.checklistItem.update({ where: { id }, data })
  }

  async excluirItemChecklist(id: string): Promise<void> {
    await prisma.checklistItem.delete({ where: { id } })
  }

  // ------------------------------------------------------------------ anexos de cartão

  async criarAnexo(data: Prisma.AnexoCartaoCreateInput) {
    return prisma.anexoCartao.create({ data })
  }

  async buscarAnexo(id: string) {
    return prisma.anexoCartao.findUnique({ where: { id }, include: { cartao: { include: { coluna: true } } } })
  }

  async listarAnexos(cartaoId: string) {
    return prisma.anexoCartao.findMany({ where: { cartao_id: cartaoId }, orderBy: { criado_em: 'desc' } })
  }

  async excluirAnexo(id: string): Promise<void> {
    await prisma.anexoCartao.delete({ where: { id } })
  }

  // ------------------------------------------------------------------ comentários de cartão

  async criarComentario(data: Prisma.ComentarioCreateInput) {
    return prisma.comentario.create({ data, include: { autor: { select: { id: true, nome: true, email: true } } } })
  }

  async buscarComentario(id: string) {
    return prisma.comentario.findUnique({
      where: { id },
      include: { cartao: { include: { coluna: true } }, autor: { select: { id: true, nome: true, email: true } } },
    })
  }

  async listarComentarios(cartaoId: string) {
    return prisma.comentario.findMany({
      where: { cartao_id: cartaoId },
      include: { autor: { select: { id: true, nome: true, email: true } } },
      orderBy: { criado_em: 'desc' },
    })
  }

  async atualizarComentario(id: string, data: Prisma.ComentarioUpdateInput) {
    return prisma.comentario.update({
      where: { id },
      data,
      include: { autor: { select: { id: true, nome: true, email: true } } },
    })
  }

  async excluirComentario(id: string): Promise<void> {
    await prisma.comentario.delete({ where: { id } })
  }

  // ------------------------------------------------------------------ busca de usuário

  async buscarUsuarioPorEmail(email: string) {
    return prisma.usuario.findUnique({ where: { email }, select: { id: true, nome: true, email: true } })
  }
}

export const quadroRepository = new QuadroRepository()
