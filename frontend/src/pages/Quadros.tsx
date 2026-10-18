/** Página de lista de quadros: grade de miniaturas + criação. */

import { useEffect, useState, useCallback } from 'react'
import { Plus, X, Star } from 'lucide-react'
import { quadrosApi } from '../services/quadros'
import type { QuadroListagem } from '../types/quadros'

const FUNDOS: Record<string, string> = {
  'azul-1': 'linear-gradient(135deg, #0C4A94 0%, #0A2E5F 100%)',
  'verde-1': 'linear-gradient(135deg, #0A5C36 0%, #063D24 100%)',
  'roxo-1': 'linear-gradient(135deg, #4A1D96 0%, #2E0F5F 100%)',
  'laranja-1': 'linear-gradient(135deg, #C2410C 0%, #7C2D12 100%)',
  'cinza-1': 'linear-gradient(135deg, #334155 0%, #1E293B 100%)',
}

export function obterFundoQuadro(fundo: string): string {
  return FUNDOS[fundo] ?? FUNDOS['azul-1'] ?? 'linear-gradient(135deg, #0C4A94 0%, #0A2E5F 100%)'
}

export function QuadrosPage() {
  const [quadros, setQuadros] = useState<QuadroListagem[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [criando, setCriando] = useState(false)
  const [nomeNovo, setNomeNovo] = useState('')

  const carregar = useCallback(async () => {
    try {
      setCarregando(true)
      const { quadros } = await quadrosApi.listar()
      setQuadros(quadros)
      setErro('')
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar quadros.')
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const criar = async () => {
    const nome = nomeNovo.trim()
    if (!nome) return
    try {
      const { quadro } = await quadrosApi.criar({ nome })
      setQuadros((qs) => [{ ...quadro, membros: [{ usuario_id: quadro.dono_id }] }, ...qs])
      setNomeNovo('')
      setCriando(false)
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao criar quadro.')
    }
  }

  return (
    <div className="kanban kanban-lista">
      <div className="kanban-lista-cabecalho">
        <h1 className="kanban-lista-titulo">Quadros</h1>
        <button type="button" className="kanban-btn kanban-btn-primario" onClick={() => setCriando(true)}>
          <Plus size={16} />
          Novo quadro
        </button>
      </div>

      {criando && (
        <div style={{ marginBottom: 20, display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            value={nomeNovo}
            autoFocus
            placeholder="Nome do quadro"
            onChange={(e) => setNomeNovo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void criar()
              if (e.key === 'Escape') setCriando(false)
            }}
            style={{
              flex: 1,
              maxWidth: 360,
              padding: '8px 12px',
              border: 'none',
              borderRadius: 3,
              background: '#22272B',
              boxShadow: 'inset 0 0 0 2px #579DFF',
              color: '#B6C2CF',
              fontSize: 14,
              outline: 'none',
            }}
          />
          <button type="button" className="kanban-btn kanban-btn-primario" onClick={() => void criar()}>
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
            background: 'rgba(248,113,104,0.15)',
            color: '#F87168',
            fontSize: 14,
          }}
        >
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="kanban-lista-grade">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="kanban-esqueleto-cartao"
              style={{ height: 120, borderRadius: 12, margin: 0 }}
            />
          ))}
        </div>
      ) : quadros.length === 0 ? (
        <p style={{ color: '#9FADBC', fontSize: 14 }}>Nenhum quadro ainda. Crie o primeiro!</p>
      ) : (
        <div className="kanban-lista-grade">
          {quadros.map((q) => (
            <a key={q.id} href={`/quadros/${q.id}`} className="kanban-card-quadro" style={{ background: obterFundoQuadro(q.fundo) }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', width: '100%' }}>
                <span className="kanban-card-quadro-nome">{q.nome}</span>
                {q.favorito && (
                  <span className="kanban-card-quadro-favorito">
                    <Star size={16} fill="currentColor" />
                  </span>
                )}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
