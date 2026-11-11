/** Error handler global: converte erros de domínio e inesperados em JSON padronizado. */

import type { ErrorRequestHandler, RequestHandler } from 'express'
import { MulterError } from 'multer'
import { ZodError } from 'zod'
import { AppError } from '../errors'
import { env } from '../config/env'

export const naoEncontrado: RequestHandler = (_req, res) => {
  res.status(404).json({
    erro: {
      codigo: 'NAO_ENCONTRADO',
      mensagem: 'Rota não encontrada.',
    },
  })
}

export const errorHandler: ErrorRequestHandler = (erro, _req, res, _next) => {
  if (erro instanceof AppError) {
    res.status(erro.status).json({
      erro: {
        codigo: erro.codigo,
        mensagem: erro.message,
      },
    })
    return
  }

  if (erro instanceof ZodError) {
    res.status(400).json({
      erro: {
        codigo: 'VALIDACAO_INVALIDA',
        mensagem: 'Dados de entrada inválidos.',
        detalhes: erro.issues.map((issue) => ({
          campo: issue.path.join('.'),
          mensagem: issue.message,
        })),
      },
    })
    return
  }

  if (erro instanceof MulterError) {
    const excedeu = erro.code === 'LIMIT_FILE_SIZE'
    res.status(excedeu ? 413 : 400).json({
      erro: {
        codigo: 'ARQUIVO_INVALIDO',
        mensagem: excedeu
          ? 'O arquivo excede o tamanho máximo permitido.'
          : 'Não foi possível processar o arquivo enviado.',
      },
    })
    return
  }

  // Erros de corpo inválido do body-parser (JSON malformado)
  const corpoInvalido = erro as { type?: string; status?: number; statusCode?: number }
  if (corpoInvalido.type === 'entity.parse.failed') {
    res.status(400).json({
      erro: {
        codigo: 'REQUISICAO_INVALIDA',
        mensagem: 'Corpo da requisição contém JSON inválido.',
      },
    })
    return
  }

  if (corpoInvalido.type === 'entity.too.large') {
    res.status(413).json({
      erro: {
        codigo: 'REQUISICAO_INVALIDA',
        mensagem: 'Corpo da requisição excede o tamanho máximo permitido.',
      },
    })
    return
  }

  console.error('[erro-interno]', erro)
  res.status(500).json({
    erro: {
      codigo: 'ERRO_INTERNO',
      mensagem:
        env.NODE_ENV === 'production'
          ? 'Ocorreu um erro inesperado. Tente novamente mais tarde.'
          : String((erro as Error)?.message ?? erro),
    },
  })
}
