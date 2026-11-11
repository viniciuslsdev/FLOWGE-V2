import { Router } from 'express'
import multer from 'multer'
import { documentoController } from '../controllers/documento.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'
import { limitadorUpload } from '../middlewares/seguranca.middleware'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 10, parts: 20, fieldSize: 64 * 1024 },
})

export const documentoRouter = Router()
documentoRouter.use(autenticar)
documentoRouter.get('/capacidades', (req, res) => documentoController.capacidades(req, res))
documentoRouter.post('/token', (req, res) => documentoController.tokenUpload(req, res))
documentoRouter.post('/blob', (req, res) => documentoController.registrarBlob(req, res))
documentoRouter.get('/', (req, res) => documentoController.listar(req, res))
documentoRouter.post('/', limitadorUpload, upload.single('arquivo'), (req, res) =>
  documentoController.upload(req, res),
)
documentoRouter.get('/:id/download', (req, res) => documentoController.download(req, res))
documentoRouter.delete('/:id', (req, res) => documentoController.excluir(req, res))
