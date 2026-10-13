import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: Inicio,
})

function Inicio() {
  return (
    <main className="grade-tecnica flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-xl rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-8 text-center shadow-[0_1px_2px_rgb(20_22_26_/_0.04)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[10px] bg-[var(--cor-primaria)] text-xl font-semibold text-white">
          F
        </div>
        <h1 className="text-2xl">FlowGE</h1>
        <p className="mt-2 text-[var(--cor-texto-suave)]">
          Gestão profissional para engenharia civil: obras, tarefas, materiais e relatórios em um só lugar.
        </p>
        <p className="mt-6 text-xs uppercase tracking-wider text-[var(--cor-texto-fraco)]">
          Base do projeto configurada — próxima etapa: autenticação.
        </p>
      </section>
    </main>
  )
}
