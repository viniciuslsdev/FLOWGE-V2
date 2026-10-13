import { Router } from 'express'
import { saudeController } from '../controllers/saude.controller'

export const saudeRouter = Router()

/** GET /api/v1/saude - endpoint público de saúde da API */
saudeRouter.get('/', (req, res) => saudeController.verificar(req, res))
