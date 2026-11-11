/** Regras de negócio de obras, etapas e membros. */

import { obraRepository } from '../repositories/obra.repository'
import { etapaRepository } from '../repositories/etapa.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import { usuarioRepository } from '../repositories/usuario.repository'
import { prisma } from '../repositories/prisma'
import {
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors'
import type {
  CriarEtapaInput,
  CriarMembroInput,
  CriarObraInput,
  AtualizarEtapaInput,
  AtualizarObraInput,
} from '../dtos/obra.dto'
import type { UsuarioPublico } from '../dtos/usuario.dto'
import { env } from '../config/env'

export class ObraService {
  async criar(usuario: UsuarioPublico, dados: CriarObraInput) {
    if (dados.status === 'EM_ANDAMENTO') {
      const limite = env.LIMITE_OBRAS_PLANO
      const atuais = await obraRepository.contarObrasEmAndamentoPorUsuario(usuario.id).catch(() => 0)
      if (atuais >= limite) {
        throw new BusinessRuleError(
          `Você atingiu o limite de ${limite} obras em andamento. Conclua ou pause uma obra antes de criar outra.`,
        )
      }
    }

    const obra = await obraRepository.criar({
      nome: dados.nome,
      cliente: dados.cliente,
      endereco: dados.endereco,
      cidade: dados.cidade,
      uf: dados.uf,
      descricao: dados.descricao,
      status: dados.status,
      data_inicio: new Date(dados.data_inicio),
      prazo_final: new Date(dados.prazo_final),
      orcamento: dados.orcamento,
      dono: { connect: { id: usuario.id } },
    })

    await obraMembroRepository.criar({
      obra: { connect: { id: obra.id } },
      usuario: { connect: { id: usuario.id } },
      funcao: 'Engenheiro responsável',
    })

    return obra
  }

  async listar(usuario: UsuarioPublico, filtro: { busca?: string; status?: string }) {
    const obras =
      usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN'
        ? await obraRepository.listarTodas(filtro)
        : await obraRepository.listarPorUsuario(usuario.id, filtro)

    if (obras.length === 0) return obras

    const etapas = await prisma.etapa.findMany({
      where: { obra_id: { in: obras.map((obra) => obra.id) } },
      select: { obra_id: true, status: true },
    })

    const contagem = new Map<string, { total: number; concluidas: number }>()
    for (const etapa of etapas) {
      const atual = contagem.get(etapa.obra_id) ?? { total: 0, concluidas: 0 }
      atual.total += 1
      if (etapa.status === 'CONCLUIDA') atual.concluidas += 1
      contagem.set(etapa.obra_id, atual)
    }

    return obras.map((obra) => {
      const c = contagem.get(obra.id)
      return {
        ...obra,
        progresso: c && c.total > 0 ? Math.round((c.concluidas / c.total) * 100) : 0,
      }
    })
  }

  async buscarPorId(usuario: UsuarioPublico, id: string) {
    const obra = await obraRepository.buscarPorId(id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, id)
    return obra
  }

  async atualizar(usuario: UsuarioPublico, id: string, dados: AtualizarObraInput) {
    const obra = await obraRepository.buscarPorId(id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, id)

    if (usuario.papel === 'TECNICO' && (dados.orcamento !== undefined || dados.status === 'CONCLUIDA')) {
      throw new ForbiddenError('Técnico não pode alterar orçamento ou excluir obra.')
    }

    const dadosAtualizacao: Record<string, unknown> = {}
    if (dados.nome !== undefined) dadosAtualizacao.nome = dados.nome
    if (dados.cliente !== undefined) dadosAtualizacao.cliente = dados.cliente
    if (dados.endereco !== undefined) dadosAtualizacao.endereco = dados.endereco
    if (dados.cidade !== undefined) dadosAtualizacao.cidade = dados.cidade
    if (dados.uf !== undefined) dadosAtualizacao.uf = dados.uf
    if (dados.descricao !== undefined) dadosAtualizacao.descricao = dados.descricao
    if (dados.status !== undefined) dadosAtualizacao.status = dados.status
    if (dados.data_inicio !== undefined) dadosAtualizacao.data_inicio = new Date(dados.data_inicio)
    if (dados.prazo_final !== undefined) dadosAtualizacao.prazo_final = new Date(dados.prazo_final)
    if (dados.orcamento !== undefined) dadosAtualizacao.orcamento = dados.orcamento

    return obraRepository.atualizar(id, dadosAtualizacao)
  }

  async excluir(usuario: UsuarioPublico, id: string) {
    const obra = await obraRepository.buscarPorId(id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, id)

    if (usuario.papel === 'TECNICO') {
      throw new ForbiddenError('Técnico não pode excluir obras.')
    }

    await obraRepository.excluir(id)
  }

  async resumo(usuario: UsuarioPublico, id: string) {
    const obra = await this.buscarPorId(usuario, id)
    const [etapas, membros, contagemEtapas, contagemTarefas, contagemOcorrencias] =
      await Promise.all([
        etapaRepository.listarPorObra(id),
        obraMembroRepository.listarPorObra(id),
        obraRepository.contarEtapas(id),
        prisma.tarefa.count({ where: { obra: { id } } }),
        prisma.ocorrencia.count({ where: { obra: { id }, status: { not: 'RESOLVIDA' } } }),
      ])

    const progresso = contagemEtapas.total > 0
      ? Math.round((contagemEtapas.concluidas / contagemEtapas.total) * 100)
      : 0

    return {
      obra,
      progresso,
      etapas,
      membros,
      contagens: {
        etapas: contagemEtapas.total,
        etapasConcluidas: contagemEtapas.concluidas,
        tarefas: contagemTarefas,
        ocorrenciasAbertas: contagemOcorrencias,
      },
    }
  }

  // ---- etapas ----

  async criarEtapa(usuario: UsuarioPublico, obraId: string, dados: CriarEtapaInput) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, obraId)

    return etapaRepository.criar({
      obra: { connect: { id: obraId } },
      nome: dados.nome,
      ordem: dados.ordem,
      data_prevista: new Date(dados.data_prevista),
      status: dados.status,
    })
  }

  async listarEtapas(usuario: UsuarioPublico, obraId: string) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, obraId)
    return etapaRepository.listarPorObra(obraId)
  }

  async atualizarEtapa(usuario: UsuarioPublico, etapaId: string, dados: AtualizarEtapaInput) {
    const etapa = await etapaRepository.buscarPorId(etapaId)
    if (!etapa) throw new NotFoundError('Etapa')
    const obra = await obraRepository.buscarPorId(etapa.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, etapa.obra_id)

    const dadosAtualizacao: Record<string, unknown> = {}
    if (dados.nome !== undefined) dadosAtualizacao.nome = dados.nome
    if (dados.ordem !== undefined) dadosAtualizacao.ordem = dados.ordem
    if (dados.data_prevista !== undefined) dadosAtualizacao.data_prevista = new Date(dados.data_prevista)
    if (dados.status !== undefined) dadosAtualizacao.status = dados.status

    return etapaRepository.atualizar(etapaId, dadosAtualizacao)
  }

  async excluirEtapa(usuario: UsuarioPublico, etapaId: string) {
    const etapa = await etapaRepository.buscarPorId(etapaId)
    if (!etapa) throw new NotFoundError('Etapa')
    const obra = await obraRepository.buscarPorId(etapa.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, etapa.obra_id)

    await etapaRepository.excluir(etapaId)
  }

  // ---- membros ----

  async adicionarMembro(usuario: UsuarioPublico, obraId: string, dados: CriarMembroInput) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, obraId)

    const convidado = await usuarioRepository.buscarPorEmail(dados.email)
    if (!convidado) throw new NotFoundError('Usuário')

    const existente = await obraMembroRepository.buscar(obraId, convidado.id)
    if (existente) throw new ConflictError('Este usuário já é membro da obra.')

    return obraMembroRepository.criar({
      obra: { connect: { id: obraId } },
      usuario: { connect: { id: convidado.id } },
      funcao: dados.funcao,
    })
  }

  async listarMembros(usuario: UsuarioPublico, obraId: string) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, obraId)
    return obraMembroRepository.listarPorObra(obraId)
  }

  async removerMembro(usuario: UsuarioPublico, obraId: string, usuarioId: string) {
    const obra = await obraRepository.buscarPorId(obraId)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, obraId)

    if (obra.dono_id === usuarioId) {
      throw new BusinessRuleError('Não é possível remover o dono da obra.')
    }

    await obraMembroRepository.excluir(obraId, usuarioId)
  }

  // ---- autorização ----

  private async verificarAcesso(usuario: UsuarioPublico, donoId: string, obraId: string) {
    if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return
    if (donoId === usuario.id) return

    const membro = await obraMembroRepository.buscar(obraId, usuario.id)
    if (!membro) throw new NotFoundError('Obra')
  }
}

export const obraService = new ObraService()