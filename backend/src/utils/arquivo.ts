/** Validação de conteúdo e saneamento de nomes de arquivo. */

import path from 'node:path'

type Verificador = (buffer: Buffer) => boolean

const comecaCom = (bytes: number[]): Verificador => (buffer) =>
  buffer.length >= bytes.length && bytes.every((byte, indice) => buffer[indice] === byte)

const VERIFICADORES: Record<string, Verificador> = {
  'application/pdf': (buffer) => buffer.subarray(0, 5).toString('latin1') === '%PDF-',
  'image/jpeg': comecaCom([0xff, 0xd8, 0xff]),
  'image/png': comecaCom([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  'image/gif': (buffer) => {
    const assinatura = buffer.subarray(0, 6).toString('latin1')
    return assinatura === 'GIF87a' || assinatura === 'GIF89a'
  },
  'image/webp': (buffer) =>
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP',
  'image/heic': (buffer) =>
    buffer.length >= 12 && buffer.subarray(4, 8).toString('latin1') === 'ftyp',
  'application/msword': comecaCom([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
  'application/vnd.ms-excel': comecaCom([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': (buffer) =>
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    [0x03, 0x05, 0x07].includes(buffer[2] ?? -1) &&
    [0x04, 0x06, 0x08].includes(buffer[3] ?? -1),
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': (buffer) =>
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    [0x03, 0x05, 0x07].includes(buffer[2] ?? -1) &&
    [0x04, 0x06, 0x08].includes(buffer[3] ?? -1),
}

/** Confere se os primeiros bytes do arquivo correspondem ao MIME declarado. */
export function validarAssinaturaArquivo(buffer: Buffer, mime: string): boolean {
  const verificador = VERIFICADORES[mime]
  return verificador ? verificador(buffer) : false
}

/** Remove diretórios e caracteres de controle do nome exibido ao usuário. */
export function nomeArquivoSeguro(nome: string): string {
  const base = path.basename(nome.replace(/\\/g, '/'))
  const semControle = [...base]
    .filter((caractere) => {
      const codigo = caractere.codePointAt(0) ?? 0
      return codigo >= 32 && codigo !== 127
    })
    .join('')
  const limpo = semControle
    .replace(/[<>:"|?*]/g, '_')
    .trim()
    .slice(0, 255)
  return limpo || 'arquivo'
}
