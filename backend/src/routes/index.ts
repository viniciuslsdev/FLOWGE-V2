import { Router } from 'express'
import { saudeRouter } from './saude.routes'
import { authRouter } from './auth.routes'

export const apiRouter = Router()

apiRouter.use('/saude', saudeRouter)
apiRouter.use('/auth', authRouter)
