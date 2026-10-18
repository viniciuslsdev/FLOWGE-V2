/** Popover de etiquetas: busca, seleção, criação e edição de cor/nome. */

import { useState } from 'react'
import { X, Pencil } from 'lucide-react'
import { quadrosApi } from '~/services/quadros'
import { CORES_ETIQUETA, ORDEM_CORES } from './EtiquetaPill'
import type { Etiqueta, CorEtiqueta } from '~/types/quadros'

export function PopoverEtiquetas({
  etiquetas,
  etiquetasCartao,
  onAlternar,
  onCriar,
  onAtualizar,
  onFechar,
}: {
  etiquetas: Etiqueta[]
  etiquetasCartao: string[]
  onAlternar: (etiquetaId: string) => void
  onCriar: (dados: { nome?: string | null; cor: CorEtiqueta }) => Promise<void>
  onAtualizar: (etiqueta: Etiqueta) => void
  onFechar: () => void
}) {
  const [busca, setBusca] = useState('')
  const [criando, setCriando] = useState(false)
  const [nomeNova, setNomeNova] = useState('')
  const [corNova, setCorNova] = useState<CorEtiqueta>('VERDE')
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [nomeEdicao, setNomeEdicao] = useState('')
  const [corEdicao, setCorEdicao] = useState<CorEtiqueta>('VERDE')

  const filtradas = etiquetas.filter((e) =>
    (e.nome ?? '').toLowerCase().includes(busca.toLowerCase()),
  )

  const iniciarEdicao = (e: Etiqueta) => {
    setEditandoId(e.id)
    setNomeEdicao(e.nome ?? '')
    setCorEdicao(e.cor)
  }

  const salvarEdicao = async (id: string) => {
    const { etiqueta } = await quadrosApi.atualizarEtiqueta(id, { nome: nomeEdicao.trim() || null, cor: corEdicao })
    setEditandoId(null)
    onAtualizar(etiqueta)
  }

  return (
    <div className="kanban-popover" style={{ top: '100%', left: 0, marginTop: 4, width: 304 }}>
      <div className="kanban-popover-titulo">
        Etiquetas
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>
      <input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar etiquetas…"
        className="kanban-popover-busca"
      />
      <div className="kanban-popover-lista">
        {filtradas.map((e) => {
          const marcada = etiquetasCartao.includes(e.id)
          if (editandoId === e.id) {
            return (
              <div key={e.id} className="kanban-etiqueta-editar">
                <input
                  value={nomeEdicao}
                  onChange={(ev) => setNomeEdicao(ev.target.value)}
                  placeholder="Nome"
                  className="kanban-etiqueta-editar-nome"
                />
                <div className="kanban-etiqueta-cores">
                  {ORDEM_CORES.map((cor) => (
                    <button
                      key={cor}
                      type="button"
                      className={`kanban-etiqueta-cor${corEdicao === cor ? ' ativo' : ''}`}
                      style={{ background: CORES_ETIQUETA[cor] }}
                      onClick={() => setCorEdicao(cor)}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="kanban-btn kanban-btn-primario"
                  style={{ marginTop: 8 }}
                  onClick={() => void salvarEdicao(e.id)}
                >
                  Salvar
                </button>
              </div>
            )
          }
          return (
            <div key={e.id} className="kanban-popover-opcao kanban-etiqueta-linha">
              <button
                type="button"
                className={`kanban-etiqueta-item${marcada ? ' marcada' : ''}`}
                onClick={() => onAlternar(e.id)}
              >
                <span className="kanban-etiqueta-barra" style={{ background: CORES_ETIQUETA[e.cor] }}>
                  {e.nome ?? ''}
                </span>
              </button>
              <button type="button" className="kanban-btn-icon" onClick={() => iniciarEdicao(e)} title="Editar">
                <Pencil size={14} />
              </button>
            </div>
          )
        })}
      </div>

      {criando ? (
        <div className="kanban-etiqueta-criar">
          <input
            value={nomeNova}
            onChange={(e) => setNomeNova(e.target.value)}
            placeholder="Nome da etiqueta"
            className="kanban-etiqueta-editar-nome"
          />
          <div className="kanban-etiqueta-cores">
            {ORDEM_CORES.map((cor) => (
              <button
                key={cor}
                type="button"
                className={`kanban-etiqueta-cor${corNova === cor ? ' ativo' : ''}`}
                style={{ background: CORES_ETIQUETA[cor] }}
                onClick={() => setCorNova(cor)}
              />
            ))}
          </div>
          <button
            type="button"
            className="kanban-btn kanban-btn-primario"
            style={{ marginTop: 8 }}
            onClick={() => {
              void onCriar({ nome: nomeNova.trim() || null, cor: corNova })
              setNomeNova('')
              setCorNova('VERDE')
              setCriando(false)
            }}
          >
            Criar
          </button>
        </div>
      ) : (
        <button type="button" className="kanban-popover-acoes" onClick={() => setCriando(true)}>
          Criar uma nova etiqueta
        </button>
      )}
    </div>
  )
}
