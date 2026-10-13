import { Router } from 'express'
import { saudeRouter } from './saude.routes'

export const apiRouter = Router()

apiRouter.use('/saude', saudeRouter)
