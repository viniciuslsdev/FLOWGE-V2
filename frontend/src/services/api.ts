/**
 * Camada central de acesso à API REST.
 *
 * Centraliza URL base, headers, token de autenticação, tratamento de erros
 * e os métodos de requisição compartilhados por toda a aplicação.
 *
 * SEGURANÇA: o token JWT fica em localStorage durante o desenvolvimento.
 * Em produção, prefira cookies HttpOnly seguros (SameSite, Secure) com
 * proteção CSRF adequada. Nunca armazene senhas no frontend.
 */

const URL_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000/api/v1'
const CHAVE_TOKEN = 'flowge_token'

export class ErroApi extends Error {
  readonly status: number
  readonly codigo: string
  readonly detalhes?: unknown

  constructor(status: number, codigo: string, mensagem: string, detalhes?: unknown) {
    super(mensagem)
    this.name = 'ErroApi'
    this.status = status
    this.codigo = codigo
    this.detalhes = detalhes
  }
}

/** Cache curto de GETs para navegação instantânea; mutações invalidam tudo. */
const CACHE_TTL_MS = 30_000
const cache = new Map<string, { valor: unknown; expira: number }>()

export function invalidarCache(): void {
  cache.clear()
}

export function obterToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(CHAVE_TOKEN)
}

export function definirToken(token: string): void {
  cache.clear()
  window.localStorage.setItem(CHAVE_TOKEN, token)
}

export function limparToken(): void {
  cache.clear()
  window.localStorage.removeItem(CHAVE_TOKEN)
}

type OpcoesRequisicao = Omit<RequestInit, 'body' | 'cache'> & {
  body?: unknown
  /** Quando true, envia FormData sem o header Content-Type (deixa o navegador definir). */
  formData?: boolean
  /** Quando false, ignora o cache e busca dados frescos (padrão: true). */
  cache?: boolean
}

async function requisitar<T>(caminho: string, opcoes: OpcoesRequisicao = {}): Promise<T> {
  const { body, formData, headers, cache: usarCache = true, ...resto } = opcoes
  const metodo = (opcoes.method ?? 'GET').toUpperCase()
  const chaveCache = `${metodo} ${caminho}`
  const token = obterToken()

  if (metodo === 'GET' && usarCache) {
    const emCache = cache.get(chaveCache)
    if (emCache && emCache.expira > Date.now()) {
      return emCache.valor as T
    }
  }

  const cabecalhos = new Headers(headers)
  if (!formData && body !== undefined && !cabecalhos.has('Content-Type')) {
    cabecalhos.set('Content-Type', 'application/json')
  }
  if (token) {
    cabecalhos.set('Authorization', `Bearer ${token}`)
  }

  let resposta: Response
  try {
    resposta = await fetch(`${URL_BASE}${caminho}`, {
      ...resto,
      headers: cabecalhos,
      body: formData ? (body as BodyInit) : body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ErroApi(0, 'SEM_CONEXAO', 'Não foi possível conectar à API. Verifique se o backend está no ar.')
  }

  if (resposta.status === 204) {
    if (metodo !== 'GET') cache.clear()
    return undefined as T
  }

  const texto = await resposta.text()
  let dados: unknown = undefined
  if (texto) {
    try {
      dados = JSON.parse(texto)
    } catch {
      dados = undefined
    }
  }

  if (!resposta.ok) {
    const corpo = dados as { erro?: { codigo?: string; mensagem?: string; detalhes?: unknown } } | undefined
    const erroApi = new ErroApi(
      resposta.status,
      corpo?.erro?.codigo ?? 'ERRO_DESCONHECIDO',
      corpo?.erro?.mensagem ?? `Falha na requisição (${resposta.status}).`,
      corpo?.erro?.detalhes,
    )

    if (resposta.status === 401 && typeof window !== 'undefined') {
      limparToken()
      window.dispatchEvent(new Event('flowge:sessao-expirada'))
    }

    throw erroApi
  }

  if (metodo !== 'GET') {
    cache.clear()
  } else if (usarCache) {
    cache.set(chaveCache, { valor: dados, expira: Date.now() + CACHE_TTL_MS })
  }

  return dados as T
}

export const api = {
  get: <T>(caminho: string, opcoes?: OpcoesRequisicao) => requisitar<T>(caminho, { ...opcoes, method: 'GET' }),
  post: <T>(caminho: string, body?: unknown, opcoes?: OpcoesRequisicao) =>
    requisitar<T>(caminho, { ...opcoes, method: 'POST', body }),
  put: <T>(caminho: string, body?: unknown, opcoes?: OpcoesRequisicao) =>
    requisitar<T>(caminho, { ...opcoes, method: 'PUT', body }),
  patch: <T>(caminho: string, body?: unknown, opcoes?: OpcoesRequisicao) =>
    requisitar<T>(caminho, { ...opcoes, method: 'PATCH', body }),
  delete: <T>(caminho: string, opcoes?: OpcoesRequisicao) =>
    requisitar<T>(caminho, { ...opcoes, method: 'DELETE' }),
}

export const API_URL_BASE = URL_BASE
