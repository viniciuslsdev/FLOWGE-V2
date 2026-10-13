import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$')({
  component: NaoEncontrada,
})

function NaoEncontrada() {
  return (
    <main className="grade-tecnica flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-md rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-8 text-center">
        <p className="text-xs uppercase tracking-wider text-[var(--cor-texto-fraco)]">Erro 404</p>
        <h1 className="mt-2 text-xl">Página não encontrada</h1>
        <p className="mt-2 text-[var(--cor-texto-suave)]">O endereço acessado não existe no FlowGE.</p>
        <a
          href="/"
          className="mt-6 inline-flex h-9 items-center rounded-[8px] bg-[var(--cor-primaria)] px-4 text-sm font-medium text-white no-underline hover:bg-[var(--cor-primaria-forte)]"
        >
          Voltar ao início
        </a>
      </section>
    </main>
  )
}
