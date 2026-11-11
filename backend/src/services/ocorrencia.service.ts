/** Regras de negócio de ocorrências e anexos. */

import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { ocorrenciaRepository } from '../repositories/ocorrencia.repository'
import { anexoRepository } from '../repositories/anexo.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import { etapaRepository } from '../repositories/etapa.repository'
import { atividadeRepository } from '../repositories/atividade.repository'
import { env } from '../config/env'
import { excluirArquivo, verificarBlob } from './armazenamento.service'
import { nomeArquivoSeguro, validarAssinaturaArquivo } from '../utils/arquivo'
import { BusinessRuleError, NotFoundError } from '../errors'
import type { CriarOcorrenciaInput, AtualizarOcorrenciaInput } from '../dtos/ocorrencia.dto'
import type { FiltroOcorrencia } from '../repositories/ocorrencia.repository'
import type { MetadadosArquivoInput } from '../dtos/arquivo.dto'
import type { UsuarioPublico } from '../dtos/usuario.dto'

const EXTENSOES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
}

export class OcorrenciaService {
  async criar(usuario: UsuarioPublico, dados: CriarOcorrenciaInput) {
    const obra = await obraRepository.buscarPorId(dados.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, dados.obra_id)

    const ocorrencia = await ocorrenciaRepository.criar({
      obra: { connect: { id: dados.obra_id } },
      titulo: dados.titulo,
      descricao: dados.descricao,
      local: dados.local,
      responsavel: { connect: { id: dados.responsavel_id } },
      data: new Date(dados.data),
      prioridade: dados.prioridade,
      status: dados.status,
    })

    for (const etapaId of dados.etapas_afetadas) {
      const etapa = await etapaRepository.buscarPorId(etapaId)
      if (etapa && etapa.obra_id === dados.obra_id) {
        await ocorrenciaRepository.criarVinculoEtapa(ocorrencia.id, etapaId)
      }
    }

    await atividadeRepository.criar({
      obra: { connect: { id: dados.obra_id } },
      usuario: { connect: { id: usuario.id } },
      descricao: `registrou a ocorrência "${ocorrencia.titulo}"`,
    })

    return ocorrencia
  }

  async listar(usuario: UsuarioPublico, filtro: FiltroOcorrencia) {
    if (usuario.papel !== 'ADMIN' && usuario.papel !== 'SUPERADMIN') {
      if (filtro.obraId) {
        const obra = await obraRepository.buscarPorId(filtro.obraId)
        if (!obra) throw new NotFoundError('Obra')
        await this.verificarAcesso(usuario, obra.dono_id, filtro.obraId)
      }
      filtro.acessoUsuarioId = usuario.id
    }

    const { ocorrencias, total } = await ocorrenciaRepository.listar(filtro)
    const pagina = filtro.pagina ?? 1
    const limite = filtro.limite ?? 20
    return {
      dados: ocorrencias,
      paginacao: { pagina, limite, total, totalPaginas: Math.ceil(total / limite) },
    }
  }

  async buscarPorId(usuario: UsuarioPublico, id: string) {
    const ocorrencia = await ocorrenciaRepository.buscarPorId(id)
    if (!ocorrencia) throw new NotFoundError('Ocorrência')
    const obra = await obraRepository.buscarPorId(ocorrencia.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, ocorrencia.obra_id)
    return ocorrencia
  }

  async atualizar(usuario: UsuarioPublico, id: string, dados: AtualizarOcorrenciaInput) {
    const ocorrencia = await ocorrenciaRepository.buscarPorId(id)
    if (!ocorrencia) throw new NotFoundError('Ocorrência')
    const obra = await obraRepository.buscarPorId(ocorrencia.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, ocorrencia.obra_id)

    const dadosAtualizacao: Record<string, unknown> = {}
    if (dados.titulo !== undefined) dadosAtualizacao.titulo = dados.titulo
    if (dados.descricao !== undefined) dadosAtualizacao.descricao = dados.descricao
    if (dados.local !== undefined) dadosAtualizacao.local = dados.local
    if (dados.responsavel_id !== undefined) dadosAtualizacao.responsavel_id = dados.responsavel_id
    if (dados.data !== undefined) dadosAtualizacao.data = new Date(dados.data)
    if (dados.prioridade !== undefined) dadosAtualizacao.prioridade = dados.prioridade
    if (dados.status !== undefined) dadosAtualizacao.status = dados.status

    if (dados.etapas_afetadas) {
      await ocorrenciaRepository.removerVinculosEtapa(id)
      for (const etapaId of dados.etapas_afetadas) {
        const etapa = await etapaRepository.buscarPorId(etapaId)
        if (etapa && etapa.obra_id === ocorrencia.obra_id) {
          await ocorrenciaRepository.criarVinculoEtapa(id, etapaId)
        }
      }
    }

    return ocorrenciaRepository.atualizar(id, dadosAtualizacao)
  }

