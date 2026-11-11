/** Regras de negócio de tarefas. */

import { tarefaRepository } from '../repositories/tarefa.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import { atividadeRepository } from '../repositories/atividade.repository'
import { NotFoundError } from '../errors'
import type { CriarTarefaInput, AtualizarTarefaInput, MoverStatusInput } from '../dtos/tarefa.dto'
import type { FiltroTarefa } from '../repositories/tarefa.repository'
import type { UsuarioPublico } from '../dtos/usuario.dto'

export class TarefaService {
  async criar(usuario: UsuarioPublico, dados: CriarTarefaInput) {
    const obra = await obraRepository.buscarPorId(dados.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, dados.obra_id)

    const tarefa = await tarefaRepository.criar({
      obra: { connect: { id: dados.obra_id } },
      titulo: dados.titulo,
      descricao: dados.descricao,
      responsavel: { connect: { id: dados.responsavel_id } },
      prioridade: dados.prioridade,
      status: dados.status,
      prazo: dados.prazo ? new Date(dados.prazo) : null,
    })

    await atividadeRepository.criar({
      obra: { connect: { id: dados.obra_id } },
      usuario: { connect: { id: usuario.id } },
      descricao: `criou a tarefa "${tarefa.titulo}"`,
    })

    return tarefa
  }

  async listar(usuario: UsuarioPublico, filtro: FiltroTarefa) {
    if (usuario.papel !== 'ADMIN' && usuario.papel !== 'SUPERADMIN') {
      if (filtro.obraId) {
        const obra = await obraRepository.buscarPorId(filtro.obraId)
        if (!obra) throw new NotFoundError('Obra')
        await this.verificarAcesso(usuario, obra.dono_id, filtro.obraId)
      }
      filtro.acessoUsuarioId = usuario.id
    }

    const { tarefas, total } = await tarefaRepository.listar(filtro)
    const pagina = filtro.pagina ?? 1
    const limite = filtro.limite ?? 20
    return {
      dados: tarefas,
      paginacao: {
        pagina,
        limite,
        total,
        totalPaginas: Math.ceil(total / limite),
      },
    }
  }

  async buscarPorId(usuario: UsuarioPublico, id: string) {
    const tarefa = await tarefaRepository.buscarPorId(id)
    if (!tarefa) throw new NotFoundError('Tarefa')
    const obra = await obraRepository.buscarPorId(tarefa.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, tarefa.obra_id)
    return tarefa
  }

  async atualizar(usuario: UsuarioPublico, id: string, dados: AtualizarTarefaInput) {
    const tarefa = await tarefaRepository.buscarPorId(id)
    if (!tarefa) throw new NotFoundError('Tarefa')
    const obra = await obraRepository.buscarPorId(tarefa.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, tarefa.obra_id)

    const dadosAtualizacao: Record<string, unknown> = {}
    if (dados.titulo !== undefined) dadosAtualizacao.titulo = dados.titulo
    if (dados.descricao !== undefined) dadosAtualizacao.descricao = dados.descricao
    if (dados.responsavel_id !== undefined) dadosAtualizacao.responsavel_id = dados.responsavel_id
    if (dados.prioridade !== undefined) dadosAtualizacao.prioridade = dados.prioridade
    if (dados.status !== undefined) dadosAtualizacao.status = dados.status
    if (dados.prazo !== undefined) dadosAtualizacao.prazo = dados.prazo ? new Date(dados.prazo) : null

    return tarefaRepository.atualizar(id, dadosAtualizacao)
  }

  async moverStatus(usuario: UsuarioPublico, id: string, dados: MoverStatusInput) {
    const tarefa = await tarefaRepository.buscarPorId(id)
    if (!tarefa) throw new NotFoundError('Tarefa')
    const obra = await obraRepository.buscarPorId(tarefa.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, tarefa.obra_id)

    const atualizada = await tarefaRepository.atualizar(id, { status: dados.status })

    await atividadeRepository.criar({
      obra: { connect: { id: tarefa.obra_id } },
      usuario: { connect: { id: usuario.id } },
      descricao: `moveu a tarefa "${tarefa.titulo}" para ${dados.status.replace('_', ' ').toLowerCase()}`,
    })

    return atualizada
  }

  async excluir(usuario: UsuarioPublico, id: string) {
    const tarefa = await tarefaRepository.buscarPorId(id)
    if (!tarefa) throw new NotFoundError('Tarefa')
    const obra = await obraRepository.buscarPorId(tarefa.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, tarefa.obra_id)

    await tarefaRepository.excluir(id)

    await atividadeRepository.criar({
      obra: { connect: { id: tarefa.obra_id } },
      usuario: { connect: { id: usuario.id } },
      descricao: `excluiu a tarefa "${tarefa.titulo}"`,
    })
  }

  private async verificarAcesso(usuario: UsuarioPublico, donoId: string, obraId: string) {
    if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return
    if (donoId === usuario.id) return
    const membro = await obraMembroRepository.buscar(obraId, usuario.id)
    if (!membro) throw new NotFoundError('Obra')
  }
}

export const tarefaService = new TarefaService()