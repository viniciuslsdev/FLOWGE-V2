/** Página de lista de quadros: grade de cards + criação. */

import { useEffect, useState, useCallback } from 'react'
import { Plus, X, Star, Workflow } from 'lucide-react'
import { quadrosApi } from '../services/quadros'
import type { QuadroListagem } from '../types/quadros'

/** Cores de destaque por quadro — só a faixa e o ícone usam a cor. */
const FUNDOS: Record<string, { cor: string; gradiente: string }> = {
  'azul-1': { cor: '#3B6EA5', gradiente: 'linear-gradient(135deg, #3B6EA5 0%, #27507C 100%)' },
  'verde-1': { cor: '#2E8B6B', gradiente: 'linear-gradient(135deg, #2E8B6B 0%, #1D6449 100%)' },
  'roxo-1': { cor: '#7C5CBF', gradiente: 'linear-gradient(135deg, #7C5CBF 0%, #573F8C 100%)' },
  'laranja-1': { cor: '#D97706', gradiente: 'linear-gradient(135deg, #D97706 0%, #A35505 100%)' },
  'cinza-1': { cor: '#5A6472', gradiente: 'linear-gradient(135deg, #5A6472 0%, #3D4550 100%)' },
  'teal-1': { cor: '#0E8C8C', gradiente: 'linear-gradient(135deg, #0E8C8C 0%, #0A6363 100%)' },
  'rosa-1': { cor: '#C2557E', gradiente: 'linear-gradient(135deg, #C2557E 0%, #963A5B 100%)' },
}

const PADRAO = FUNDOS['azul-1']!

export function obterCorQuadro(fundo: string): string {
  return FUNDOS[fundo]?.cor ?? PADRAO.cor
}

export function obterFundoQuadro(fundo: string): string {
  return FUNDOS[fundo]?.gradiente ?? PADRAO.gradiente
}

