/** Tokens de upload direto para o Vercel Blob, com validação de acesso por escopo. */

import { documentoService } from './documento.service'
import { ocorrenciaService } from './ocorrencia.service'
import { quadroService } from './quadro.service'
import {
  LIMITE_BLOB_BYTES,
  extensaoDoMime,
  gerarPathname,
  gerarTokenUploadBlob,
} from './armazenamento.service'
import { BusinessRuleError, NotFoundError } from '../errors'
import type { UsuarioPublico } from '../dtos/usuario.dto'
import type { TokenArquivoInput } from '../dtos/arquivo.dto'

export const arquivoService = {
  capacidades() {
    return documentoService.capacidades()
  },

  async gerarToken(usuario: UsuarioPublico, dados: TokenArquivoInput) {
    if (dados.tamanho_bytes > LIMITE_BLOB_BYTES) {
      throw new BusinessRuleError('Arquivo maior que 25 MB.')
    }

    if (dados.escopo === 'documento') {
      return documentoService.gerarTokenUpload(usuario, {
        obra_id: dados.referencia_id,
        mime_type: dados.mime_type,
        tamanho_bytes: dados.tamanho_bytes,
      })
    }

    if (!extensaoDoMime(dados.mime_type)) {
      throw new BusinessRuleError(`Tipo não suportado: ${dados.mime_type}`)
    }

    let prefixo: string
    if (dados.escopo === 'ocorrencia') {
      const ocorrencia = await ocorrenciaService.buscarPorId(usuario, dados.referencia_id)
      prefixo = `ocorrencias/${ocorrencia.id}/`
    } else {
      const cartao = await quadroService.buscarCartao(usuario, dados.referencia_id)
      if (!cartao) throw new NotFoundError('Cartão')
      prefixo = `cartoes/${cartao.id}/`
    }

    const pathname = gerarPathname(prefixo, dados.mime_type, dados.nome_original)
    const clientToken = await gerarTokenUploadBlob(pathname, dados.mime_type)
    return { clientToken, pathname }
  },
}
