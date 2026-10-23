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
adminRouter.patch('/usuarios/:id/status', (req, res) => adminController.definirStatus(req, res))
adminRouter.post('/usuarios/:id/senha', (req, res) => adminController.resetarSenha(req, res))
adminRouter.delete('/usuarios/:id', (req, res) => adminController.excluirUsuario(req, res))
adminRouter.get('/atividades', (req, res) => adminController.atividades(req, res))
adminRouter.get('/sistema', (req, res) => adminController.sistema(req, res))
