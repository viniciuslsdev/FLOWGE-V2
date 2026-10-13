import { Router } from 'express'
import { adminController } from '../controllers/admin.controller'
import { autenticar, exigirPapel } from '../middlewares/autenticacao.middleware'

export const adminRouter = Router()
adminRouter.use(autenticar)
adminRouter.use(exigirPapel('SUPERADMIN'))

adminRouter.get('/resumo', (req, res) => adminController.resumo(req, res))
adminRouter.get('/usuarios', (req, res) => adminController.listarUsuarios(req, res))
adminRouter.patch('/usuarios/:id/papel', (req, res) => adminController.alterarPapel(req, res))
adminRouter.patch('/usuarios/:id/plano', (req, res) => adminController.alterarPlano(req, res))
