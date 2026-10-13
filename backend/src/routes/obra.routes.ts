import { Router } from 'express'
import { obraController } from '../controllers/obra.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const obraRouter = Router()

obraRouter.use(autenticar)

obraRouter.post('/', (req, res) => obraController.criar(req, res))
obraRouter.get('/', (req, res) => obraController.listar(req, res))
obraRouter.get('/:id', (req, res) => obraController.buscarPorId(req, res))
obraRouter.put('/:id', (req, res) => obraController.atualizar(req, res))
obraRouter.delete('/:id', (req, res) => obraController.excluir(req, res))
obraRouter.get('/:id/resumo', (req, res) => obraController.resumo(req, res))

obraRouter.get('/:id/etapas', (req, res) => obraController.listarEtapas(req, res))
obraRouter.post('/:id/etapas', (req, res) => obraController.criarEtapa(req, res))

obraRouter.get('/:id/membros', (req, res) => obraController.listarMembros(req, res))
obraRouter.post('/:id/membros', (req, res) => obraController.adicionarMembro(req, res))
obraRouter.delete('/:id/membros/:usuarioId', (req, res) => obraController.removerMembro(req, res))

export const etapaRouter = Router()
etapaRouter.use(autenticar)
etapaRouter.put('/:id', (req, res) => obraController.atualizarEtapa(req, res))
etapaRouter.delete('/:id', (req, res) => obraController.excluirEtapa(req, res))