import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import type { UsuarioLogado } from '../types'

interface AuthState {
  usuario: UsuarioLogado | null
  manterConectado: boolean
  logar: (usuario: UsuarioLogado, manterConectado: boolean) => void
  deslogar: () => void
}

/**
 * Onde o login fica salvo (aula de Contextos: "combine os dois"):
 * - "Manter conectado" marcado  -> localStorage (sobrevive ao fechar o navegador)
 * - desmarcado                  -> sessionStorage (vale só enquanto a aba estiver aberta)
 * O Zustand mantém o estado reativo em memória; o storage só garante a persistência.
 */
const armazenamento: StateStorage = {
  getItem: (nome) => localStorage.getItem(nome) ?? sessionStorage.getItem(nome),
  setItem: (nome, valor) => {
    const manter = Boolean(JSON.parse(valor)?.state?.manterConectado)
    ;(manter ? localStorage : sessionStorage).setItem(nome, valor)
    ;(manter ? sessionStorage : localStorage).removeItem(nome)
  },
  removeItem: (nome) => {
    localStorage.removeItem(nome)
    sessionStorage.removeItem(nome)
  },
}

/** Lê a data de expiração (exp) de dentro do JWT, sem precisar de biblioteca. */
export function tokenExpirado(token: string): boolean {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(base64)) as { exp?: number }
    return !exp || exp * 1000 < Date.now()
  } catch {
    return true
  }
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      usuario: null,
      manterConectado: false,
      logar: (usuario, manterConectado) => set({ usuario, manterConectado }),
      deslogar: () => set({ usuario: null, manterConectado: false }),
    }),
    {
      name: 'projetati-auth',
      storage: createJSONStorage(() => armazenamento),
      // Ao reabrir o sistema, descarta um login cujo token já venceu
      onRehydrateStorage: () => (estado) => {
        if (estado?.usuario && tokenExpirado(estado.usuario.token)) estado.deslogar()
      },
    },
  ),
)

export const ehGestor = (usuario: UsuarioLogado | null) =>
  usuario?.perfil === 'ADMIN' || usuario?.perfil === 'GERENTE'

export const paginaInicial = (usuario: UsuarioLogado | null) => (ehGestor(usuario) ? '/' : '/minhas-tarefas')
