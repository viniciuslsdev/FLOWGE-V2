/** Carrega o .env local e garante que os testes rodem isolados do banco real. */

import path from 'node:path'
import dotenv from 'dotenv'

dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true })

process.env.NODE_ENV = 'test'

if (!process.env.TEST_DATABASE_URL) {
  process.env.TEST_DATABASE_URL = 'postgresql://flowge:flowge@127.0.0.1:5432/flowge_v2_test?schema=public'
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  process.env.JWT_SECRET = 'segredo-somente-para-testes-locais-0123456789abcdef'
}
