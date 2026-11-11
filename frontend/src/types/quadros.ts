/** Tipos do módulo de quadros (estilo Trello). */

export type CorEtiqueta =
  | 'VERDE'
  | 'AMARELO'
  | 'LARANJA'
  | 'VERMELHO'
  | 'ROXO'
  | 'AZUL'
  | 'LIMA'
  | 'ROSA'
  | 'CEU'
  | 'CINZA'

export interface UsuarioPublico {
  id: string
  nome: string
  email: string
}

export interface Quadro {
  id: string
  nome: string
  fundo: string
  favorito: boolean
  dono_id: string
  obra_id: string | null
  criado_em: string
  atualizado_em: string
}

export interface QuadroListagem extends Quadro {
  membros: { usuario_id: string }[]
  total_colunas: number
  total_cartoes: number
}

export interface QuadroMembro {
  quadro_id: string
  usuario_id: string
  papel: 'ADMIN' | 'MEMBRO'
  usuario: UsuarioPublico
}

export interface Etiqueta {
  id: string
  quadro_id: string
  nome: string | null
  cor: CorEtiqueta
}

export interface CartaoEtiqueta {
  cartao_id: string
  etiqueta_id: string
  etiqueta: Etiqueta
}

export interface CartaoMembro {
  cartao_id: string
  usuario_id: string
  usuario: UsuarioPublico
}

export interface ChecklistItem {
  id: string
  checklist_id: string
  texto: string
  concluido: boolean
  posicao: number
}

export interface Checklist {
  id: string
  cartao_id: string
  titulo: string
  posicao: number
  itens: ChecklistItem[]
}

export interface Cartao {
  id: string
  coluna_id: string
  titulo: string
  descricao: string | null
  posicao: number
  data_entrega: string | null
  concluido: boolean
  criado_por_id: string
  criado_em: string
  atualizado_em: string
  etiquetas: CartaoEtiqueta[]
  membros: CartaoMembro[]
  checklists: Checklist[]
  comentarios: Comentario[]
  anexos: AnexoCartao[]
}

export interface Comentario {
  id: string
  cartao_id: string
  autor_id: string
  texto: string
  criado_em: string
  atualizado_em: string
  autor: UsuarioPublico
}

export interface AnexoCartao {
  id: string
  cartao_id: string
  caminho_arquivo: string
  nome_original: string
  mime_type: string
  criado_em: string
  atualizado_em: string
}

export interface Coluna {
  id: string
  quadro_id: string
  titulo: string
  posicao: number
  cartoes: Cartao[]
}

export interface QuadroCompleto extends Quadro {
  membros: QuadroMembro[]
  etiquetas: Etiqueta[]
  colunas: Coluna[]
}

export interface FiltroQuadro {
  palavraChave: string
  membros: string[]
  semMembros: boolean
  mim: boolean
  etiquetas: string[]
  semEtiquetas: boolean
  data: 'TODAS' | 'SEM_DATA' | 'ATRASADO' | 'PROXIMO_24H' | 'PROXIMA_SEMANA'
}

export const FILTRO_VAZIO: FiltroQuadro = {
  palavraChave: '',
  membros: [],
  semMembros: false,
  mim: false,
  etiquetas: [],
  semEtiquetas: false,
  data: 'TODAS',
}

export function filtroAtivo(f: FiltroQuadro): boolean {
  return (
    f.palavraChave.trim() !== '' ||
    f.membros.length > 0 ||
    f.semMembros ||
    f.mim ||
    f.etiquetas.length > 0 ||
    f.semEtiquetas ||
    f.data !== 'TODAS'
  )
}

export function cartaoPassaFiltro(cartao: Cartao, f: FiltroQuadro, usuarioId: string): boolean {
  if (f.palavraChave.trim()) {
    const kw = f.palavraChave.toLowerCase()
    const emTitulo = cartao.titulo.toLowerCase().includes(kw)
    const emDescricao = (cartao.descricao ?? '').toLowerCase().includes(kw)
    if (!emTitulo && !emDescricao) return false
  }
  if (f.semMembros && cartao.membros.length > 0) return false
  if (f.mim && !cartao.membros.some((m) => m.usuario_id === usuarioId)) return false
  if (f.membros.length > 0 && !cartao.membros.some((m) => f.membros.includes(m.usuario_id))) return false
  if (f.semEtiquetas && cartao.etiquetas.length > 0) return false
  if (f.etiquetas.length > 0 && !cartao.etiquetas.some((ce) => f.etiquetas.includes(ce.etiqueta_id))) return false

  if (f.data !== 'TODAS') {
    if (f.data === 'SEM_DATA' && cartao.data_entrega) return false
    if (f.data === 'ATRASADO') {
      if (!cartao.data_entrega || cartao.concluido) return false
      if (new Date(cartao.data_entrega).getTime() > Date.now()) return false
    }
    if (f.data === 'PROXIMO_24H') {
      if (!cartao.data_entrega) return false
      const diff = new Date(cartao.data_entrega).getTime() - Date.now()
      if (diff < 0 || diff > 24 * 60 * 60 * 1000) return false
    }
    if (f.data === 'PROXIMA_SEMANA') {
      if (!cartao.data_entrega) return false
      const diff = new Date(cartao.data_entrega).getTime() - Date.now()
      if (diff < 0 || diff > 7 * 24 * 60 * 60 * 1000) return false
    }
  }
  return true
}
