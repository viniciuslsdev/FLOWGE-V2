/** Regras de negócio de materiais. */

import { materialRepository } from '../repositories/material.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import { NotFoundError, ForbiddenError } from '../errors'
import type { UsuarioPublico } from '../dtos/usuario.dto'
import type { CriarMaterialInput, AtualizarMaterialInput } from '../dtos/material.dto'

async function verificarAcesso(usuario: UsuarioPublico, obraId: string) {
  const obra = await obraRepository.buscarPorId(obraId)
  if (!obra) throw new NotFoundError('Obra')
  if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return
  if (obra.dono_id !== usuario.id) {
    const membro = await obraMembroRepository.buscar(obraId, usuario.id)
    if (!membro) throw new ForbiddenError('Acesso negado à obra.')
  }
}

export const materialService = {
  async criar(usuario: UsuarioPublico, dados: CriarMaterialInput) {
    await verificarAcesso(usuario, dados.obra_id)
    const data: Record<string, unknown> = {
      obra: { connect: { id: dados.obra_id } },
      nome: dados.nome,
      unidade: dados.unidade,
      quantidade_estoque: dados.quantidade_estoque,
      quantidade_minima: dados.quantidade_minima,
      preco_unitario: dados.preco_unitario,
    }
    if (dados.fornecedor_id) data.fornecedor = { connect: { id: dados.fornecedor_id } }
    return materialRepository.criar(data as any)
  },
  async listar(usuario: UsuarioPublico, obraId: string) { await verificarAcesso(usuario, obraId); return materialRepository.listarPorObra(obraId) },
  async atualizar(usuario: UsuarioPublico, id: string, dados: AtualizarMaterialInput) {
    const m = await materialRepository.buscarPorId(id)
    if (!m) throw new NotFoundError('Material')
    await verificarAcesso(usuario, m.obra_id)
    const data: Record<string, unknown> = {}
    if (dados.nome !== undefined) data.nome = dados.nome
    if (dados.unidade !== undefined) data.unidade = dados.unidade
    if (dados.quantidade_estoque !== undefined) data.quantidade_estoque = dados.quantidade_estoque
    if (dados.quantidade_minima !== undefined) data.quantidade_minima = dados.quantidade_minima
    if (dados.preco_unitario !== undefined) data.preco_unitario = dados.preco_unitario
    if (dados.fornecedor_id !== undefined) {
      data.fornecedor = dados.fornecedor_id ? { connect: { id: dados.fornecedor_id } } : { disconnect: true }
    }
    return materialRepository.atualizar(id, data as any)
  },
  async excluir(usuario: UsuarioPublico, id: string) {
    const m = await materialRepository.buscarPorId(id)
    if (!m) throw new NotFoundError('Material')
    await verificarAcesso(usuario, m.obra_id)
    await materialRepository.excluir(id)
  },
}
