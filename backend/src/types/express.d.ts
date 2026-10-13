/** Anexa o usuário autenticado ao objeto Request do Express. */

import type { UsuarioPublico } from '../dtos/usuario.dto'

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioPublico
    }
  }
}