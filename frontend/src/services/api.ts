import { toast } from 'sonner'
import { useAuth } from '../stores/authStore'

// Endereço da API, gravado no build (VITE_API_URL). Ganha https:// se faltar e perde
// a barra final, para evitar os erros de digitação mais comuns.
function normalizarUrlApi(valor: string | undefined): string {
  const texto = (valor ?? '').trim().replace(/\/+$/, '')
  if (!texto) return 'http://localhost:3000'
  return /^https?:\/\//i.test(texto) ? texto : `https://${texto}`
}

export const URL_API = normalizarUrlApi(import.meta.env.VITE_API_URL)

export class ErroApi extends Error {
  status: number
  detalhes?: string[]

  constructor(mensagem: string, status: number, detalhes?: string[]) {
    super(mensagem)
    this.status = status
    this.detalhes = detalhes
  }
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/**
 * Chamada à API com o token JWT do usuário logado.
 * Se a API responder 401 (token vencido ou usuário desativado), faz logout:
 * como o Zustand é reativo, as rotas protegidas redirecionam para o login sozinhas.
 */
export async function api<T>(caminho: string, metodo: Metodo = 'GET', corpo?: unknown): Promise<T> {
  const { usuario, deslogar } = useAuth.getState()

  let resposta: Response
  try {
    resposta = await fetch(`${URL_API}${caminho}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(usuario && { Authorization: `Bearer ${usuario.token}` }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch (erro) {
    console.error(`Falha ao chamar a API em ${URL_API}${caminho}:`, erro)
    throw new ErroApi(
      `Não foi possível conectar à API (${URL_API}). Confira se o back-end está no ar, se VITE_API_URL aponta para ele e se o endereço deste site está em FRONTEND_URL.`,
      0,
    )
  }

  const dados = await resposta.json().catch(() => null)

  if (!resposta.ok) {
    if (resposta.status === 401 && usuario) {
      deslogar()
      toast.error('Sua sessão expirou. Entre novamente.')
    }
    throw new ErroApi(dados?.erro ?? `Erro ${resposta.status}`, resposta.status, dados?.detalhes)
  }

  return dados as T
}

export const mensagemErro = (erro: unknown) =>
  erro instanceof Error ? erro.message : 'Ocorreu um erro inesperado'
