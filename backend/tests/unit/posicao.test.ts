import { calcularPosicao, posicoesRenumeradas, PASSO, LIMITE } from '../../src/utils/posicao'

describe('utilitário de posição (fractional indexing)', () => {
  it('lista vazia recebe PASSO', () => {
    expect(calcularPosicao({ anterior: null, seguinte: null })).toBe(PASSO)
  })

  it('início divide a primeira posição por 2', () => {
    expect(calcularPosicao({ anterior: null, seguinte: PASSO })).toBe(PASSO / 2)
  })

  it('fim soma PASSO à última posição', () => {
    expect(calcularPosicao({ anterior: PASSO, seguinte: null })).toBe(PASSO * 2)
  })

  it('entre dois vizinhos usa a média', () => {
    expect(calcularPosicao({ anterior: 1000, seguinte: 2000 })).toBe(1500)
  })

  it('retorna null quando a diferença é menor que o limite (renumerar)', () => {
    expect(calcularPosicao({ anterior: 1, seguinte: 1 + LIMITE / 2 })).toBeNull()
  })

  it('retorna null quando início teria posição não positiva', () => {
    expect(calcularPosicao({ anterior: null, seguinte: 0 })).toBeNull()
    expect(calcularPosicao({ anterior: null, seguinte: -10 })).toBeNull()
  })

  it('posicoesRenumeradas gera PASSO * 1..n', () => {
    expect(posicoesRenumeradas(3)).toEqual([PASSO, PASSO * 2, PASSO * 3])
    expect(posicoesRenumeradas(0)).toEqual([])
  })
})
