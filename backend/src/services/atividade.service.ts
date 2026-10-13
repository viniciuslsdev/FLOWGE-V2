/** Regras de negócio de atividades (feed). */

import { atividadeRepository } from '../repositories/atividade.repository'
import type { UsuarioPublico } from '../dtos/usuario.dto'

export class AtividadeService {
  async listar(usuario: UsuarioPublico, filtro: { obraId?: string; limite?: number }) {
    if (usuario.papel !== 'ADMIN' && usuario.papel !== 'SUPERADMIN') {
      filtro.limite = Math.min(filtro.limite ?? 50, 100)
    }
    return atividadeRepository.listar(filtro)
  }
}

export const atividadeService = new AtividadeService()