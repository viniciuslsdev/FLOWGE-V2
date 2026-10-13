import { prisma } from '../repositories/prisma'
import { NotFoundError, ForbiddenError } from '../errors'
import type { UsuarioPublico } from '../dtos/usuario.dto'

async function verificarQuadro(usuario: UsuarioPublico, quadroId: string) {
  const quadro = await prisma.quadro.findUnique({ where: { id: quadroId } })
  if (!quadro) throw new NotFoundError('Quadro')
  if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return quadro
  if (quadro.dono_id !== usuario.id) throw new ForbiddenError('Acesso negado ao quadro.')
  return quadro
}

const cartaoInclude = {
  etiquetas: { include: { etiqueta: true } },
  responsaveis: { include: { usuario: { select: { id: true, nome: true, email: true } } } },
  checklist: { orderBy: { ordem: 'asc' as const } },
}

const colunaInclude = { cartoes: { include: cartaoInclude, orderBy: { ordem: 'asc' as const } } }

export const quadroService = {
  async listar(usuario: UsuarioPublico) {
    return prisma.quadro.findMany({
      where: usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN' ? {} : { dono_id: usuario.id },
      orderBy: { criado_em: 'desc' },
    })
  },
  async criar(usuario: UsuarioPublico, dados: { nome: string; descricao?: string; cor?: string }) {
    const quadro = await prisma.quadro.create({ data: { dono_id: usuario.id, nome: dados.nome, descricao: dados.descricao, cor: dados.cor } })
    // default columns
    await prisma.coluna.createMany({
      data: [
        { quadro_id: quadro.id, nome: 'Backlog', ordem: 0 },
        { quadro_id: quadro.id, nome: 'Em andamento', ordem: 1 },
        { quadro_id: quadro.id, nome: 'Testes', ordem: 2 },
        { quadro_id: quadro.id, nome: 'Feito', ordem: 3 },
        { quadro_id: quadro.id, nome: 'Entregues', ordem: 4 },
      ],
    })
    return quadro
  },
  async buscar(usuario: UsuarioPublico, id: string) {
    await verificarQuadro(usuario, id)
    return prisma.quadro.findUnique({
      where: { id },
      include: {
        colunas: { include: colunaInclude, orderBy: { ordem: 'asc' } },
        etiquetas: true,
      },
    })
  },
  async atualizar(usuario: UsuarioPublico, id: string, dados: { nome?: string; descricao?: string; cor?: string }) {
    await verificarQuadro(usuario, id)
    return prisma.quadro.update({ where: { id }, data: dados })
  },
  async excluir(usuario: UsuarioPublico, id: string) {
    await verificarQuadro(usuario, id)
    await prisma.quadro.delete({ where: { id } })
  },

  async criarColuna(usuario: UsuarioPublico, quadroId: string, dados: { nome: string; cor?: string }) {
    await verificarQuadro(usuario, quadroId)
    const ultima = await prisma.coluna.findFirst({ where: { quadro_id: quadroId }, orderBy: { ordem: 'desc' } })
    return prisma.coluna.create({ data: { quadro_id: quadroId, nome: dados.nome, cor: dados.cor, ordem: ultima ? ultima.ordem + 1 : 0 } })
  },
  async atualizarColuna(usuario: UsuarioPublico, id: string, dados: { nome?: string; cor?: string; ordem?: number }) {
    const coluna = await prisma.coluna.findUnique({ where: { id } })
    if (!coluna) throw new NotFoundError('Coluna')
    await verificarQuadro(usuario, coluna.quadro_id)
    return prisma.coluna.update({ where: { id }, data: dados })
  },
  async excluirColuna(usuario: UsuarioPublico, id: string) {
    const coluna = await prisma.coluna.findUnique({ where: { id } })
    if (!coluna) throw new NotFoundError('Coluna')
    await verificarQuadro(usuario, coluna.quadro_id)
    await prisma.coluna.delete({ where: { id } })
  },

  async criarCartao(usuario: UsuarioPublico, colunaId: string, dados: { titulo: string; descricao?: string; prazo?: string; prioridade?: string }) {
    const coluna = await prisma.coluna.findUnique({ where: { id: colunaId } })
    if (!coluna) throw new NotFoundError('Coluna')
    await verificarQuadro(usuario, coluna.quadro_id)
    const ultimo = await prisma.cartao.findFirst({ where: { coluna_id: colunaId }, orderBy: { ordem: 'desc' } })
    return prisma.cartao.create({
      data: {
        coluna_id: colunaId,
        titulo: dados.titulo,
        descricao: dados.descricao,
        prazo: dados.prazo ? new Date(dados.prazo) : null,
        prioridade: dados.prioridade,
        ordem: ultimo ? ultimo.ordem + 1 : 0,
      },
      include: cartaoInclude,
    })
  },
  async atualizarCartao(usuario: UsuarioPublico, id: string, dados: { titulo?: string; descricao?: string; prazo?: string | null; prioridade?: string; coluna_id?: string; ordem?: number }) {
    const cartao = await prisma.cartao.findUnique({ where: { id }, include: { coluna: true } })
    if (!cartao) throw new NotFoundError('Cartão')
    await verificarQuadro(usuario, cartao.coluna.quadro_id)
    const data: any = {}
    if (dados.titulo !== undefined) data.titulo = dados.titulo
    if (dados.descricao !== undefined) data.descricao = dados.descricao
    if (dados.prazo !== undefined) data.prazo = dados.prazo ? new Date(dados.prazo) : null
    if (dados.prioridade !== undefined) data.prioridade = dados.prioridade
    if (dados.coluna_id !== undefined) {
      const novaColuna = await prisma.coluna.findUnique({ where: { id: dados.coluna_id } })
      if (!novaColuna) throw new NotFoundError('Coluna')
      await verificarQuadro(usuario, novaColuna.quadro_id)
      data.coluna_id = dados.coluna_id
    }
    if (dados.ordem !== undefined) data.ordem = dados.ordem
    return prisma.cartao.update({ where: { id }, data, include: cartaoInclude })
  },
  async excluirCartao(usuario: UsuarioPublico, id: string) {
    const cartao = await prisma.cartao.findUnique({ where: { id }, include: { coluna: true } })
    if (!cartao) throw new NotFoundError('Cartão')
    await verificarQuadro(usuario, cartao.coluna.quadro_id)
    await prisma.cartao.delete({ where: { id } })
  },

  async criarEtiqueta(usuario: UsuarioPublico, quadroId: string, dados: { nome: string; cor: string }) {
    await verificarQuadro(usuario, quadroId)
    return prisma.etiqueta.create({ data: { quadro_id: quadroId, nome: dados.nome, cor: dados.cor } })
  },
  async associarEtiqueta(usuario: UsuarioPublico, cartaoId: string, etiquetaId: string) {
    const cartao = await prisma.cartao.findUnique({ where: { id: cartaoId }, include: { coluna: true } })
    if (!cartao) throw new NotFoundError('Cartão')
    await verificarQuadro(usuario, cartao.coluna.quadro_id)
    const etiqueta = await prisma.etiqueta.findUnique({ where: { id: etiquetaId } })
    if (!etiqueta || etiqueta.quadro_id !== cartao.coluna.quadro_id) throw new NotFoundError('Etiqueta')
    return prisma.cartaoEtiqueta.upsert({ where: { cartao_id_etiqueta_id: { cartao_id: cartaoId, etiqueta_id: etiquetaId } }, create: { cartao_id: cartaoId, etiqueta_id: etiquetaId }, update: {} })
  },
  async removerEtiqueta(usuario: UsuarioPublico, cartaoId: string, etiquetaId: string) {
    const cartao = await prisma.cartao.findUnique({ where: { id: cartaoId }, include: { coluna: true } })
    if (!cartao) throw new NotFoundError('Cartão')
    await verificarQuadro(usuario, cartao.coluna.quadro_id)
    await prisma.cartaoEtiqueta.delete({ where: { cartao_id_etiqueta_id: { cartao_id: cartaoId, etiqueta_id: etiquetaId } } })
  },
  async associarResponsavel(usuario: UsuarioPublico, cartaoId: string, usuarioId: string) {
    const cartao = await prisma.cartao.findUnique({ where: { id: cartaoId }, include: { coluna: true } })
    if (!cartao) throw new NotFoundError('Cartão')
    await verificarQuadro(usuario, cartao.coluna.quadro_id)
    return prisma.cartaoResponsavel.upsert({ where: { cartao_id_usuario_id: { cartao_id: cartaoId, usuario_id: usuarioId } }, create: { cartao_id: cartaoId, usuario_id: usuarioId }, update: {} })
  },
  async removerResponsavel(usuario: UsuarioPublico, cartaoId: string, usuarioId: string) {
    const cartao = await prisma.cartao.findUnique({ where: { id: cartaoId }, include: { coluna: true } })
    if (!cartao) throw new NotFoundError('Cartão')
    await verificarQuadro(usuario, cartao.coluna.quadro_id)
    await prisma.cartaoResponsavel.delete({ where: { cartao_id_usuario_id: { cartao_id: cartaoId, usuario_id: usuarioId } } })
  },
  async criarChecklistItem(usuario: UsuarioPublico, cartaoId: string, texto: string) {
    const cartao = await prisma.cartao.findUnique({ where: { id: cartaoId }, include: { coluna: true } })
    if (!cartao) throw new NotFoundError('Cartão')
    await verificarQuadro(usuario, cartao.coluna.quadro_id)
    const ultimo = await prisma.checklistItem.findFirst({ where: { cartao_id: cartaoId }, orderBy: { ordem: 'desc' } })
    return prisma.checklistItem.create({ data: { cartao_id: cartaoId, texto, ordem: ultimo ? ultimo.ordem + 1 : 0 } })
  },
  async atualizarChecklistItem(usuario: UsuarioPublico, id: string, dados: { texto?: string; concluido?: boolean; ordem?: number }) {
    const item = await prisma.checklistItem.findUnique({ where: { id }, include: { cartao: { include: { coluna: true } } } })
    if (!item) throw new NotFoundError('Item')
    await verificarQuadro(usuario, item.cartao.coluna.quadro_id)
    return prisma.checklistItem.update({ where: { id }, data: dados })
  },
  async excluirChecklistItem(usuario: UsuarioPublico, id: string) {
    const item = await prisma.checklistItem.findUnique({ where: { id }, include: { cartao: { include: { coluna: true } } } })
    if (!item) throw new NotFoundError('Item')
    await verificarQuadro(usuario, item.cartao.coluna.quadro_id)
    await prisma.checklistItem.delete({ where: { id } })
  },
}
