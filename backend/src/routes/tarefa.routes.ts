import { Router } from 'express'
import { tarefaController } from '../controllers/tarefa.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const tarefaRouter = Router()
tarefaRouter.use(autenticar)

tarefaRouter.post('/', (req, res) => tarefaController.criar(req, res))
tarefaRouter.get('/', (req, res) => tarefaController.listar(req, res))
tarefaRouter.get('/:id', (req, res) => tarefaController.buscarPorId(req, res))
tarefaRouter.put('/:id', (req, res) => tarefaController.atualizar(req, res))
tarefaRouter.patch('/:id/status', (req, res) => tarefaController.moverStatus(req, res))
tarefaRouter.delete('/:id', (req, res) => tarefaController.excluir(req, res))