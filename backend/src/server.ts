import { app } from './app'
import { env } from './config/env'
import { desconectar, verificarConexao } from './repositories/prisma'

async function iniciar() {
  try {
    await verificarConexao()
    console.log('[flowge] Conexão com o PostgreSQL estabelecida.')
  } catch (erro) {
    console.error('[flowge] Falha ao conectar ao PostgreSQL:', (erro as Error).message)
    console.error('[flowge] Verifique DATABASE_URL em backend/.env e se o banco está no ar.')
    process.exit(1)
  }

  const servidor = app.listen(env.PORT, () => {
    console.log(`[flowge] API escutando em http://localhost:${env.PORT}/api/v1/saude`)
    console.log(`[flowge] CORS liberado para: ${env.CORS_ORIGIN}`)
    console.log(`[flowge] DEMO_MODE=${env.DEMO_MODE} | LIMITE_OBRAS_PLANO=${env.LIMITE_OBRAS_PLANO}`)
  })

  const encerrar = async (sinal: string) => {
    console.log(`\n[flowge] Encerrando (${sinal})...`)
    servidor.close(async () => {
      await desconectar()
      process.exit(0)
    })
  }

  process.on('SIGINT', () => void encerrar('SIGINT'))
  process.on('SIGTERM', () => void encerrar('SIGTERM'))
}

void iniciar()
