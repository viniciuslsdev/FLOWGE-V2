/** Cliente Prisma compartilhado (única porta de acesso ao banco). */

import { PrismaClient } from '../generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { env } from '../config/env'

const connectionString = env.NODE_ENV === 'test' && env.TEST_DATABASE_URL ? env.TEST_DATABASE_URL : env.DATABASE_URL

const adapter = new PrismaPg({
  connectionString,
  max: 10,
})

export const prisma = new PrismaClient({ adapter })

/** Executa um SELECT 1 para confirmar a conexão com o banco. */
export async function verificarConexao(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`
}

export async function desconectar(): Promise<void> {
  await prisma.$disconnect()
}
