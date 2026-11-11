/** Erros de domínio convertidos em HTTP pelo error handler global. */

export type CodigoErro =
  | 'VALIDACAO_INVALIDA'
  | 'NAO_AUTENTICADO'
  | 'PROIBIDO'
  | 'NAO_ENCONTRADO'
  | 'CONFLITO'
  | 'REGRA_NAO_ATENDIDA'
  | 'ERRO_INTERNO'
  | 'ARQUIVO_INVALIDO'
  | 'REQUISICAO_INVALIDA'
  | 'MUITAS_TENTATIVAS'

export class AppError extends Error {
  readonly codigo: CodigoErro
  readonly status: number

  constructor(codigo: CodigoErro, mensagem: string, status: number) {
    super(mensagem)
    this.name = 'AppError'
    this.codigo = codigo
    this.status = status
  }
}

export class ValidationError extends AppError {
  constructor(mensagem = 'Dados de entrada inválidos.', campo?: string) {
    super('VALIDACAO_INVALIDA', campo ? `${mensagem} Campo: ${campo}.` : mensagem, 400)
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends AppError {
  constructor(recurso = 'Recurso') {
    super('NAO_ENCONTRADO', `${recurso} não encontrado.`, 404)
    this.name = 'NotFoundError'
  }
}

export class ForbiddenError extends AppError {
  constructor(mensagem = 'Você não tem permissão para esta ação.') {
    super('PROIBIDO', mensagem, 403)
    this.name = 'ForbiddenError'
  }
}

export class UnauthorizedError extends AppError {
  constructor(mensagem = 'Autenticação necessária.') {
    super('NAO_AUTENTICADO', mensagem, 401)
    this.name = 'UnauthorizedError'
  }
}

export class TooManyRequestsError extends AppError {
  constructor(mensagem = 'Muitas tentativas. Aguarde alguns minutos e tente novamente.') {
    super('MUITAS_TENTATIVAS', mensagem, 429)
    this.name = 'TooManyRequestsError'
  }
}

export class ConflictError extends AppError {
  constructor(mensagem: string) {
    super('CONFLITO', mensagem, 409)
    this.name = 'ConflictError'
  }
}

export class BusinessRuleError extends AppError {
  constructor(mensagem: string, codigo: CodigoErro = 'REGRA_NAO_ATENDIDA') {
    super(codigo, mensagem, 422)
    this.name = 'BusinessRuleError'
  }
}
