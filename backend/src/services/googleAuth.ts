import { OAuth2Client } from 'google-auth-library'

export interface DadosGoogle {
  googleId: string
  email: string
  nome: string
  foto: string | null
  emailVerificado: boolean
}

let cliente: OAuth2Client | null = null

export function loginGoogleConfigurado() {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim())
}

/**
 * Valida o ID Token (JWT) que o front-end recebeu do Google.
 * A biblioteca confere a assinatura do Google, o emissor (iss),
 * o destinatário (aud = nosso Client ID) e a expiração (exp).
 */
export async function verificarTokenGoogle(credential: string): Promise<DadosGoogle> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  if (!clientId) throw new Error('GOOGLE_CLIENT_ID não configurado')

  cliente ??= new OAuth2Client(clientId)
  const ticket = await cliente.verifyIdToken({ idToken: credential, audience: clientId })
  const payload = ticket.getPayload()

  if (!payload?.sub || !payload.email) {
    throw new Error('Token do Google sem os dados do usuário')
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    nome: (payload.name ?? payload.email).slice(0, 60),
    foto: payload.picture ?? null,
    emailVerificado: payload.email_verified === true,
  }
}
