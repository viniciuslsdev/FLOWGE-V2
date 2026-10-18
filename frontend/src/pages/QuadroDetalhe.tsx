/** Página do quadro (estilo Trello): cabeçalho + colunas + cartões. */

import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertTriangle } from 'lucide-react'
import { quadrosApi } from '../services/quadros'
import type { QuadroCompleto } from '../types/quadros'
import { CabecalhoQuadro } from '../components/kanban/CabecalhoQuadro'
import { ColunaKanban } from '../components/kanban/ColunaKanban'
import { ComposerColuna } from '../components/kanban/ComposerColuna'

export function QuadroDetalhePage() {
  const { quadroId } = useParams({ from: '/_app/quadros/$quadroId' })
  const navigate = useNavigate()
  const [quadro, setQuadro] = useState<QuadroCompleto | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [erroAcao, setErroAcao] = useState('')

  const carregar = useCallback(async () => {
    try {
      setCarregando(true)
      setErro('')
      const { quadro } = await quadrosApi.buscar(quadroId)
      setQuadro(quadro)
    } catch (err) {
      setErro((err as { mensagem?: string }).mensagem ?? 'Erro ao carregar o quadro.')
    } finally {
      setCarregando(false)
    }
  }, [quadroId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const tratarErro = (err: unknown, fallback: string) => {
    setErroAcao((err as { mensagem?: string }).mensagem ?? fallback)
  }

  // ------------------------------------------------------------- quadro

  const renomearQuadro = async (nome: string) => {
    try {
      const { quadro: atualizado } = await quadrosApi.atualizar(quadroId, { nome })
      setQuadro((q) => (q ? { ...q, ...atualizado } : q))
      setErroAcao('')
    } catch (err) {
      tratarErro(err, 'Erro ao renomear o quadro.')
    }
  }

  const alternarFavorito = async () => {
    if (!quadro) return
    try {
      const { quadro: atualizado } = await quadrosApi.atualizar(quadroId, { favorito: !quadro.favorito })
      setQuadro((q) => (q ? { ...q, ...atualizado } : q))
    } catch (err) {
      tratarErro(err, 'Erro ao favoritar o quadro.')
    }
  }

  const excluirQuadro = async () => {
    if (!window.confirm('Tem certeza que deseja excluir este quadro?')) return
    try {
      await quadrosApi.excluir(quadroId)
      navigate({ to: '/quadros' })
    } catch (err) {
      tratarErro(err, 'Erro ao excluir o quadro.')
    }
  }

  // ------------------------------------------------------------- colunas

  const criarColuna = async (titulo: string) => {
    try {
      const { coluna } = await quadrosApi.criarColuna(quadroId, titulo)
      setQuadro((q) => (q ? { ...q, colunas: [...q.colunas, { ...coluna, cartoes: [] }] } : q))
      setErroAcao('')
    } catch (err) {
      tratarErro(err, 'Erro ao criar a lista.')
    }
  }

  const renomearColuna = async (colunaId: string, titulo: string) => {
    try {
      const { coluna } = await quadrosApi.atualizarColuna(colunaId, { titulo })
      setQuadro((q) =>
        q ? { ...q, colunas: q.colunas.map((c) => (c.id === colunaId ? { ...c, titulo: coluna.titulo } : c)) } : q,
      )
    } catch (err) {
      tratarErro(err, 'Erro ao renomear a lista.')
    }
  }

  const excluirColuna = async (colunaId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta lista?')) return
    try {
      await quadrosApi.excluirColuna(colunaId)
      setQuadro((q) => (q ? { ...q, colunas: q.colunas.filter((c) => c.id !== colunaId) } : q))
    } catch (err) {
      tratarErro(err, 'Erro ao excluir a lista.')
    }
  }

  // ------------------------------------------------------------- cartões

  const criarCartao = async (colunaId: string, titulo: string) => {
    try {
      const { cartao } = await quadrosApi.criarCartao(colunaId, titulo)
      setQuadro((q) =>
        q
          ? {
              ...q,
              colunas: q.colunas.map((c) =>
                c.id === colunaId ? { ...c, cartoes: [...c.cartoes, cartao] } : c,
              ),
            }
          : q,
      )
      setErroAcao('')
    } catch (err) {
      tratarErro(err, 'Erro ao criar o cartão.')
    }
  }

  const abrirCartao = (cartaoId: string) => {
    navigate({ to: `/quadros/${quadroId}/cartoes/${cartaoId}` })
  }

  // ------------------------------------------------------------- render

  if (carregando) {
    return (
      <div className="kanban kanban-quadro">
        <div className="kanban-esqueleto">
          {[0, 1, 2].map((i) => (
            <div key={i} className="kanban-esqueleto-coluna">
              <div className="kanban-esqueleto-cartao" />
              <div className="kanban-esqueleto-cartao" />
              <div className="kanban-esqueleto-cartao" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (erro || !quadro) {
    return (
      <div className="kanban kanban-quadro">
        <div className="kanban-erro">
          <AlertTriangle size={40} />
          <p>{erro || 'Quadro não encontrado.'}</p>
          <button type="button" className="kanban-btn" onClick={() => void carregar()}>
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="kanban kanban-quadro">
      <CabecalhoQuadro
        quadro={quadro}
        onRenomear={renomearQuadro}
        onAlternarFavorito={alternarFavorito}
        onExcluir={excluirQuadro}
      />

      {erroAcao && (
        <div
          style={{
            margin: '8px 12px 0',
            padding: '8px 12px',
            borderRadius: 8,
            background: 'rgba(248,113,104,0.15)',
            color: '#F87168',
            fontSize: 13,
            flexShrink: 0,
          }}
        >
          {erroAcao}
        </div>
      )}

      <div className="kanban-area-colunas">
        {quadro.colunas.map((coluna) => (
          <ColunaKanban
            key={coluna.id}
            coluna={coluna}
            onRenomear={(titulo) => renomearColuna(coluna.id, titulo)}
            onExcluir={() => excluirColuna(coluna.id)}
            onCriarCartao={(titulo) => criarCartao(coluna.id, titulo)}
            onAbrirCartao={abrirCartao}
          />
        ))}
        <ComposerColuna onAdicionar={criarColuna} />
      </div>
    </div>
  )
}
