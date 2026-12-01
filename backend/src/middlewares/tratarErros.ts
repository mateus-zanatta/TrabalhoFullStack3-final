import type { NextFunction, Request, Response } from 'express'
import { Prisma } from '@prisma/client'

/**
 * Tratamento centralizado de erros. No Express 5, erros lançados dentro de
 * rotas async chegam aqui automaticamente (não precisa de try/catch em tudo).
 */
export function tratarErros(erro: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (erro instanceof Prisma.PrismaClientKnownRequestError) {
    if (erro.code === 'P2025') {
      res.status(404).json({ erro: 'Registro não encontrado' })
      return
    }
    if (erro.code === 'P2002') {
      const campos = (erro.meta?.target as string[] | undefined)?.join(', ') ?? 'campo único'
      res.status(409).json({ erro: `Já existe um registro com este valor (${campos})` })
      return
    }
    if (erro.code === 'P2003') {
      res.status(400).json({ erro: 'Referência inválida: verifique os registros relacionados' })
      return
    }
  }

  if (erro instanceof SyntaxError && 'body' in erro) {
    res.status(400).json({ erro: 'JSON inválido no corpo da requisição' })
    return
  }

  console.error('Erro não tratado:', erro)
  res.status(500).json({ erro: 'Erro interno do servidor' })
}
