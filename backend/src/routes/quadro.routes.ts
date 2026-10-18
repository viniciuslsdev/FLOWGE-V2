import { Router } from 'express'
import { quadroController } from '../controllers/quadro.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

// Roteadores autenticados; os caminhos seguem o spec em /api/v1.

export const quadroRouter = Router()
quadroRouter.use(autenticar)

quadroRouter.get('/', (req, res) => quadroController.listar(req, res))
quadroRouter.post('/', (req, res) => quadroController.criar(req, res))
quadroRouter.get('/:id', (req, res) => quadroController.buscar(req, res))
quadroRouter.put('/:id', (req, res) => quadroController.atualizar(req, res))
quadroRouter.delete('/:id', (req, res) => quadroController.excluir(req, res))

quadroRouter.get('/:id/membros', (req, res) => quadroController.listarMembros(req, res))
quadroRouter.post('/:id/membros', (req, res) => quadroController.adicionarMembro(req, res))
quadroRouter.delete('/:id/membros/:usuarioId', (req, res) => quadroController.removerMembro(req, res))

quadroRouter.post('/:id/colunas', (req, res) => quadroController.criarColuna(req, res))
quadroRouter.post('/:id/etiquetas', (req, res) => quadroController.criarEtiqueta(req, res))

export const colunaRouter = Router()
colunaRouter.use(autenticar)

colunaRouter.put('/:id', (req, res) => quadroController.atualizarColuna(req, res))
colunaRouter.delete('/:id', (req, res) => quadroController.excluirColuna(req, res))
colunaRouter.patch('/:id/mover', (req, res) => quadroController.moverColuna(req, res))
colunaRouter.post('/:id/cartoes', (req, res) => quadroController.criarCartao(req, res))

export const cartaoRouter = Router()
cartaoRouter.use(autenticar)

cartaoRouter.get('/:id', (req, res) => quadroController.buscarCartao(req, res))
cartaoRouter.put('/:id', (req, res) => quadroController.atualizarCartao(req, res))
cartaoRouter.delete('/:id', (req, res) => quadroController.excluirCartao(req, res))
cartaoRouter.patch('/:id/mover', (req, res) => quadroController.moverCartao(req, res))

cartaoRouter.post('/:id/membros/:usuarioId', (req, res) => quadroController.associarMembroCartao(req, res))
cartaoRouter.delete('/:id/membros/:usuarioId', (req, res) => quadroController.desassociarMembroCartao(req, res))

cartaoRouter.post('/:id/etiquetas/:etiquetaId', (req, res) => quadroController.associarEtiqueta(req, res))
cartaoRouter.delete('/:id/etiquetas/:etiquetaId', (req, res) => quadroController.desassociarEtiqueta(req, res))

cartaoRouter.post('/:id/checklists', (req, res) => quadroController.criarChecklist(req, res))

export const etiquetaRouter = Router()
etiquetaRouter.use(autenticar)

etiquetaRouter.put('/:id', (req, res) => quadroController.atualizarEtiqueta(req, res))
etiquetaRouter.delete('/:id', (req, res) => quadroController.excluirEtiqueta(req, res))

export const checklistRouter = Router()
checklistRouter.use(autenticar)

checklistRouter.put('/:id', (req, res) => quadroController.atualizarChecklist(req, res))
checklistRouter.delete('/:id', (req, res) => quadroController.excluirChecklist(req, res))
checklistRouter.post('/:id/itens', (req, res) => quadroController.criarItemChecklist(req, res))

export const itemChecklistRouter = Router()
itemChecklistRouter.use(autenticar)

itemChecklistRouter.put('/:id', (req, res) => quadroController.atualizarItemChecklist(req, res))
itemChecklistRouter.delete('/:id', (req, res) => quadroController.excluirItemChecklist(req, res))
