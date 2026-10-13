import type { Request, Response } from 'express'
import { materialService } from '../services/material.service'
import { fornecedorService } from '../services/fornecedor.service'
import { param } from '../utils/param'
import { criarMaterialSchema, atualizarMaterialSchema, criarFornecedorSchema, atualizarFornecedorSchema } from '../dtos/material.dto'

function usuario(req: Request) { const u=req.usuario; if(!u) throw new Error('sem usuário'); return u }

export class MaterialController {
  async criar(req: Request, res: Response) { res.status(201).json({ material: await materialService.criar(usuario(req), criarMaterialSchema.parse(req.body)) }) }
  async listar(req: Request, res: Response) {
    const obraId = typeof req.query.obraId === 'string' ? req.query.obraId : ''
    res.status(200).json({ materiais: await materialService.listar(usuario(req), obraId) })
  }
  async atualizar(req: Request, res: Response) { res.status(200).json({ material: await materialService.atualizar(usuario(req), param(req,'id'), atualizarMaterialSchema.parse(req.body)) }) }
  async excluir(req: Request, res: Response) { await materialService.excluir(usuario(req), param(req,'id')); res.status(204).send() }

  async criarFornecedor(req: Request, res: Response) { res.status(201).json({ fornecedor: await fornecedorService.criar(usuario(req), criarFornecedorSchema.parse(req.body)) }) }
  async listarFornecedores(req: Request, res: Response) {
    const obraId = typeof req.query.obraId === 'string' ? req.query.obraId : ''
    res.status(200).json({ fornecedores: await fornecedorService.listar(usuario(req), obraId) })
  }
  async atualizarFornecedor(req: Request, res: Response) { res.status(200).json({ fornecedor: await fornecedorService.atualizar(usuario(req), param(req,'id'), atualizarFornecedorSchema.parse(req.body)) }) }
  async excluirFornecedor(req: Request, res: Response) { await fornecedorService.excluir(usuario(req), param(req,'id')); res.status(204).send() }
}
export const materialController = new MaterialController()