export function QuadrosPage({ obraId }: { obraId?: string }) {
  const [quadros, setQuadros] = useState<QuadroListagem[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [criando, setCriando] = useState(false)
  const [nomeNovo, setNomeNovo] = useState('')

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCarregando(true)
    try {
      const { quadros } = await quadrosApi.listar({ cache: !silencioso, obraId })
      setQuadros(quadros)
      setErro('')
    } catch (err) {
      if (!silencioso) {
        setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar quadros.')
      }
    } finally {
      if (!silencioso) setCarregando(false)
    }
  }, [obraId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  useEffect(() => {
    const revalidar = () => {
      if (document.visibilityState === 'visible') void carregar(true)
    }
    const intervalo = window.setInterval(revalidar, 15000)
    window.addEventListener('focus', revalidar)
    document.addEventListener('visibilitychange', revalidar)
    return () => {
      window.clearInterval(intervalo)
      window.removeEventListener('focus', revalidar)
      document.removeEventListener('visibilitychange', revalidar)
    }
  }, [carregar])

  const criar = async () => {
    const nome = nomeNovo.trim()
    if (!nome) return
    if (!obraId) {
      setErro('Abra a obra para criar um quadro.')
      return
    }

    const otimista: QuadroListagem = {
      id: `temp-${Date.now()}`,
      nome,
      fundo: 'azul-1',
      favorito: false,
      dono_id: '',
      obra_id: obraId,
      criado_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
      membros: [],
      total_colunas: 0,
      total_cartoes: 0,
    }

    setQuadros((qs) => [otimista, ...qs])
    setNomeNovo('')
    setCriando(false)
    setErro('')

    try {
      const { quadro } = await quadrosApi.criar({ nome, obra_id: obraId })
      setQuadros((qs) =>
        qs.map((q) =>
          q.id === otimista.id
            ? { ...quadro, membros: [{ usuario_id: quadro.dono_id }], total_colunas: 0, total_cartoes: 0 }
            : q,
        ),
      )
    } catch (err) {
      setQuadros((qs) => qs.filter((q) => q.id !== otimista.id))
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao criar quadro.')
    }
  }

  const totalListas = quadros.reduce((s, q) => s + (q.total_colunas ?? 0), 0)
  const totalCartoes = quadros.reduce((s, q) => s + (q.total_cartoes ?? 0), 0)

  return (
    <div className="kanban kanban-lista">
      <div className="kanban-lista-cabecalho">
        <div>
          <h1 className="kanban-lista-titulo">Quadros</h1>
          <p className="kanban-lista-subtitulo">
            {quadros.length === 0
              ? 'Organize as etapas e os cartões de cada frente de trabalho.'
              : `${quadros.length} ${quadros.length === 1 ? 'quadro' : 'quadros'} · ${totalListas} ${
                  totalListas === 1 ? 'etapa' : 'etapas'
                } · ${totalCartoes} ${totalCartoes === 1 ? 'cartão' : 'cartões'}`}
          </p>
        </div>
        <button type="button" className="kanban-btn" onClick={() => setCriando((v) => !v)}>
          <Plus size={16} />
          Novo quadro
        </button>
      </div>

      {criando && (
        <div className="kanban-lista-form">
          <input
            value={nomeNovo}
            autoFocus
            placeholder="Nome do quadro"
            onChange={(e) => setNomeNovo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void criar()
              if (e.key === 'Escape') setCriando(false)
            }}
          />
          <button type="button" className="kanban-btn" onClick={() => void criar()}>
            Criar quadro
          </button>
          <button type="button" className="kanban-btn-icon" onClick={() => setCriando(false)} title="Cancelar">
            <X size={18} />
          </button>
        </div>
      )}

      {erro && (
        <div
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            borderRadius: 8,
            background: 'var(--cor-perigo-suave)',
            color: 'var(--cor-perigo)',
            fontSize: 14,
          }}
        >
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="kanban-lista-grade">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="kanban-esqueleto-cartao" style={{ minHeight: 148, borderRadius: 14 }} />
          ))}
        </div>
      ) : quadros.length === 0 ? (
        <div className="kanban-lista-vazio">
          <Workflow size={32} />
          <p>Nenhum quadro ainda. Crie o primeiro para começar a organizar o trabalho.</p>
          <button type="button" className="kanban-btn" onClick={() => setCriando(true)}>
            <Plus size={16} />
            Criar quadro
          </button>
        </div>
      ) : (
        <div className="kanban-lista-grade">
          {quadros.map((q) => {
            const cor = obterCorQuadro(q.fundo)
            const listas = q.total_colunas ?? 0
            const cartoes = q.total_cartoes ?? 0
            const pendente = q.id.startsWith('temp-')
            return (
              <a
                key={q.id}
                href={pendente ? undefined : `/quadros/${q.id}`}
                className="kanban-card-quadro"
                aria-label={pendente ? `Criando quadro ${q.nome}` : `Abrir fluxo ${q.nome}`}
                aria-disabled={pendente}
                onClick={pendente ? (e) => e.preventDefault() : undefined}
                style={pendente ? { opacity: 0.7, pointerEvents: 'none' } : undefined}
              >
                <span className="kanban-card-quadro-faixa" style={{ background: cor }} />
                <div className="kanban-card-quadro-topo">
                  <span className="kanban-card-quadro-icone" style={{ background: cor }}>
                    <Workflow size={19} />
                  </span>
                  {q.favorito && (
                    <span className="kanban-card-quadro-favorito" title="Favorito">
                      <Star size={16} fill="currentColor" />
                    </span>
                  )}
                </div>
                <h2 className="kanban-card-quadro-nome">{q.nome}</h2>
                <div className="kanban-card-quadro-meta">
                  <span>
                    {listas} {listas === 1 ? 'etapa' : 'etapas'}
                  </span>
                  <span aria-hidden>·</span>
                  <span>
                    {cartoes} {cartoes === 1 ? 'cartão' : 'cartões'}
                  </span>
                </div>
              </a>
            )
          })}
        </div>
      )}
    </div>
  )
}
