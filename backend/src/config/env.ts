/** Configuração de ambiente validada com Zod no início da aplicação. */

import 'dotenv/config'
import { z } from 'zod'

const ambiente = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL é obrigatória')
    .refine((v) => /^postgres(ql)?:\/\//.test(v), 'DATABASE_URL deve ser uma URL PostgreSQL válida'),
  TEST_DATABASE_URL: z.string().optional(),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET deve ter pelo menos 32 caracteres')
    .refine(
      (v) => !v.toLowerCase().startsWith('troque-este-segredo'),
      'JWT_SECRET ainda é o valor padrão de exemplo — gere um segredo forte',
    ),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  JWT_ISSUER: z.string().min(1).default('flowge-api'),
  JWT_AUDIENCE: z.string().min(1).default('flowge-web'),
  PORT: z.coerce.number().int().positive().max(65535).default(3000),
  CORS_ORIGIN: z
    .string()
    .min(1)
    .default('http://localhost:5173,http://127.0.0.1:5173,http://0.0.0.0:5173')
    .refine((v) => !v.split(',').some((origem) => origem.trim() === '*'), 'CORS_ORIGIN não pode usar curinga com credenciais'),
  UPLOAD_DIR: z.string().min(1).default('uploads'),
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
  SITE_URL: z.string().url().default('https://flowge-frontend.vercel.app'),
  LIMITE_OBRAS_PLANO: z.coerce.number().int().positive().default(4),
  DEMO_MODE: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
})

export type Ambiente = z.infer<typeof ambiente>

function carregar(): Ambiente {
  const resultado = ambiente.safeParse(process.env)

  if (!resultado.success) {
    const detalhes = resultado.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(raiz)'}: ${issue.message}`)
      .join('\n')

    throw new Error(
      `Variáveis de ambiente inválidas:\n${detalhes}\n\n` +
        'Copie backend/.env.example para backend/.env e preencha os valores.',
    )
  }

  return resultado.data
}

export const env: Ambiente = carregar()

/** Origens permitidas no CORS (lista separada por vírgula). */
export const corsOrigins: string[] = env.CORS_ORIGIN.split(',')
  .map((origem) => origem.trim().replace(/\/$/, ''))
  .filter(Boolean)

/** Diretório de uploads resolvido de forma absoluta. */
export const diretorioUploads: string = env.UPLOAD_DIR
