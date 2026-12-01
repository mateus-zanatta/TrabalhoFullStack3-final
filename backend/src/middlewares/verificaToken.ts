import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import type { Perfil } from '@prisma/client'
import { prisma } from '../lib/prisma.js'

export interface TokenPayload {
  userLogadoId: string
  userLogadoNome: string
  userLogadoPerfil: Perfil
}

// Acrescenta os dados do usuário logado no objeto "req" do Express
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userLogadoId?: string
      userLogadoNome?: string
      userLogadoPerfil?: Perfil
    }
  }
}

export async function verificaToken(req: Request, res: Response, next: NextFunction) {
  const { authorization } = req.headers

  if (!authorization || !authorization.startsWith('Bearer ')) {
    res.status(401).json({ erro: 'Token não informado' })
    return
  }

  const token = authorization.split(' ')[1]

  let decode: TokenPayload
  try {
    decode = jwt.verify(token, process.env.JWT_KEY as string) as TokenPayload
  } catch {
    res.status(401).json({ erro: 'Token inválido ou expirado' })
    return
  }

  // Confere no banco se o usuário ainda existe e está ativo, e usa o perfil
  // atual (assim uma mudança de perfil vale na hora, sem novo login).
  const usuario = await prisma.usuario.findUnique({
    where: { id: decode.userLogadoId },
    select: { id: true, nome: true, perfil: true, ativo: true },
  })

  if (!usuario || !usuario.ativo) {
    res.status(401).json({ erro: 'Usuário inexistente ou desativado' })
    return
  }

  req.userLogadoId = usuario.id
  req.userLogadoNome = usuario.nome
  req.userLogadoPerfil = usuario.perfil
  next()
}
