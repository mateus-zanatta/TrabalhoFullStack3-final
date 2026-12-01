import type { NextFunction, Request, Response } from 'express'
import type { Perfil } from '@prisma/client'

/**
 * Libera a rota apenas para os perfis informados.
 * Deve ser usado depois do verificaToken.
 * Ex.: router.post('/', verificaToken, verificaPerfil('ADMIN', 'GERENTE'), ...)
 */
export function verificaPerfil(...perfis: Perfil[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.userLogadoPerfil || !perfis.includes(req.userLogadoPerfil)) {
      res.status(403).json({ erro: 'Acesso negado para o seu perfil de usuário' })
      return
    }
    next()
  }
}
