import { Router } from 'express'
import { compromissoController } from '../controllers/compromisso.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

export const compromissoRouter = Router()
compromissoRouter.use(autenticar)
compromissoRouter.post('/', (req,res)=>compromissoController.criar(req,res))
compromissoRouter.get('/', (req,res)=>compromissoController.listar(req,res))
compromissoRouter.delete('/:id', (req,res)=>compromissoController.excluir(req,res))
