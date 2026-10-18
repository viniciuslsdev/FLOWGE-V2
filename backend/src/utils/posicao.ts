/**
 * Cálculo de posição fracionária para ordenação estilo Trello.
 *
 * O cliente NÃO envia um número de ordem: envia os vizinhos
 * (cartão anterior / seguinte). O service calcula a posição:
 *   - entre dois vizinhos = média;
 *   - no fim = última posição + PASSO;
 *   - no início = primeira posição / 2.
 * Se a diferença ficar menor que LIMITE, é preciso renumerar a
 * lista inteira (PASSO * n) antes de tentar de novo.
 */

export const PASSO = 65536
export const LIMITE = 0.000001

export interface Vizinhos {
  anterior: number | null
  seguinte: number | null
}

/**
 * Calcula a nova posição com base nos vizinhos.
 * Retorna `null` quando a diferença entre eles é menor que LIMITE
 * (o chamador deve renumerar a lista e tentar novamente).
 */
export function calcularPosicao(vizinhos: Vizinhos): number | null {
  const { anterior, seguinte } = vizinhos

  if (anterior === null && seguinte === null) return PASSO
  if (anterior === null) {
    // início: primeira posição / 2
    const nova = seguinte! / 2
    return nova <= 0 ? null : nova
  }
  if (seguinte === null) return anterior + PASSO

  // entre dois vizinhos: média
  if (seguinte - anterior < LIMITE) return null
  return (anterior + seguinte) / 2
}

/**
 * Gera as posições renumeradas de uma lista (PASSO * 1..n).
 */
export function posicoesRenumeradas(quantidade: number): number[] {
  return Array.from({ length: quantidade }, (_, i) => PASSO * (i + 1))
}
