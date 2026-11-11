/** Camada de acesso à API do módulo de quadros. */

import { api, API_URL_BASE } from './api'
import type {
  QuadroListagem,
  QuadroCompleto,
  Quadro,
  QuadroMembro,
  Coluna,
  Cartao,
  Etiqueta,
  Checklist,
  ChecklistItem,
  CorEtiqueta,
  Comentario,
  AnexoCartao,
} from '../types/quadros'

export const quadrosApi = {
  // quadros
  listar: (opcoes?: { cache?: boolean; obraId?: string }) => {
    const qs = opcoes?.obraId ? `?obraId=${encodeURIComponent(opcoes.obraId)}` : ''
    return api.get<{ quadros: QuadroListagem[] }>(`/quadros${qs}`, { cache: opcoes?.cache })
  },
  criar: (dados: { nome: string; fundo?: string; obra_id: string }) =>
    api.post<{ quadro: Quadro }>('/quadros', dados),
  buscar: (id: string, opcoes?: { cache?: boolean }) =>
    api.get<{ quadro: QuadroCompleto }>(`/quadros/${id}`, opcoes),
  atualizar: (id: string, dados: { nome?: string; fundo?: string; favorito?: boolean }) =>
    api.put<{ quadro: Quadro }>(`/quadros/${id}`, dados),
  excluir: (id: string) => api.delete<void>(`/quadros/${id}`),

  // membros do quadro
  listarMembros: (quadroId: string) => api.get<{ membros: QuadroMembro[] }>(`/quadros/${quadroId}/membros`),
  adicionarMembro: (quadroId: string, email: string) =>
    api.post<{ membro: QuadroMembro }>(`/quadros/${quadroId}/membros`, { email }),
  removerMembro: (quadroId: string, usuarioId: string) =>
    api.delete<void>(`/quadros/${quadroId}/membros/${usuarioId}`),

  // colunas
  criarColuna: (quadroId: string, titulo: string) =>
    api.post<{ coluna: Coluna }>(`/quadros/${quadroId}/colunas`, { titulo }),
  atualizarColuna: (colunaId: string, dados: { titulo: string }) =>
    api.put<{ coluna: Coluna }>(`/colunas/${colunaId}`, dados),
  excluirColuna: (colunaId: string) => api.delete<void>(`/colunas/${colunaId}`),
  moverColuna: (
    colunaId: string,
    dados: { colunaAnteriorId?: string | null; colunaSeguinteId?: string | null },
  ) => api.patch<{ coluna: Coluna }>(`/colunas/${colunaId}/mover`, dados),

  // cartões
  criarCartao: (colunaId: string, titulo: string) =>
    api.post<{ cartao: Cartao }>(`/colunas/${colunaId}/cartoes`, { titulo }),
  buscarCartao: (cartaoId: string) => api.get<{ cartao: Cartao }>(`/cartoes/${cartaoId}`),
  atualizarCartao: (
    cartaoId: string,
    dados: { titulo?: string; descricao?: string | null; data_entrega?: string | null; concluido?: boolean },
  ) => api.put<{ cartao: Cartao }>(`/cartoes/${cartaoId}`, dados),
  excluirCartao: (cartaoId: string) => api.delete<void>(`/cartoes/${cartaoId}`),
  moverCartao: (
    cartaoId: string,
    dados: { colunaDestinoId: string; cartaoAnteriorId?: string | null; cartaoSeguinteId?: string | null },
  ) => api.patch<{ cartao: Cartao }>(`/cartoes/${cartaoId}/mover`, dados),

  // etiquetas
  criarEtiqueta: (quadroId: string, dados: { nome?: string | null; cor: CorEtiqueta }) =>
    api.post<{ etiqueta: Etiqueta }>(`/quadros/${quadroId}/etiquetas`, dados),
  atualizarEtiqueta: (etiquetaId: string, dados: { nome?: string | null; cor?: CorEtiqueta }) =>
    api.put<{ etiqueta: Etiqueta }>(`/etiquetas/${etiquetaId}`, dados),
  excluirEtiqueta: (etiquetaId: string) => api.delete<void>(`/etiquetas/${etiquetaId}`),
  associarEtiqueta: (cartaoId: string, etiquetaId: string) =>
    api.post<{ cartao: Cartao }>(`/cartoes/${cartaoId}/etiquetas/${etiquetaId}`),
  desassociarEtiqueta: (cartaoId: string, etiquetaId: string) =>
    api.delete<{ cartao: Cartao }>(`/cartoes/${cartaoId}/etiquetas/${etiquetaId}`),

  // membros de cartão
  associarMembroCartao: (cartaoId: string, usuarioId: string) =>
    api.post<{ cartao: Cartao }>(`/cartoes/${cartaoId}/membros/${usuarioId}`),
  desassociarMembroCartao: (cartaoId: string, usuarioId: string) =>
    api.delete<{ cartao: Cartao }>(`/cartoes/${cartaoId}/membros/${usuarioId}`),

  // checklists
  criarChecklist: (cartaoId: string, titulo: string) =>
    api.post<{ checklist: Checklist }>(`/cartoes/${cartaoId}/checklists`, { titulo }),
  atualizarChecklist: (checklistId: string, dados: { titulo?: string }) =>
    api.put<{ checklist: Checklist }>(`/checklists/${checklistId}`, dados),
  excluirChecklist: (checklistId: string) => api.delete<void>(`/checklists/${checklistId}`),
  criarItemChecklist: (checklistId: string, texto: string) =>
    api.post<{ item: ChecklistItem }>(`/checklists/${checklistId}/itens`, { texto }),
  atualizarItemChecklist: (itemId: string, dados: { texto?: string; concluido?: boolean }) =>
    api.put<{ item: ChecklistItem }>(`/itens/${itemId}`, dados),
  excluirItemChecklist: (itemId: string) => api.delete<void>(`/itens/${itemId}`),

  // anexos de cartão
  criarAnexo: (cartaoId: string, arquivo: File) => {
    const fd = new FormData()
    fd.append('arquivo', arquivo)
    return api.post<{ anexo: AnexoCartao }>(`/cartoes/${cartaoId}/anexos`, fd, { formData: true })
  },
  criarAnexoBlob: (
    cartaoId: string,
    dados: { nome_original: string; mime_type: string; tamanho_bytes: number; caminho_arquivo: string },
  ) => api.post<{ anexo: AnexoCartao }>(`/cartoes/${cartaoId}/anexos/blob`, dados),
  urlAnexo: (anexoId: string) => `${API_URL_BASE}/anexos/${anexoId}/download`,
  excluirAnexo: (anexoId: string) => api.delete<void>(`/anexos/${anexoId}`),

  // comentários de cartão
  listarComentarios: (cartaoId: string) =>
    api.get<{ comentarios: Comentario[] }>(`/cartoes/${cartaoId}/comentarios`),
  criarComentario: (cartaoId: string, texto: string) =>
    api.post<{ comentario: Comentario }>(`/cartoes/${cartaoId}/comentarios`, { texto }),
  atualizarComentario: (comentarioId: string, texto: string) =>
    api.put<{ comentario: Comentario }>(`/comentarios/${comentarioId}`, { texto }),
  excluirComentario: (comentarioId: string) => api.delete<void>(`/comentarios/${comentarioId}`),
}
