import { Router } from 'express'
import multer from 'multer'
import { documentoController } from '../controllers/documento.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } })

export const documentoRouter = Router()
documentoRouter.use(autenticar)
documentoRouter.get('/capacidades', (req, res) => documentoController.capacidades(req, res))
documentoRouter.post('/token', (req, res) => documentoController.tokenUpload(req, res))
documentoRouter.post('/blob', (req, res) => documentoController.registrarBlob(req, res))
documentoRouter.get('/', (req, res) => documentoController.listar(req, res))
documentoRouter.post('/', upload.single('arquivo'), (req, res) => documentoController.upload(req, res))
documentoRouter.get('/:id/download', (req, res) => documentoController.download(req, res))
documentoRouter.delete('/:id', (req, res) => documentoController.excluir(req, res))
