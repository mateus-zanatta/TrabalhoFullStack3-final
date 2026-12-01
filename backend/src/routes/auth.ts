import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { loginGoogleConfigurado, verificarTokenGoogle, type DadosGoogle } from '../services/googleAuth.js'
import { montaRespostaLogin } from '../utils/token.js'

const router = Router()

const googleSchema = z.object({ credential: z.string().min(20) })

// POST /auth/google -> Login Social (OAuth 2.0 / OpenID Connect)
// O front-end envia o ID Token recebido do Google; a API valida o token,
// cadastra (ou vincula) o usuário e devolve o JWT da própria aplicação.
router.post('/google', async (req, res) => {
  const valida = googleSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: 'Credencial do Google não informada' })
    return
  }

  if (!loginGoogleConfigurado()) {
    res.status(503).json({ erro: 'Login com Google não configurado no servidor (GOOGLE_CLIENT_ID)' })
    return
  }

  let dados: DadosGoogle
  try {
    dados = await verificarTokenGoogle(valida.data.credential)
  } catch {
    res.status(401).json({ erro: 'Token do Google inválido ou expirado' })
    return
  }

  if (!dados.emailVerificado) {
    res.status(401).json({ erro: 'O e-mail desta conta Google não foi verificado' })
    return
  }

  // 1) Já entrou com este Google antes?
  let usuario = await prisma.usuario.findUnique({ where: { googleId: dados.googleId } })

  if (!usuario) {
    const existente = await prisma.usuario.findUnique({ where: { email: dados.email } })
    if (existente) {
      // 2) Já tinha cadastro com o mesmo e-mail: vincula a conta Google
      usuario = await prisma.usuario.update({
        where: { id: existente.id },
        data: { googleId: dados.googleId, foto: existente.foto ?? dados.foto },
      })
    } else {
      // 3) Primeiro acesso: cria o usuário sem senha, com perfil COLABORADOR
      usuario = await prisma.usuario.create({
        data: {
          nome: dados.nome,
          email: dados.email,
          googleId: dados.googleId,
          foto: dados.foto,
          perfil: 'COLABORADOR',
        },
      })
    }
  }

  if (!usuario.ativo) {
    res.status(403).json({ erro: 'Usuário desativado. Procure o administrador.' })
    return
  }

  res.json(montaRespostaLogin(usuario))
})

export default router
