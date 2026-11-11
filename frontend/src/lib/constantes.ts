/** Constantes e rótulos em pt-BR para a interface. */

export const ROTULOS_STATUS_OBRA: Record<string, string> = {
  PLANEJAMENTO: 'Planejamento',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDA: 'Concluída',
  PAUSADA: 'Pausada',
}

export const ROTULOS_STATUS_ETAPA: Record<string, string> = {
  PENDENTE: 'Pendente',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDA: 'Concluída',
}

export const ROTULOS_STATUS_TAREFA: Record<string, string> = {
  A_FAZER: 'A fazer',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDA: 'Concluída',
}

export const ROTULOS_STATUS_OCORRENCIA: Record<string, string> = {
  ABERTA: 'Aberta',
  EM_ANALISE: 'Em análise',
  RESOLVIDA: 'Resolvida',
}

export const ROTULOS_PRIORIDADE: Record<string, string> = {
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
  URGENTE: 'Urgente',
}

export const ROTULOS_PAPEL: Record<string, string> = {
  SUPERADMIN: 'Super Admin',
  ADMIN: 'Administrador',
  ENGENHEIRO: 'Engenheiro',
  TECNICO: 'Técnico',
}

export const ROTULOS_PLANO: Record<string, string> = {
  FREE: 'Gratuito',
  PRO: 'Profissional',
}

export const COR_STATUS_OBRA: Record<string, string> = {
  PLANEJAMENTO: 'bg-blue-100 text-blue-800',
  EM_ANDAMENTO: 'bg-amber-100 text-amber-800',
  CONCLUIDA: 'bg-emerald-100 text-emerald-800',
  PAUSADA: 'bg-gray-100 text-gray-700',
}

export const COR_STATUS_ETAPA: Record<string, string> = {
  PENDENTE: 'bg-gray-100 text-gray-700',
  EM_ANDAMENTO: 'bg-blue-100 text-blue-800',
  CONCLUIDA: 'bg-emerald-100 text-emerald-800',
}

export const COR_STATUS_TAREFA: Record<string, string> = {
  A_FAZER: 'bg-gray-100 text-gray-700',
  EM_ANDAMENTO: 'bg-blue-100 text-blue-800',
  CONCLUIDA: 'bg-emerald-100 text-emerald-800',
}

export const COR_STATUS_OCORRENCIA: Record<string, string> = {
  ABERTA: 'bg-red-100 text-red-800',
  EM_ANALISE: 'bg-amber-100 text-amber-800',
  RESOLVIDA: 'bg-emerald-100 text-emerald-800',
}

export const COR_PRIORIDADE: Record<string, string> = {
  BAIXA: 'bg-gray-100 text-gray-600',
  MEDIA: 'bg-blue-100 text-blue-700',
  ALTA: 'bg-amber-100 text-amber-800',
  URGENTE: 'bg-red-100 text-red-800',
}