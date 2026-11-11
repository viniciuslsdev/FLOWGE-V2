/** Regras de negócio de atividades (feed). */

import { atividadeRepository } from '../repositories/atividade.repository'
import { obraService } from './obra.service'
import type { UsuarioPublico } from '../dtos/usuario.dto'

export class AtividadeService {
  async listar(usuario: UsuarioPublico, filtro: { obraId?: string; limite?: number }) {
    if (usuario.papel !== 'ADMIN' && usuario.papel !== 'SUPERADMIN') {
      filtro.limite = Math.min(filtro.limite ?? 50, 100)
      if (filtro.obraId) await obraService.buscarPorId(usuario, filtro.obraId)
      return atividadeRepository.listar({ ...filtro, acessoUsuarioId: usuario.id })
    }
    return atividadeRepository.listar(filtro)
  }
}

export const atividadeService = new AtividadeService()