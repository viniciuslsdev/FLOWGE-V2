/** Páginas simples ainda não implementadas (calendário, documentos, equipes, relatórios). */

import { Calendar, FolderOpen, Users, FileText } from 'lucide-react'

function EmConstrucao({ titulo, descricao, icone }: { titulo: string; descricao: string; icone: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="rotulo-tecnico">FlowGE · Módulo</div>
        <h1 className="titulo-pagina mt-1">{titulo}</h1>
        <p className="subtitulo-pagina">{descricao}</p>
      </div>
      <div className="flex flex-col items-center justify-center painel-plano border-dashed py-20">
        <div className="mb-3 text-[var(--cor-texto-fraco)]">{icone}</div>
        <p className="text-sm font-medium text-[var(--cor-texto-suave)]">Em construção</p>
        <p className="mt-1 text-xs text-[var(--cor-texto-fraco)]">Esta funcionalidade estará disponível em breve.</p>
      </div>
    </div>
  )
}

export function CalendarioPage() {
  return <EmConstrucao titulo="Calendário" descricao="Visualize prazos e eventos das obras" icone={<Calendar className="h-10 w-10" />} />
}

export function DocumentosPage() {
  return <EmConstrucao titulo="Documentos" descricao="Gerencie arquivos e documentos das obras" icone={<FolderOpen className="h-10 w-10" />} />
}

export function EquipesPage() {
  return <EmConstrucao titulo="Equipes" descricao="Gerencie membros e permissões" icone={<Users className="h-10 w-10" />} />
}

export function RelatoriosPage() {
  return <EmConstrucao titulo="Relatórios" descricao="Relatórios de progresso, custos e desempenho" icone={<FileText className="h-10 w-10" />} />
}