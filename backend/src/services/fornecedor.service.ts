/** Regras de negócio de fornecedores. */

import { fornecedorRepository } from '../repositories/fornecedor.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import { NotFoundError, ForbiddenError } from '../errors'
import type { UsuarioPublico } from '../dtos/usuario.dto'
import type { CriarFornecedorInput, AtualizarFornecedorInput } from '../dtos/material.dto'

async function verificarAcesso(usuario: UsuarioPublico, obraId: string) {
  const obra = await obraRepository.buscarPorId(obraId)
  if (!obra) throw new NotFoundError('Obra')
  if (usuario.papel !== 'ADMIN' && usuario.papel !== 'SUPERADMIN' && obra.dono_id !== usuario.id) {
    const membro = await obraMembroRepository.buscar(obraId, usuario.id)
    if (!membro) throw new ForbiddenError('Acesso negado à obra.')
  }
}

export const fornecedorService = {
  async criar(usuario: UsuarioPublico, dados: CriarFornecedorInput) {
    await verificarAcesso(usuario, dados.obra_id)
    return fornecedorRepository.criar({ obra: { connect: { id: dados.obra_id } }, nome: dados.nome, tipo: dados.tipo, contato: dados.contato, email: dados.email || undefined, telefone: dados.telefone, cnpj: dados.cnpj })
  },
  async listar(usuario: UsuarioPublico, obraId: string) { await verificarAcesso(usuario, obraId); return fornecedorRepository.listarPorObra(obraId) },
  async atualizar(usuario: UsuarioPublico, id: string, dados: AtualizarFornecedorInput) { const f=await fornecedorRepository.buscarPorId(id); if(!f) throw new NotFoundError('Fornecedor'); await verificarAcesso(usuario, f.obra_id); return fornecedorRepository.atualizar(id,{ nome: dados.nome, tipo: dados.tipo, contato: dados.contato, email: dados.email || undefined, telefone: dados.telefone, cnpj: dados.cnpj }) },
  async excluir(usuario: UsuarioPublico, id: string) { const f=await fornecedorRepository.buscarPorId(id); if(!f) throw new NotFoundError('Fornecedor'); await verificarAcesso(usuario, f.obra_id); await fornecedorRepository.excluir(id) },
}
