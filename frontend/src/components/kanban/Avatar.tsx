/** Avatar circular com iniciais — cor determinada por hash do nome. */

const CORES_AVATAR = [
  '#4BCE97',
  '#F5CD47',
  '#FEA362',
  '#F87168',
  '#9F8FEF',
  '#579DFF',
  '#94C748',
  '#E774BB',
  '#6CC3E0',
  '#8590A2',
]

function hashNome(nome: string): number {
  let h = 0
  for (let i = 0; i < nome.length; i++) {
    h = (h * 31 + nome.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

export function Avatar({ nome, tamanho = 28 }: { nome: string; tamanho?: number }) {
  const iniciais = nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
  const cor = CORES_AVATAR[hashNome(nome) % CORES_AVATAR.length]

  return (
    <span
      className="kanban-avatar"
      title={nome}
      style={{
        width: tamanho,
        height: tamanho,
        background: cor,
        fontSize: Math.round(tamanho * 0.43),
      }}
    >
      {iniciais}
    </span>
  )
}
