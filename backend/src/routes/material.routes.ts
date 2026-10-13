import { Router } from 'express'
import { materialController } from '../controllers/material.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const materialRouter = Router()
export const fornecedorRouter = Router()
materialRouter.use(autenticar)
fornecedorRouter.use(autenticar)

materialRouter.post('/', (req,res)=>materialController.criar(req,res))
materialRouter.get('/', (req,res)=>materialController.listar(req,res))
materialRouter.put('/:id', (req,res)=>materialController.atualizar(req,res))
materialRouter.delete('/:id', (req,res)=>materialController.excluir(req,res))

fornecedorRouter.post('/', (req,res)=>materialController.criarFornecedor(req,res))
fornecedorRouter.get('/', (req,res)=>materialController.listarFornecedores(req,res))
fornecedorRouter.put('/:id', (req,res)=>materialController.atualizarFornecedor(req,res))
fornecedorRouter.delete('/:id', (req,res)=>materialController.excluirFornecedor(req,res))
