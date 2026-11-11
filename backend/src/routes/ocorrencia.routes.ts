import { Router } from 'express'
import multer from 'multer'
import { ocorrenciaController } from '../controllers/ocorrencia.controller'
import { autenticar } from '../middlewares/autenticacao.middleware'
import { limitadorUpload } from '../middlewares/seguranca.middleware'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 5, fields: 10, parts: 20, fieldSize: 64 * 1024 },
})

export const ocorrenciaRouter = Router()
ocorrenciaRouter.use(autenticar)

ocorrenciaRouter.get('/anexos/:id/download', (req, res) => ocorrenciaController.downloadAnexo(req, res))
ocorrenciaRouter.post('/', (req, res) => ocorrenciaController.criar(req, res))
ocorrenciaRouter.get('/', (req, res) => ocorrenciaController.listar(req, res))
ocorrenciaRouter.get('/:id', (req, res) => ocorrenciaController.buscarPorId(req, res))
ocorrenciaRouter.put('/:id', (req, res) => ocorrenciaController.atualizar(req, res))
ocorrenciaRouter.delete('/:id', (req, res) => ocorrenciaController.excluir(req, res))
ocorrenciaRouter.post('/:id/anexos/blob', (req, res) => ocorrenciaController.adicionarAnexoBlob(req, res))
ocorrenciaRouter.post('/:id/anexos', limitadorUpload, upload.array('arquivos', 5), (req, res) =>
  ocorrenciaController.adicionarAnexos(req, res),
)
ocorrenciaRouter.delete('/:id/anexos/:anexoId', (req, res) => ocorrenciaController.excluirAnexo(req, res))