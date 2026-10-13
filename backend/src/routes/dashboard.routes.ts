import { Router } from 'express'
import { dashboardController } from '../controllers/dashboard.controller'
import { atividadeController } from '../controllers/atividade.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const dashboardRouter = Router()
dashboardRouter.use(autenticar)
dashboardRouter.get('/', (req, res) => dashboardController.resumo(req, res))

export const atividadeRouter = Router()
atividadeRouter.use(autenticar)
atividadeRouter.get('/', (req, res) => atividadeController.listar(req, res))