import jwt from 'jsonwebtoken'
import type { Usuario } from '@prisma/client'
import type { TokenPayload } from '../middlewares/verificaToken.js'

/** Gera o JWT e monta a resposta padrão dos logins (e-mail/senha e Google). */
export function montaRespostaLogin(usuario: Usuario) {
  const payload: TokenPayload = {
    userLogadoId: usuario.id,
    userLogadoNome: usuario.nome,
    userLogadoPerfil: usuario.perfil,
  }

  const token = jwt.sign(payload, process.env.JWT_KEY as string, { expiresIn: '8h' })

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    cargo: usuario.cargo,
    foto: usuario.foto,
    token,
  }
}
