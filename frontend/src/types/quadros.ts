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
  criado_em: string
  atualizado_em: string
}

export interface QuadroListagem extends Quadro {
  membros: { usuario_id: string }[]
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
  comentarios: { id: string }[]
  anexos: { id: string }[]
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
