/** Popover de filtros do quadro: palavra-chave, membros, etiquetas e data. */

import { useState } from 'react'
import { X, Search } from 'lucide-react'
import { Avatar } from './Avatar'
import { CORES_ETIQUETA } from './EtiquetaPill'
import type { QuadroCompleto, FiltroQuadro } from '~/types/quadros'

const OPCOES_DATA: { valor: NonNullable<FiltroQuadro['data']>; rotulo: string }[] = [
  { valor: 'TODAS', rotulo: 'Todas' },
  { valor: 'SEM_DATA', rotulo: 'Sem data' },
  { valor: 'ATRASADO', rotulo: 'Atrasado' },
  { valor: 'PROXIMO_24H', rotulo: 'Vence em até 24 horas' },
  { valor: 'PROXIMA_SEMANA', rotulo: 'Próxima semana' },
]

export function PopoverFiltros({
  quadro,
  filtro,
  onAplicar,
  onFechar,
}: {
  quadro: QuadroCompleto
  filtro: FiltroQuadro
  onAplicar: (filtro: FiltroQuadro) => void
  onFechar: () => void
}) {
  const [local, setLocal] = useState<FiltroQuadro>({ ...filtro })

  const alternarLista = (campo: 'membros' | 'etiquetas', valor: string) => {
    setLocal((f) => ({
      ...f,
      [campo]: f[campo].includes(valor) ? f[campo].filter((v) => v !== valor) : [...f[campo], valor],
    }))
  }

  return (
    <div className="kanban-popover" style={{ top: 40, right: 0 }}>
      <div className="kanban-popover-titulo">
        Filtros
        <button type="button" className="kanban-btn-icon" onClick={onFechar}>
          <X size={16} />
        </button>
      </div>

      {/* palavra-chave */}
      <div className="kanban-filtros-secao">
        <div className="kanban-filtros-rotulo">Palavra-chave</div>
        <div style={{ position: 'relative' }}>
          <Search
            size={14}
            style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: '#6B778C' }}
          />
          <input
            value={local.palavraChave}
            onChange={(e) => setLocal((f) => ({ ...f, palavraChave: e.target.value }))}
            placeholder="Buscar cartões…"
            className="kanban-popover-busca"
            style={{ paddingLeft: 28 }}
          />
        </div>
      </div>

      {/* membros */}
      <div className="kanban-filtros-secao">
        <div className="kanban-filtros-rotulo">Membros</div>
        <button
          type="button"
          className={`kanban-filtros-opcao${local.semMembros ? ' ativo' : ''}`}
          onClick={() => setLocal((f) => ({ ...f, semMembros: !f.semMembros, mim: false, membros: [] }))}
        >
          Sem membros
        </button>
        <button
          type="button"
          className={`kanban-filtros-opcao${local.mim ? ' ativo' : ''}`}
          onClick={() => setLocal((f) => ({ ...f, mim: !f.mim, semMembros: false, membros: [] }))}
        >
          Cartões atribuídos a mim
        </button>
        {quadro.membros.map((m) => (
          <button
            key={m.usuario_id}
            type="button"
            className={`kanban-filtros-opcao${local.membros.includes(m.usuario_id) ? ' ativo' : ''}`}
            onClick={() => alternarLista('membros', m.usuario_id)}
          >
            <Avatar nome={m.usuario.nome} tamanho={24} />
            {m.usuario.nome}
          </button>
        ))}
      </div>

      {/* etiquetas */}
      <div className="kanban-filtros-secao">
        <div className="kanban-filtros-rotulo">Etiquetas</div>
        <button
          type="button"
          className={`kanban-filtros-opcao${local.semEtiquetas ? ' ativo' : ''}`}
          onClick={() => setLocal((f) => ({ ...f, semEtiquetas: !f.semEtiquetas, etiquetas: [] }))}
        >
          Sem etiquetas
        </button>
        {quadro.etiquetas.map((e) => (
          <button
            key={e.id}
            type="button"
            className={`kanban-filtros-opcao${local.etiquetas.includes(e.id) ? ' ativo' : ''}`}
            onClick={() => alternarLista('etiquetas', e.id)}
          >
            <span
              style={{ width: 24, height: 12, borderRadius: 3, background: CORES_ETIQUETA[e.cor], flexShrink: 0 }}
            />
            {e.nome ?? 'Sem nome'}
          </button>
        ))}
      </div>

      {/* data de entrega */}
      <div className="kanban-filtros-secao">
        <div className="kanban-filtros-rotulo">Data de entrega</div>
        {OPCOES_DATA.map((op) => (
          <button
            key={op.valor}
            type="button"
            className={`kanban-filtros-opcao${local.data === op.valor ? ' ativo' : ''}`}
            onClick={() => setLocal((f) => ({ ...f, data: op.valor }))}
          >
            {op.rotulo}
          </button>
        ))}
      </div>

      {/* ações */}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button type="button" className="kanban-btn kanban-btn-primario" onClick={() => onAplicar(local)}>
          Aplicar
        </button>
        <button
          type="button"
          className="kanban-btn"
          onClick={() =>
            onAplicar({
              palavraChave: '',
              membros: [],
              semMembros: false,
              mim: false,
              etiquetas: [],
              semEtiquetas: false,
              data: 'TODAS',
            })
          }
        >
          Limpar filtros
        </button>
      </div>
    </div>
  )
}
