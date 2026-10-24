import type { Request, Response } from 'express'
import { arquivoService } from '../services/arquivo.service'
import { tokenArquivoSchema } from '../dtos/arquivo.dto'

function usuario(req: Request) {
  const u = req.usuario
  if (!u) throw new Error('sem usuário')
  return u
}

export class ArquivoController {
  async capacidades(_req: Request, res: Response) {
    res.status(200).json(arquivoService.capacidades())
  }

  async token(req: Request, res: Response) {
    const dados = tokenArquivoSchema.parse(req.body)
    res.status(201).json(await arquivoService.gerarToken(usuario(req), dados))
  }
}

export const arquivoController = new ArquivoController()
