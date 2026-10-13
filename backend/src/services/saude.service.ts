/** Regras de negócio do serviço de saúde da API. */

export class SaudeService {
  /** Confirma que a aplicação está no ar. */
  verificar(): { ok: true } {
    return { ok: true }
  }
}

export const saudeService = new SaudeService()
