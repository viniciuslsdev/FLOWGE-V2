/** Regras de negócio do módulo de quadros (estilo Trello). */

import { quadroRepository } from '../repositories/quadro.repository'
import { obraService } from './obra.service'
import { prisma } from '../repositories/prisma'
import { NotFoundError, ForbiddenError, BusinessRuleError, ConflictError } from '../errors'
import { calcularPosicao, posicoesRenumeradas } from '../utils/posicao'
import { caminhoLocal, extensaoDoMime, verificarBlob } from './armazenamento.service'
import { nomeArquivoSeguro, validarAssinaturaArquivo } from '../utils/arquivo'
import type { UsuarioPublico } from '../dtos/usuario.dto'
import type {
  CriarQuadroInput,
  AtualizarQuadroInput,
  CriarColunaInput,
  AtualizarColunaInput,
  MoverColunaInput,
  CriarCartaoInput,
  AtualizarCartaoInput,
  MoverCartaoInput,
  CriarEtiquetaInput,
  AtualizarEtiquetaInput,
  CriarChecklistInput,
  AtualizarChecklistInput,
  CriarItemChecklistInput,
  AtualizarItemChecklistInput,
  AdicionarMembroQuadroInput,
} from '../dtos/quadro.dto'
import type { MetadadosArquivoInput } from '../dtos/arquivo.dto'

/**
 * Verifica se o usuário é membro do quadro (dono ou QuadroMembro).
 * Quem não é membro recebe 404 (não vaza a existência do quadro).
 */
async function exigirMembro(usuario: UsuarioPublico, quadroId: string) {
  const quadro = await quadroRepository.buscarPorId(quadroId)
  if (!quadro) throw new NotFoundError('Quadro')

  const ehDono = quadro.dono_id === usuario.id
  const ehMembro = quadro.membros.some((m) => m.usuario_id === usuario.id)
  if (!ehDono && !ehMembro) throw new NotFoundError('Quadro')

  return quadro
}

async function exigirMembroColuna(usuario: UsuarioPublico, colunaId: string) {
  const coluna = await quadroRepository.buscarColuna(colunaId)
  if (!coluna) throw new NotFoundError('Lista')
  const quadro = await exigirMembro(usuario, coluna.quadro_id)
  return { coluna, quadro }
}

async function exigirMembroCartao(usuario: UsuarioPublico, cartaoId: string) {
  const cartao = await quadroRepository.buscarCartao(cartaoId)
  if (!cartao) throw new NotFoundError('Cartão')
  const quadro = await exigirMembro(usuario, cartao.coluna.quadro_id)
  return { cartao, quadro }
}

function podeAdministrarQuadro(
  usuario: UsuarioPublico,
  quadro: { dono_id: string; membros: Array<{ usuario_id: string; papel: string }> },
) {
  if (usuario.papel === 'SUPERADMIN') return true
  if (quadro.dono_id === usuario.id) return true
  return quadro.membros.some((m) => m.usuario_id === usuario.id && m.papel === 'ADMIN')
}

