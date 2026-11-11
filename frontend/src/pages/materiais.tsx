/** Página de materiais e fornecedores. */

import { useEffect, useState, useCallback, type FormEvent } from 'react'
import { api } from '../services/api'
import { Plus, Package, Truck } from 'lucide-react'

interface Obra { id: string; nome: string }

interface Fornecedor { id: string; nome: string; tipo: string | null; contato: string | null; email: string | null; telefone: string | null; cnpj: string | null }

interface Material {
  id: string
  nome: string
  unidade: string
  quantidade_estoque: number
  quantidade_minima: number
  preco_unitario: number | null
  fornecedor: { id: string; nome: string } | null
}

export function MateriaisPage({ obraId }: { obraId?: string }) {
  const [obras, setObras] = useState<Obra[]>([])
  const [obraSel, setObraSel] = useState(obraId ?? '')
  const [aba, setAba] = useState<'materiais' | 'fornecedores'>('materiais')
  const [materiais, setMateriais] = useState<Material[]>([])
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [mostrarMat, setMostrarMat] = useState(false)
  const [mostrarFor, setMostrarFor] = useState(false)
  const [formMat, setFormMat] = useState({ nome: '', unidade: 'un', quantidade_estoque: '', quantidade_minima: '', preco_unitario: '', fornecedor_id: '' })
  const [formFor, setFormFor] = useState({ nome: '', tipo: '', contato: '', email: '', telefone: '', cnpj: '' })

  useEffect(() => {
    if (obraId) return
    api.get<{ obras: Obra[] }>('/obras').then((r) => setObras(r.obras)).catch(() => {})
  }, [obraId])

  const carregar = useCallback(async () => {
    if (!obraSel) { setMateriais([]); setFornecedores([]); return }
    setCarregando(true)
    try {
      const [rm, rf] = await Promise.all([
        api.get<{ materiais: Material[] }>(`/materiais?obraId=${obraSel}`),
        api.get<{ fornecedores: Fornecedor[] }>(`/fornecedores?obraId=${obraSel}`),
      ])
      setMateriais(rm.materiais)
      setFornecedores(rf.fornecedores)
      setErro('')
    } catch (err) { setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar.') }
    finally { setCarregando(false) }
  }, [obraSel])

  useEffect(() => { carregar() }, [carregar])

  async function criarMat(e: FormEvent) {
    e.preventDefault()
    try {
      await api.post('/materiais', {
        obra_id: obraSel,
        nome: formMat.nome,
        unidade: formMat.unidade,
        quantidade_estoque: Number(formMat.quantidade_estoque),
        quantidade_minima: Number(formMat.quantidade_minima) || 0,
        preco_unitario: formMat.preco_unitario ? Number(formMat.preco_unitario) : undefined,
        fornecedor_id: formMat.fornecedor_id || undefined,
      })
      setMostrarMat(false)
      setFormMat({ nome: '', unidade: 'un', quantidade_estoque: '', quantidade_minima: '', preco_unitario: '', fornecedor_id: '' })
      carregar()
    } catch (err) { alert((err as { mensagem?: string }).mensagem ?? 'Erro ao criar material.') }
  }

  async function criarFor(e: FormEvent) {
    e.preventDefault()
    try {
      await api.post('/fornecedores', {
        obra_id: obraSel,
        nome: formFor.nome,
        tipo: formFor.tipo || undefined,
        contato: formFor.contato || undefined,
        email: formFor.email || undefined,
        telefone: formFor.telefone || undefined,
        cnpj: formFor.cnpj || undefined,
      })
      setMostrarFor(false)
      setFormFor({ nome: '', tipo: '', contato: '', email: '', telefone: '', cnpj: '' })
      carregar()
    } catch (err) { alert((err as { mensagem?: string }).mensagem ?? 'Erro ao criar fornecedor.') }
  }

  async function excluirMat(id: string) { if (!confirm('Excluir material?')) return; try { await api.delete(`/materiais/${id}`); carregar() } catch (e) { alert((e as { mensagem?: string }).mensagem) } }
  async function excluirFor(id: string) { if (!confirm('Excluir fornecedor?')) return; try { await api.delete(`/fornecedores/${id}`); carregar() } catch (e) { alert((e as { mensagem?: string }).mensagem) } }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Materiais & Fornecedores</h1>
          <p className="text-sm text-[var(--cor-texto-suave)]">Controle de estoque e fornecedores por obra</p>
        </div>
        {obraSel && (
          <button onClick={() => aba === 'materiais' ? setMostrarMat(!mostrarMat) : setMostrarFor(!mostrarFor)} className="flex items-center gap-2 rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]">
            <Plus className="h-4 w-4" /> Novo {aba === 'materiais' ? 'material' : 'fornecedor'}
          </button>
        )}
      </div>

      {!obraId && (
        <select value={obraSel} onChange={(e) => setObraSel(e.target.value)} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
          <option value="">Selecione uma obra</option>
          {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
      )}

      <div className="flex gap-2">
        <button onClick={() => setAba('materiais')} className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium ${aba === 'materiais' ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]' : 'border-[var(--cor-borda)] bg-[var(--cor-superficie)] text-[var(--cor-texto-suave)]'}`}>Materiais</button>
        <button onClick={() => setAba('fornecedores')} className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium ${aba === 'fornecedores' ? 'border-[var(--cor-primaria)] bg-[var(--cor-primaria-suave)] text-[var(--cor-primaria)]' : 'border-[var(--cor-borda)] bg-[var(--cor-superficie)] text-[var(--cor-texto-suave)]'}`}>Fornecedores</button>
      </div>

      {erro && <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}

      {!obraSel ? (
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--cor-borda)] py-16">
          <Package className="mb-3 h-10 w-10 text-[var(--cor-texto-fraco)]" />
          <p className="text-sm text-[var(--cor-texto-suave)]">Selecione uma obra.</p>
        </div>
      ) : carregando ? (
        <div className="py-10 text-center text-sm text-[var(--cor-texto-suave)]">Carregando…</div>
      ) : (
        <>
          {aba === 'materiais' && (
            <>
              {mostrarMat && (
                <form onSubmit={criarMat} className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <input required placeholder="Nome *" value={formMat.nome} onChange={(e) => setFormMat({ ...formMat, nome: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input required placeholder="Unidade (un, kg, m²) *" value={formMat.unidade} onChange={(e) => setFormMat({ ...formMat, unidade: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input required type="number" step="0.001" min="0" placeholder="Qtd em estoque *" value={formMat.quantidade_estoque} onChange={(e) => setFormMat({ ...formMat, quantidade_estoque: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input type="number" step="0.001" min="0" placeholder="Qtd mínima" value={formMat.quantidade_minima} onChange={(e) => setFormMat({ ...formMat, quantidade_minima: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input type="number" step="0.01" min="0" placeholder="Preço unitário" value={formMat.preco_unitario} onChange={(e) => setFormMat({ ...formMat, preco_unitario: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <select value={formMat.fornecedor_id} onChange={(e) => setFormMat({ ...formMat, fornecedor_id: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]">
                      <option value="">Sem fornecedor</option>
                      {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                    </select>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button type="submit" className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]">Criar</button>
                    <button type="button" onClick={() => setMostrarMat(false)} className="rounded-[8px] border border-[var(--cor-borda)] px-4 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]">Cancelar</button>
                  </div>
                </form>
              )}
              <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
                {materiais.length === 0 ? <p className="p-4 text-sm text-[var(--cor-texto-fraco)]">Nenhum material cadastrado.</p> : (
                  <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                    <thead><tr className="border-b border-[var(--cor-borda)] text-left text-xs text-[var(--cor-texto-suave)]"><th className="px-4 py-2 font-medium">Nome</th><th className="px-4 py-2 font-medium">Unidade</th><th className="px-4 py-2 text-right font-medium">Qtd</th><th className="px-4 py-2 text-right font-medium">Mín.</th><th className="px-4 py-2 font-medium">Fornecedor</th><th className="px-4 py-2" /></tr></thead>
                    <tbody className="divide-y divide-[var(--cor-borda)]">
                      {materiais.map((m) => (
                        <tr key={m.id}>
                          <td className="px-4 py-2.5 font-medium">{m.nome}</td>
                          <td className="px-4 py-2.5 text-xs">{m.unidade}</td>
                          <td className="px-4 py-2.5 text-right">{Number(m.quantidade_estoque)}</td>
                          <td className="px-4 py-2.5 text-right text-xs">{Number(m.quantidade_minima)}</td>
                          <td className="px-4 py-2.5 text-xs text-[var(--cor-texto-suave)]">{m.fornecedor?.nome ?? '—'}</td>
                          <td className="px-4 py-2.5 text-right"><button onClick={() => excluirMat(m.id)} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600"><svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
            </div>
                )}
              </div>
            </>
          )}

          {aba === 'fornecedores' && (
            <>
              {mostrarFor && (
                <form onSubmit={criarFor} className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)] p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <input required placeholder="Nome *" value={formFor.nome} onChange={(e) => setFormFor({ ...formFor, nome: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input placeholder="Tipo (ex: Construtora)" value={formFor.tipo} onChange={(e) => setFormFor({ ...formFor, tipo: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input placeholder="Contato" value={formFor.contato} onChange={(e) => setFormFor({ ...formFor, contato: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input type="email" placeholder="E-mail" value={formFor.email} onChange={(e) => setFormFor({ ...formFor, email: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input placeholder="Telefone" value={formFor.telefone} onChange={(e) => setFormFor({ ...formFor, telefone: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                    <input placeholder="CNPJ" value={formFor.cnpj} onChange={(e) => setFormFor({ ...formFor, cnpj: e.target.value })} className="rounded-[8px] border border-[var(--cor-borda)] bg-[var(--cor-fundo)] px-3 py-2 text-sm outline-none focus:border-[var(--cor-primaria)]" />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button type="submit" className="rounded-[8px] bg-[var(--cor-primaria)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--cor-primaria-forte)]">Criar</button>
                    <button type="button" onClick={() => setMostrarFor(false)} className="rounded-[8px] border border-[var(--cor-borda)] px-4 py-2 text-sm font-medium hover:bg-[var(--cor-hover)]">Cancelar</button>
                  </div>
                </form>
              )}
              <div className="rounded-[12px] border border-[var(--cor-borda)] bg-[var(--cor-superficie)]">
                {fornecedores.length === 0 ? <p className="p-4 text-sm text-[var(--cor-texto-fraco)]">Nenhum fornecedor cadastrado.</p> : (
                  <ul className="divide-y divide-[var(--cor-borda)]">
                    {fornecedores.map((f) => (
                      <li key={f.id} className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Truck className="h-5 w-5 text-[var(--cor-texto-fraco)]" />
                          <div>
                            <div className="text-sm font-medium">{f.nome}</div>
                            <div className="text-xs text-[var(--cor-texto-fraco)]">{f.tipo} {f.contato && `· ${f.contato}`} {f.telefone && `· ${f.telefone}`}</div>
                          </div>
                        </div>
                        <button onClick={() => excluirFor(f.id)} className="rounded p-1 text-[var(--cor-texto-fraco)] hover:bg-red-50 hover:text-red-600">
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
