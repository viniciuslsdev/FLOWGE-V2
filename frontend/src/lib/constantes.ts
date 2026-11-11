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
  PLANEJAMENTO: 'bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]',
  EM_ANDAMENTO: 'bg-[var(--cor-atencao-suave)] text-[var(--cor-atencao)]',
  CONCLUIDA: 'bg-[var(--cor-sucesso-suave)] text-[var(--cor-sucesso)]',
  PAUSADA: 'bg-[var(--cor-superficie-3)] text-[var(--cor-texto-suave)]',
}

export const COR_STATUS_ETAPA: Record<string, string> = {
  PENDENTE: 'bg-[var(--cor-superficie-3)] text-[var(--cor-texto-suave)]',
  EM_ANDAMENTO: 'bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]',
  CONCLUIDA: 'bg-[var(--cor-sucesso-suave)] text-[var(--cor-sucesso)]',
}

export const COR_STATUS_TAREFA: Record<string, string> = {
  A_FAZER: 'bg-[var(--cor-superficie-3)] text-[var(--cor-texto-suave)]',
  EM_ANDAMENTO: 'bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]',
  CONCLUIDA: 'bg-[var(--cor-sucesso-suave)] text-[var(--cor-sucesso)]',
}

export const COR_STATUS_OCORRENCIA: Record<string, string> = {
  ABERTA: 'bg-[var(--cor-perigo-suave)] text-[var(--cor-perigo)]',
  EM_ANALISE: 'bg-[var(--cor-atencao-suave)] text-[var(--cor-atencao)]',
  RESOLVIDA: 'bg-[var(--cor-sucesso-suave)] text-[var(--cor-sucesso)]',
}

export const COR_PRIORIDADE: Record<string, string> = {
  BAIXA: 'bg-[var(--cor-superficie-3)] text-[var(--cor-texto-suave)]',
  MEDIA: 'bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]',
  ALTA: 'bg-[var(--cor-atencao-suave)] text-[var(--cor-atencao)]',
  URGENTE: 'bg-[var(--cor-perigo-suave)] text-[var(--cor-perigo)]',
}