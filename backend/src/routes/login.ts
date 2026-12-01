import { Router } from 'express'
import bcrypt from 'bcrypt'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { montaRespostaLogin } from '../utils/token.js'

const router = Router()

const loginSchema = z.object({
  email: z.email().max(80),
  senha: z.string().min(1).max(60),
})

// POST /login -> login tradicional com e-mail e senha
router.post('/', async (req, res) => {
  const valida = loginSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: 'Informe e-mail e senha válidos' })
    return
  }

  const email = valida.data.email.toLowerCase()
  const usuario = await prisma.usuario.findUnique({ where: { email } })

  // Mesma mensagem para "e-mail não existe" e "senha errada" (não revela quais e-mails existem)
  const mensagemPadrao = 'E-mail ou senha incorretos'

  if (!usuario || !usuario.senha) {
    res.status(401).json({ erro: mensagemPadrao })
    return
  }

  const senhaConfere = await bcrypt.compare(valida.data.senha, usuario.senha)
  if (!senhaConfere) {
    res.status(401).json({ erro: mensagemPadrao })
    return
  }

  if (!usuario.ativo) {
    res.status(403).json({ erro: 'Usuário desativado. Procure o administrador.' })
    return
  }

  res.json(montaRespostaLogin(usuario))
})

export default router
