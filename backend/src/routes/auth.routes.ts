import { Router } from 'express'
import { authController } from '../controllers/auth.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const authRouter = Router()

/** POST /api/v1/auth/registrar - cria a conta e devolve o token */
authRouter.post('/registrar', (req, res) => authController.registrar(req, res))

/** POST /api/v1/auth/login - autentica e devolve o token */
authRouter.post('/login', (req, res) => authController.login(req, res))

/** GET /api/v1/auth/me - sessão do usuário autenticado */
authRouter.get('/me', autenticar, (req, res) => authController.me(req, res))

/** PUT/PATCH /api/v1/auth/me - atualiza nome e profissão */
authRouter.put('/me', autenticar, (req, res) => authController.atualizarMe(req, res))
authRouter.patch('/me', autenticar, (req, res) => authController.atualizarMe(req, res))
authRouter.patch('/perfil', autenticar, (req, res) => authController.atualizarMe(req, res))
authRouter.get('/preferences', autenticar, (req, res) => authController.preferencias(req, res))
authRouter.put('/preferences', autenticar, (req, res) => authController.atualizarPreferencias(req, res))
authRouter.patch('/senha', autenticar, (req, res) => authController.alterarSenha(req, res))