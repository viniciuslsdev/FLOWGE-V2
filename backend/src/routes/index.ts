import { Router } from 'express'
import { saudeRouter } from './saude.routes'
import { authRouter } from './auth.routes'
import { obraRouter, etapaRouter } from './obra.routes'
import { tarefaRouter } from './tarefa.routes'
import { ocorrenciaRouter } from './ocorrencia.routes'
import { dashboardRouter, atividadeRouter } from './dashboard.routes'
import { lancamentoRouter } from './lancamento.routes'
import { adminRouter } from './admin.routes'
import { materialRouter, fornecedorRouter } from './material.routes'
import { documentoRouter } from './documento.routes'
import { arquivoRouter } from './arquivo.routes'
import { compromissoRouter } from './compromisso.routes'
import {
  quadroRouter,
  colunaRouter,
  cartaoRouter,
  etiquetaRouter,
  checklistRouter,
  itemChecklistRouter,
  anexoRouter,
  comentarioRouter,
} from './quadro.routes'

export const apiRouter = Router()

apiRouter.use('/saude', saudeRouter)
apiRouter.use('/auth', authRouter)
apiRouter.use('/obras', obraRouter)
apiRouter.use('/etapas', etapaRouter)
apiRouter.use('/tarefas', tarefaRouter)
apiRouter.use('/ocorrencias', ocorrenciaRouter)
apiRouter.use('/dashboard', dashboardRouter)
apiRouter.use('/atividades', atividadeRouter)
apiRouter.use('/lancamentos', lancamentoRouter)
apiRouter.use('/admin', adminRouter)
apiRouter.use('/materiais', materialRouter)
apiRouter.use('/fornecedores', fornecedorRouter)
apiRouter.use('/documentos', documentoRouter)
apiRouter.use('/arquivos', arquivoRouter)
apiRouter.use('/compromissos', compromissoRouter)
apiRouter.use('/quadros', quadroRouter)
apiRouter.use('/colunas', colunaRouter)
apiRouter.use('/cartoes', cartaoRouter)
apiRouter.use('/etiquetas', etiquetaRouter)
apiRouter.use('/checklists', checklistRouter)
apiRouter.use('/itens', itemChecklistRouter)
apiRouter.use('/anexos', anexoRouter)
apiRouter.use('/comentarios', comentarioRouter)

