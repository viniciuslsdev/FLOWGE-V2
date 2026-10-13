import { Router } from 'express'
import { lancamentoController } from '../controllers/lancamento.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const lancamentoRouter = Router()
lancamentoRouter.use(autenticar)

lancamentoRouter.post('/', (req, res) => lancamentoController.criar(req, res))
lancamentoRouter.get('/obra/:obraId', (req, res) => lancamentoController.listarPorObra(req, res))
lancamentoRouter.put('/:id', (req, res) => lancamentoController.atualizar(req, res))
lancamentoRouter.delete('/:id', (req, res) => lancamentoController.excluir(req, res))