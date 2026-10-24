import { Router } from 'express'
import { arquivoController } from '../controllers/arquivo.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const arquivoRouter = Router()
arquivoRouter.use(autenticar)
arquivoRouter.get('/capacidades', (req, res) => arquivoController.capacidades(req, res))
arquivoRouter.post('/token', (req, res) => arquivoController.token(req, res))
