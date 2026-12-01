import type { ReactNode } from 'react'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { api, mensagemErro } from '../services/api'
import { paginaInicial, useAuth } from '../stores/authStore'
import { useTema } from '../contexts/ThemeContext'
import type { UsuarioLogado } from '../types'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? ''

export const loginGoogleDisponivel = CLIENT_ID.length > 0

/** Carrega o SDK do Google só quando o Client ID foi configurado. */
export function ProvedorGoogle({ children }: { children: ReactNode }) {
  if (!loginGoogleDisponivel) return children
  // Na versão 0.13 da biblioteca o idioma é definido no provider (e não mais no botão)
  return (
    <GoogleOAuthProvider clientId={CLIENT_ID} locale="pt-BR">
      {children}
    </GoogleOAuthProvider>
  )
}

/**
 * Login Social (OAuth 2.0): o Google autentica o usuário e entrega um ID Token (credential).
 * O front-end envia esse token para a API (/auth/google), que o valida e devolve o JWT da aplicação.
 */
export function BotaoGoogle({ manterConectado }: { manterConectado: boolean }) {
  const { tema } = useTema()
  const logar = useAuth((estado) => estado.logar)
  const navigate = useNavigate()

  if (!loginGoogleDisponivel) {
    return (
      <p className="rounded-lg bg-slate-100 px-3 py-2 text-center text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        Login com Google indisponível: configure VITE_GOOGLE_CLIENT_ID.
      </p>
    )
  }

  return (
    <div className="flex justify-center">
      <GoogleLogin
        text="signin_with"
        shape="rectangular"
        theme={tema === 'escuro' ? 'filled_black' : 'outline'}
        onSuccess={async (resposta) => {
          try {
            const usuario = await api<UsuarioLogado>('/auth/google', 'POST', { credential: resposta.credential })
            logar(usuario, manterConectado)
            toast.success(`Bem-vindo(a), ${usuario.nome.split(' ')[0]}!`)
            navigate(paginaInicial(usuario), { replace: true })
          } catch (erro) {
            toast.error(mensagemErro(erro))
          }
        }}
        onError={() => {
          toast.error('Não foi possível entrar com o Google')
        }}
      />
    </div>
  )
}
