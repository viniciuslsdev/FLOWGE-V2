/** Tipos compartilhados do resumo de uma obra. */

export interface EtapaObra {
  id: string
  obra_id: string
  nome: string
  ordem: number
  status: string
  data_prevista: string | null
}

export interface MembroObra {
  obra_id: string
  usuario_id: string
  funcao: string
  usuario: {
    id: string
    nome: string
    email: string
    profissao: string
    papel: string
  }
}

export interface ResumoObra {
  obra: {
    id: string
    nome: string
    cliente: string
    endereco: string
    cidade: string
    uf: string
    descricao: string | null
    status: string
    data_inicio: string
    prazo_final: string
    orcamento: number
    valor_executado: number
    dono_id: string
    dono: { id: string; nome: string }
  }
  progresso: number
  etapas: EtapaObra[]
  membros: MembroObra[]
  contagens: {
    etapas: number
    etapasConcluidas: number
    tarefas: number
    ocorrenciasAbertas: number
  }
}
