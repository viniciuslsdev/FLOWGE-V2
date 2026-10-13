import { Router } from 'express'
import { quadroController } from '../controllers/quadro.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const quadroRouter = Router()
quadroRouter.use(autenticar)

quadroRouter.get('/', (req,res)=>quadroController.listar(req,res))
quadroRouter.post('/', (req,res)=>quadroController.criar(req,res))
quadroRouter.get('/:id', (req,res)=>quadroController.buscar(req,res))
quadroRouter.get('/:id/arquivados', (req,res)=>quadroController.listarArquivados(req,res))
quadroRouter.put('/:id', (req,res)=>quadroController.atualizar(req,res))
quadroRouter.delete('/:id', (req,res)=>quadroController.excluir(req,res))

quadroRouter.post('/:id/colunas', (req,res)=>quadroController.criarColuna(req,res))
quadroRouter.put('/colunas/:id', (req,res)=>quadroController.atualizarColuna(req,res))
quadroRouter.delete('/colunas/:id', (req,res)=>quadroController.excluirColuna(req,res))

quadroRouter.post('/colunas/:id/cartoes', (req,res)=>quadroController.criarCartao(req,res))
quadroRouter.put('/cartoes/:id', (req,res)=>quadroController.atualizarCartao(req,res))
quadroRouter.post('/cartoes/:id/duplicar', (req,res)=>quadroController.duplicarCartao(req,res))
quadroRouter.put('/cartoes/:id/arquivar', (req,res)=>quadroController.arquivarCartao(req,res))
quadroRouter.delete('/cartoes/:id', (req,res)=>quadroController.excluirCartao(req,res))

quadroRouter.post('/:id/etiquetas', (req,res)=>quadroController.criarEtiqueta(req,res))
quadroRouter.post('/cartoes/:cartaoId/etiquetas/:etiquetaId', (req,res)=>quadroController.associarEtiqueta(req,res))
quadroRouter.delete('/cartoes/:cartaoId/etiquetas/:etiquetaId', (req,res)=>quadroController.removerEtiqueta(req,res))

quadroRouter.post('/cartoes/:cartaoId/responsaveis', (req,res)=>quadroController.associarResponsavel(req,res))
quadroRouter.delete('/cartoes/:cartaoId/responsaveis/:usuarioId', (req,res)=>quadroController.removerResponsavel(req,res))

quadroRouter.post('/cartoes/:cartaoId/checklist', (req,res)=>quadroController.criarChecklistItem(req,res))
quadroRouter.put('/checklist/:id', (req,res)=>quadroController.atualizarChecklistItem(req,res))
quadroRouter.delete('/checklist/:id', (req,res)=>quadroController.excluirChecklistItem(req,res))

quadroRouter.get('/cartoes/:cartaoId/comentarios', (req,res)=>quadroController.listarComentarios(req,res))
quadroRouter.post('/cartoes/:cartaoId/comentarios', (req,res)=>quadroController.criarComentario(req,res))
quadroRouter.delete('/comentarios/:id', (req,res)=>quadroController.excluirComentario(req,res))
