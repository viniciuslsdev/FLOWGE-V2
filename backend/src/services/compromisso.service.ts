import { compromissoRepository } from '../repositories/compromisso.repository'
import { obraRepository } from '../repositories/obra.repository'
import { obraMembroRepository } from '../repositories/obra-membro.repository'
import { BusinessRuleError, NotFoundError, ForbiddenError } from '../errors'
import type { UsuarioPublico } from '../dtos/usuario.dto'
import type { CriarCompromissoInput } from '../dtos/compromisso.dto'

async function verificarAcesso(usuario: UsuarioPublico, obraId: string) {
  const obra = await obraRepository.buscarPorId(obraId)
  if (!obra) throw new NotFoundError('Obra')
  if (usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN') return
  if (obra.dono_id !== usuario.id) {
    const membro = await obraMembroRepository.buscar(obraId, usuario.id)
    if (!membro) throw new ForbiddenError('Acesso negado à obra.')
  }
}

export const compromissoService = {
  async criar(usuario: UsuarioPublico, dados: CriarCompromissoInput) {
    await verificarAcesso(usuario, dados.obra_id)
    return compromissoRepository.criar({
      obra: { connect: { id: dados.obra_id } },
      titulo: dados.titulo,
      descricao: dados.descricao,
      data: new Date(dados.data),
      hora_inicio: dados.hora_inicio,
      hora_fim: dados.hora_fim,
    })
  },
  async listarPorObra(usuario: UsuarioPublico, obraId: string) { await verificarAcesso(usuario, obraId); return compromissoRepository.listarPorObra(obraId) },
  async listarEntre(usuario: UsuarioPublico, inicio: string, fim: string) {
    const dataInicio = new Date(inicio)
    const dataFim = new Date(fim)
    if (Number.isNaN(dataInicio.getTime()) || Number.isNaN(dataFim.getTime())) {
      throw new BusinessRuleError('Período inválido.')
    }
    if (dataInicio > dataFim) throw new BusinessRuleError('A data inicial deve ser anterior à final.')
    if (dataFim.getTime() - dataInicio.getTime() > 366 * 24 * 60 * 60 * 1000) {
      throw new BusinessRuleError('O período máximo de consulta é de 366 dias.')
    }

    const admin = usuario.papel === 'ADMIN' || usuario.papel === 'SUPERADMIN'
    return compromissoRepository.listarEntre(inicio, fim, admin ? undefined : usuario.id)
  },
  async excluir(usuario: UsuarioPublico, id: string) {
    const c = await compromissoRepository.buscarPorId(id)
    if (!c) throw new NotFoundError('Compromisso')
    await verificarAcesso(usuario, c.obra_id)
    await compromissoRepository.excluir(id)
  },
}
