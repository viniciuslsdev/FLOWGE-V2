/** Regras de negócio de lançamentos financeiros. */

import { lancamentoRepository } from '../repositories/lancamento.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import { NotFoundError } from '../errors'
import type { CriarLancamentoInput, AtualizarLancamentoInput } from '../dtos/lancamento.dto'
import type { UsuarioPublico } from '../dtos/usuario.dto'

export class LancamentoService {
  async criar(usuario: UsuarioPublico, dados: CriarLancamentoInput) {
    const obra = await obraRepository.buscarPorId(dados.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, dados.obra_id)

    const lancamento = await lancamentoRepository.criar({
      obra: { connect: { id: dados.obra_id } },
      tipo: dados.tipo,
      descricao: dados.descricao,
      categoria: dados.categoria,
      valor: dados.valor,
      data: new Date(dados.data),
    })

    if (dados.tipo === 'DESPESA') {
      const totalDespesas = await lancamentoRepository.somarDespesas(dados.obra_id)
      await obraRepository.atualizar(dados.obra_id, { valor_executado: totalDespesas })
    }

    return lancamento
  }

  async listarPorObra(usuario: UsuarioPublico, obraId: string) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, obraId)
    return lancamentoRepository.listarPorObra(obraId)
  }

  async atualizar(usuario: UsuarioPublico, id: string, dados: AtualizarLancamentoInput) {
    const lancamento = await lancamentoRepository.buscarPorId(id)
    if (!lancamento) throw new NotFoundError('Lançamento')
    const obra = await obraRepository.buscarPorId(lancamento.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, lancamento.obra_id)

    const dadosAtualizacao: Record<string, unknown> = {}
    if (dados.tipo !== undefined) dadosAtualizacao.tipo = dados.tipo
    if (dados.descricao !== undefined) dadosAtualizacao.descricao = dados.descricao
    if (dados.categoria !== undefined) dadosAtualizacao.categoria = dados.categoria
    if (dados.valor !== undefined) dadosAtualizacao.valor = dados.valor
    if (dados.data !== undefined) dadosAtualizacao.data = new Date(dados.data)

    const atualizado = await lancamentoRepository.atualizar(id, dadosAtualizacao)

    const totalDespesas = await lancamentoRepository.somarDespesas(lancamento.obra_id)
    await obraRepository.atualizar(lancamento.obra_id, { valor_executado: totalDespesas })

    return atualizado
  }

  async excluir(usuario: UsuarioPublico, id: string) {
    const lancamento = await lancamentoRepository.buscarPorId(id)
    if (!lancamento) throw new NotFoundError('Lançamento')
    const obra = await obraRepository.buscarPorId(lancamento.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, lancamento.obra_id)

    await lancamentoRepository.excluir(id)

    const totalDespesas = await lancamentoRepository.somarDespesas(lancamento.obra_id)
    await obraRepository.atualizar(lancamento.obra_id, { valor_executado: totalDespesas })
  }

  private async verificarAcesso(usuario: UsuarioPublico, donoId: string, obraId: string) {
    if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return
    if (donoId === usuario.id) return
    const membro = await obraMembroRepository.buscar(obraId, usuario.id)
    if (!membro) throw new NotFoundError('Obra')
  }
}

export const lancamentoService = new LancamentoService()