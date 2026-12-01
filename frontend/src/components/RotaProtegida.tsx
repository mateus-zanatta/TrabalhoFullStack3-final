import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { paginaInicial, useAuth } from '../stores/authStore'
import type { Perfil } from '../types'

/** Só deixa entrar usuários logados (e, se informado, com um dos perfis permitidos). */
export function RotaProtegida({ perfis, children }: { perfis?: Perfil[]; children: ReactNode }) {
  const usuario = useAuth((estado) => estado.usuario)
  const location = useLocation()

  if (!usuario) {
    return <Navigate to="/login" replace state={{ de: location.pathname }} />
  }
  if (perfis && !perfis.includes(usuario.perfil)) {
    return <Navigate to={paginaInicial(usuario)} replace />
  }
  return children
}