  async excluir(usuario: UsuarioPublico, id: string) {
    const ocorrencia = await ocorrenciaRepository.buscarPorId(id)
    if (!ocorrencia) throw new NotFoundError('Ocorrência')
    const obra = await obraRepository.buscarPorId(ocorrencia.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, ocorrencia.obra_id)

    for (const anexo of (ocorrencia as Record<string, unknown>).anexos as Array<{ caminho_arquivo: string }> ?? []) {
      await excluirArquivo(anexo.caminho_arquivo)
    }

    await ocorrenciaRepository.excluir(id)

    await atividadeRepository.criar({
      obra: { connect: { id: ocorrencia.obra_id } },
      usuario: { connect: { id: usuario.id } },
      descricao: `excluiu a ocorrência "${ocorrencia.titulo}"`,
    })
  }

  async adicionarAnexos(usuario: UsuarioPublico, ocorrenciaId: string, arquivos: Express.Multer.File[]) {
    const ocorrencia = await ocorrenciaRepository.buscarPorId(ocorrenciaId)
    if (!ocorrencia) throw new NotFoundError('Ocorrência')
    const obra = await obraRepository.buscarPorId(ocorrencia.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, ocorrencia.obra_id)

    if (arquivos.length === 0) throw new BusinessRuleError('Envie ao menos um arquivo.')
    if (arquivos.length > 5) throw new BusinessRuleError('Máximo de 5 arquivos por requisição.')

    const criados = []
    for (const arquivo of arquivos) {
      const extensao = EXTENSOES[arquivo.mimetype]
      if (!extensao) throw new BusinessRuleError(`Tipo de arquivo não suportado: ${arquivo.mimetype}`)
      if (arquivo.size > 10 * 1024 * 1024) throw new BusinessRuleError('Arquivo maior que 10 MB.')
      if (!validarAssinaturaArquivo(arquivo.buffer, arquivo.mimetype)) {
        throw new BusinessRuleError('O conteúdo do arquivo não corresponde ao tipo informado.')
      }

      const nomeArquivo = `${randomUUID()}.${extensao}`
      const caminho = path.resolve(env.UPLOAD_DIR, nomeArquivo)
      fs.writeFileSync(caminho, arquivo.buffer)

      try {
        const anexo = await anexoRepository.criar({
          ocorrencia: { connect: { id: ocorrenciaId } },
          caminho_arquivo: nomeArquivo,
          nome_original: nomeArquivoSeguro(arquivo.originalname),
          mime_type: arquivo.mimetype,
        })
        criados.push(anexo)
      } catch (erro) {
        if (fs.existsSync(caminho)) fs.unlinkSync(caminho)
        throw erro
      }
    }

    return criados
  }

  async adicionarAnexoBlob(usuario: UsuarioPublico, ocorrenciaId: string, dados: MetadadosArquivoInput) {
    const ocorrencia = await this.buscarPorId(usuario, ocorrenciaId)
    const info = await verificarBlob(
      dados.caminho_arquivo,
      `ocorrencias/${ocorrencia.id}/`,
      dados.mime_type,
      dados.tamanho_bytes,
    )

    return anexoRepository.criar({
      ocorrencia: { connect: { id: ocorrencia.id } },
      caminho_arquivo: info.url,
      nome_original: nomeArquivoSeguro(dados.nome_original),
      mime_type: dados.mime_type,
    })
  }

  async buscarAnexo(usuario: UsuarioPublico, anexoId: string) {
    const anexo = await anexoRepository.buscarPorId(anexoId)
    if (!anexo) throw new NotFoundError('Anexo')

    const ocorrencia = await ocorrenciaRepository.buscarPorId(anexo.ocorrencia_id)
    if (!ocorrencia) throw new NotFoundError('Ocorrência')
    const obra = await obraRepository.buscarPorId(ocorrencia.obra_id)
    if (!obra) throw new NotFoundError('Obra')
    await this.verificarAcesso(usuario, obra.dono_id, ocorrencia.obra_id)

    return anexo
  }

  async excluirAnexo(usuario: UsuarioPublico, anexoId: string) {
    const anexo = await this.buscarAnexo(usuario, anexoId)
    await excluirArquivo(anexo.caminho_arquivo)
    await anexoRepository.excluir(anexoId)
  }

  private async verificarAcesso(usuario: UsuarioPublico, donoId: string, obraId: string) {
    if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return
    if (donoId === usuario.id) return
    const membro = await obraMembroRepository.buscar(obraId, usuario.id)
    if (!membro) throw new NotFoundError('Obra')
  }
}

export const ocorrenciaService = new OcorrenciaService()