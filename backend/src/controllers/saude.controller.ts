import type { Request, Response } from 'express'
import { saudeService } from '../services/saude.service'

export class SaudeController {
  verificar(_req: Request, res: Response): void {
    res.status(200).json(saudeService.verificar())
  }
}

export const saudeController = new SaudeController()