export const quadroService = {
  // ---------------------------------------------------------------- quadros

  async listar(usuario: UsuarioPublico, obraId?: string) {
    return quadroRepository.listarPorUsuario(usuario.id, obraId)
  },

  async criar(usuario: UsuarioPublico, dados: CriarQuadroInput) {
    await obraService.buscarPorId(usuario, dados.obra_id)

    const quadro = await quadroRepository.criar({
      nome: dados.nome,
      fundo: dados.fundo,
      dono: { connect: { id: usuario.id } },
      obra: { connect: { id: dados.obra_id } },
      membros: { create: { usuario_id: usuario.id, papel: 'ADMIN' } },
    })

    // Colunas padrão de um quadro novo.
    await Promise.all(
      ['A fazer', 'Em andamento', 'Concluído'].map((titulo, i) =>
        quadroRepository.criarColuna({
          quadro: { connect: { id: quadro.id } },
          titulo,
          posicao: 65536 * (i + 1),
        }),
      ),
    )

    return quadro
  },

  async buscar(usuario: UsuarioPublico, id: string) {
    return exigirMembro(usuario, id)
  },

  async atualizar(usuario: UsuarioPublico, id: string, dados: AtualizarQuadroInput) {
    await exigirMembro(usuario, id)
    return quadroRepository.atualizar(id, dados)
  },

  async excluir(usuario: UsuarioPublico, id: string) {
    const quadro = await quadroRepository.buscarPorId(id)
    if (!quadro) throw new NotFoundError('Quadro')
    if (quadro.dono_id !== usuario.id) {
      throw new ForbiddenError('Apenas o dono do quadro pode excluí-lo.')
    }
    await quadroRepository.excluir(id)
  },

  // ----------------------------------------------------------------- membros

  async listarMembros(usuario: UsuarioPublico, quadroId: string) {
    await exigirMembro(usuario, quadroId)
    return quadroRepository.listarMembros(quadroId)
  },

  async adicionarMembro(usuario: UsuarioPublico, quadroId: string, dados: AdicionarMembroQuadroInput) {
    const quadro = await exigirMembro(usuario, quadroId)
    if (!podeAdministrarQuadro(usuario, quadro)) {
      throw new ForbiddenError('Apenas administradores podem adicionar membros.')
    }
    const alvo = await quadroRepository.buscarUsuarioPorEmail(dados.email)
    if (!alvo) throw new NotFoundError('Usuário')

    const existente = await quadroRepository.buscarMembro(quadroId, alvo.id)
    if (existente || quadro.dono_id === alvo.id) {
      throw new ConflictError('Este usuário já é membro do quadro.')
    }

    return quadroRepository.criarMembro({
      quadro: { connect: { id: quadroId } },
      usuario: { connect: { id: alvo.id } },
      papel: 'MEMBRO',
    })
  },

  async removerMembro(usuario: UsuarioPublico, quadroId: string, usuarioId: string) {
    const quadro = await exigirMembro(usuario, quadroId)
    if (quadro.dono_id === usuarioId) {
      throw new BusinessRuleError('O dono do quadro não pode ser removido.')
    }
    if (!podeAdministrarQuadro(usuario, quadro)) {
      throw new ForbiddenError('Apenas administradores podem remover membros.')
    }
    await quadroRepository.excluirMembro(quadroId, usuarioId)
  },

  // ----------------------------------------------------------------- colunas

  async criarColuna(usuario: UsuarioPublico, quadroId: string, dados: CriarColunaInput) {
    await exigirMembro(usuario, quadroId)
    const colunas = await quadroRepository.listarColunas(quadroId)
    const ultima = colunas[colunas.length - 1]
    return quadroRepository.criarColuna({
      quadro: { connect: { id: quadroId } },
      titulo: dados.titulo,
      posicao: ultima ? ultima.posicao + 65536 : 65536,
    })
  },

  async atualizarColuna(usuario: UsuarioPublico, id: string, dados: AtualizarColunaInput) {
    await exigirMembroColuna(usuario, id)
    return quadroRepository.atualizarColuna(id, dados)
  },

  async excluirColuna(usuario: UsuarioPublico, id: string) {
    await exigirMembroColuna(usuario, id)
    await quadroRepository.excluirColuna(id)
  },

  async moverColuna(usuario: UsuarioPublico, id: string, dados: MoverColunaInput) {
    const { coluna, quadro } = await exigirMembroColuna(usuario, id)
    const todas = await quadroRepository.listarColunas(quadro.id)
    const outras = todas.filter((c) => c.id !== id)

    const achar = (lista: typeof outras, idBusca?: string | null) =>
      idBusca ? lista.find((c) => c.id === idBusca) ?? null : null

    let posicao = calcularPosicao({
      anterior: achar(outras, dados.colunaAnteriorId)?.posicao ?? null,
      seguinte: achar(outras, dados.colunaSeguinteId)?.posicao ?? null,
    })

    if (posicao === null) {
      const posicoes = posicoesRenumeradas(outras.length)
      await quadroRepository.atualizarPosicoesColunas(outras.map((c, i) => ({ id: c.id, posicao: posicoes[i]! })))
      const recarregadas = await quadroRepository.listarColunas(quadro.id)
      const outras2 = recarregadas.filter((c) => c.id !== id)
      posicao = calcularPosicao({
        anterior: achar(outras2, dados.colunaAnteriorId)?.posicao ?? null,
        seguinte: achar(outras2, dados.colunaSeguinteId)?.posicao ?? null,
      })
      if (posicao === null) throw new BusinessRuleError('Não foi possível reordenar a lista.')
    }

    return quadroRepository.atualizarColuna(coluna.id, { posicao })
  },

  // ----------------------------------------------------------------- cartões

  async criarCartao(usuario: UsuarioPublico, colunaId: string, dados: CriarCartaoInput) {
    await exigirMembroColuna(usuario, colunaId)
    const cartoes = await quadroRepository.listarCartoesColuna(colunaId)
    const ultimo = cartoes[cartoes.length - 1]
    return quadroRepository.criarCartao({
      coluna: { connect: { id: colunaId } },
      titulo: dados.titulo,
      posicao: ultimo ? ultimo.posicao + 65536 : 65536,
      criado_por: { connect: { id: usuario.id } },
    })
  },

  async buscarCartao(usuario: UsuarioPublico, id: string) {
    await exigirMembroCartao(usuario, id)
    return quadroRepository.buscarCartao(id)
  },

  async atualizarCartao(usuario: UsuarioPublico, id: string, dados: AtualizarCartaoInput) {
    await exigirMembroCartao(usuario, id)
    const data: Record<string, unknown> = {}
    if (dados.titulo !== undefined) data.titulo = dados.titulo
    if (dados.descricao !== undefined) data.descricao = dados.descricao
    if (dados.data_entrega !== undefined) {
      data.data_entrega = dados.data_entrega ? new Date(dados.data_entrega) : null
    }
    if (dados.concluido !== undefined) data.concluido = dados.concluido
    return quadroRepository.atualizarCartao(id, data)
  },

  async excluirCartao(usuario: UsuarioPublico, id: string) {
    await exigirMembroCartao(usuario, id)
    await quadroRepository.excluirCartao(id)
  },

  async moverCartao(usuario: UsuarioPublico, id: string, dados: MoverCartaoInput) {
    const { cartao } = await exigirMembroCartao(usuario, id)

    const colunaDestino = await quadroRepository.buscarColuna(dados.colunaDestinoId)
    if (!colunaDestino) throw new NotFoundError('Lista')
    await exigirMembro(usuario, colunaDestino.quadro_id)

    const cartoes = await quadroRepository.listarCartoesColuna(dados.colunaDestinoId, id)
    const achar = (lista: typeof cartoes, idBusca?: string | null) =>
      idBusca ? lista.find((c) => c.id === idBusca) ?? null : null

    let posicao = calcularPosicao({
      anterior: achar(cartoes, dados.cartaoAnteriorId)?.posicao ?? null,
      seguinte: achar(cartoes, dados.cartaoSeguinteId)?.posicao ?? null,
    })

    if (posicao === null) {
      const posicoes = posicoesRenumeradas(cartoes.length)
      await quadroRepository.atualizarPosicoesCartoes(cartoes.map((c, i) => ({ id: c.id, posicao: posicoes[i]! })))
      const recarregados = await quadroRepository.listarCartoesColuna(dados.colunaDestinoId, id)
      posicao = calcularPosicao({
        anterior: achar(recarregados, dados.cartaoAnteriorId)?.posicao ?? null,
        seguinte: achar(recarregados, dados.cartaoSeguinteId)?.posicao ?? null,
      })
      if (posicao === null) throw new BusinessRuleError('Não foi possível reordenar o cartão.')
    }

    return quadroRepository.atualizarCartao(cartao.id, {
      coluna: { connect: { id: dados.colunaDestinoId } },
      posicao,
    })
  },

  // --------------------------------------------------------------- etiquetas

  async criarEtiqueta(usuario: UsuarioPublico, quadroId: string, dados: CriarEtiquetaInput) {
    await exigirMembro(usuario, quadroId)
    return quadroRepository.criarEtiqueta({
      quadro: { connect: { id: quadroId } },
      nome: dados.nome ?? null,
      cor: dados.cor,
    })
  },

  async atualizarEtiqueta(usuario: UsuarioPublico, id: string, dados: AtualizarEtiquetaInput) {
    const etiqueta = await quadroRepository.buscarEtiqueta(id)
    if (!etiqueta) throw new NotFoundError('Etiqueta')
    await exigirMembro(usuario, etiqueta.quadro_id)
    return quadroRepository.atualizarEtiqueta(id, dados)
  },

  async excluirEtiqueta(usuario: UsuarioPublico, id: string) {
    const etiqueta = await quadroRepository.buscarEtiqueta(id)
    if (!etiqueta) throw new NotFoundError('Etiqueta')
    await exigirMembro(usuario, etiqueta.quadro_id)
    await quadroRepository.excluirEtiqueta(id)
  },

  async associarEtiqueta(usuario: UsuarioPublico, cartaoId: string, etiquetaId: string) {
    const { cartao, quadro } = await exigirMembroCartao(usuario, cartaoId)
    const etiqueta = await quadroRepository.buscarEtiqueta(etiquetaId)
    if (!etiqueta || etiqueta.quadro_id !== quadro.id) throw new NotFoundError('Etiqueta')
    await quadroRepository.associarEtiqueta(cartao.id, etiquetaId)
    return quadroRepository.buscarCartao(cartaoId)
  },

  async desassociarEtiqueta(usuario: UsuarioPublico, cartaoId: string, etiquetaId: string) {
    const { cartao, quadro } = await exigirMembroCartao(usuario, cartaoId)
    const etiqueta = await quadroRepository.buscarEtiqueta(etiquetaId)
    if (!etiqueta || etiqueta.quadro_id !== quadro.id) throw new NotFoundError('Etiqueta')
    await quadroRepository.desassociarEtiqueta(cartao.id, etiquetaId)
    return quadroRepository.buscarCartao(cartaoId)
  },

  // ---------------------------------------------------------- membros de cartão

  async associarMembroCartao(usuario: UsuarioPublico, cartaoId: string, usuarioId: string) {
    const { cartao, quadro } = await exigirMembroCartao(usuario, cartaoId)
    const membro = await quadroRepository.buscarMembro(quadro.id, usuarioId)
    if (!membro) throw new NotFoundError('Membro')
    await quadroRepository.associarMembroCartao(cartao.id, usuarioId)
    return quadroRepository.buscarCartao(cartaoId)
  },

  async desassociarMembroCartao(usuario: UsuarioPublico, cartaoId: string, usuarioId: string) {
    const { cartao } = await exigirMembroCartao(usuario, cartaoId)
    await quadroRepository.desassociarMembroCartao(cartao.id, usuarioId)
    return quadroRepository.buscarCartao(cartaoId)
  },

  // -------------------------------------------------------------- checklists

  async criarChecklist(usuario: UsuarioPublico, cartaoId: string, dados: CriarChecklistInput) {
    const { cartao } = await exigirMembroCartao(usuario, cartaoId)
    return quadroRepository.criarChecklist({
      cartao: { connect: { id: cartao.id } },
      titulo: dados.titulo,
      posicao: 65536 * (cartao.checklists.length + 1),
    })
  },

  async atualizarChecklist(usuario: UsuarioPublico, id: string, dados: AtualizarChecklistInput) {
    const checklist = await quadroRepository.buscarChecklist(id)
    if (!checklist) throw new NotFoundError('Checklist')
    await exigirMembro(usuario, checklist.cartao.coluna.quadro_id)
    return quadroRepository.atualizarChecklist(id, dados)
  },

  async excluirChecklist(usuario: UsuarioPublico, id: string) {
    const checklist = await quadroRepository.buscarChecklist(id)
    if (!checklist) throw new NotFoundError('Checklist')
    await exigirMembro(usuario, checklist.cartao.coluna.quadro_id)
    await quadroRepository.excluirChecklist(id)
  },

  async criarItemChecklist(usuario: UsuarioPublico, checklistId: string, dados: CriarItemChecklistInput) {
    const checklist = await quadroRepository.buscarChecklist(checklistId)
    if (!checklist) throw new NotFoundError('Checklist')
    await exigirMembro(usuario, checklist.cartao.coluna.quadro_id)
    const total = await prisma.checklistItem.count({ where: { checklist_id: checklistId } })
    return quadroRepository.criarItemChecklist({
      checklist: { connect: { id: checklistId } },
      texto: dados.texto,
      posicao: 65536 * (total + 1),
    })
  },

  async atualizarItemChecklist(usuario: UsuarioPublico, id: string, dados: AtualizarItemChecklistInput) {
    const item = await quadroRepository.buscarItemChecklist(id)
    if (!item) throw new NotFoundError('Item')
    await exigirMembro(usuario, item.checklist.cartao.coluna.quadro_id)
    return quadroRepository.atualizarItemChecklist(id, dados)
  },

  async excluirItemChecklist(usuario: UsuarioPublico, id: string) {
    const item = await quadroRepository.buscarItemChecklist(id)
    if (!item) throw new NotFoundError('Item')
    await exigirMembro(usuario, item.checklist.cartao.coluna.quadro_id)
    await quadroRepository.excluirItemChecklist(id)
  },

  // ------------------------------------------------------------------ anexos de cartão

  async criarAnexo(usuario: UsuarioPublico, cartaoId: string, arquivo: Express.Multer.File) {
    const { cartao } = await exigirMembroCartao(usuario, cartaoId)
    if (!arquivo) throw new BusinessRuleError('Envie um arquivo.')
    if (arquivo.size > 10 * 1024 * 1024) throw new BusinessRuleError('Arquivo maior que 10 MB.')

    const extensao = extensaoDoMime(arquivo.mimetype)
    if (!extensao) throw new BusinessRuleError(`Tipo não suportado: ${arquivo.mimetype}`)
    if (!validarAssinaturaArquivo(arquivo.buffer, arquivo.mimetype)) {
      throw new BusinessRuleError('O conteúdo do arquivo não corresponde ao tipo informado.')
    }

    const { default: fs } = await import('fs')
    const { randomUUID } = await import('crypto')

    const nomeArquivo = `${randomUUID()}.${extensao}`
    const caminho = caminhoLocal(nomeArquivo)
    fs.writeFileSync(caminho, arquivo.buffer)
    try {
      return await quadroRepository.criarAnexo({
        cartao: { connect: { id: cartao.id } },
        caminho_arquivo: nomeArquivo,
        nome_original: nomeArquivoSeguro(arquivo.originalname),
        mime_type: arquivo.mimetype,
      })
    } catch (e) {
      if (fs.existsSync(caminho)) fs.unlinkSync(caminho)
      throw e
    }
  },

  async criarAnexoBlob(usuario: UsuarioPublico, cartaoId: string, dados: MetadadosArquivoInput) {
    const { cartao } = await exigirMembroCartao(usuario, cartaoId)
    const info = await verificarBlob(
      dados.caminho_arquivo,
      `cartoes/${cartao.id}/`,
      dados.mime_type,
      dados.tamanho_bytes,
    )

    return quadroRepository.criarAnexo({
      cartao: { connect: { id: cartao.id } },
      caminho_arquivo: info.url,
      nome_original: nomeArquivoSeguro(dados.nome_original),
      mime_type: dados.mime_type,
    })
  },

  async buscarAnexo(usuario: UsuarioPublico, id: string) {
    const anexo = await quadroRepository.buscarAnexo(id)
    if (!anexo) throw new NotFoundError('Anexo')
    await exigirMembro(usuario, anexo.cartao.coluna.quadro_id)
    return anexo
  },

  async excluirAnexo(usuario: UsuarioPublico, id: string) {
    const anexo = await quadroRepository.buscarAnexo(id)
    if (!anexo) throw new NotFoundError('Anexo')
    await exigirMembro(usuario, anexo.cartao.coluna.quadro_id)

    const { excluirArquivo } = await import('./armazenamento.service')
    await excluirArquivo(anexo.caminho_arquivo)
    await quadroRepository.excluirAnexo(id)
  },

  // ------------------------------------------------------------------ comentários de cartão

  async listarComentarios(usuario: UsuarioPublico, cartaoId: string) {
    const { cartao } = await exigirMembroCartao(usuario, cartaoId)
    return quadroRepository.listarComentarios(cartao.id)
  },

  async criarComentario(usuario: UsuarioPublico, cartaoId: string, dados: { texto: string }) {
    const { cartao } = await exigirMembroCartao(usuario, cartaoId)
    return quadroRepository.criarComentario({
      cartao: { connect: { id: cartao.id } },
      autor: { connect: { id: usuario.id } },
      texto: dados.texto,
    })
  },

  async atualizarComentario(usuario: UsuarioPublico, id: string, dados: { texto: string }) {
    const comentario = await quadroRepository.buscarComentario(id)
    if (!comentario) throw new NotFoundError('Comentário')
    await exigirMembro(usuario, comentario.cartao.coluna.quadro_id)
    if (comentario.autor_id !== usuario.id) throw new ForbiddenError('Apenas o autor pode editar o comentário.')
    return quadroRepository.atualizarComentario(id, { texto: dados.texto })
  },

  async excluirComentario(usuario: UsuarioPublico, id: string) {
    const comentario = await quadroRepository.buscarComentario(id)
    if (!comentario) throw new NotFoundError('Comentário')
    await exigirMembro(usuario, comentario.cartao.coluna.quadro_id)
    if (comentario.autor_id !== usuario.id) throw new ForbiddenError('Apenas o autor pode excluir o comentário.')
    await quadroRepository.excluirComentario(id)
  },
}
