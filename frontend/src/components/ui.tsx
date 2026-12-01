import { useEffect, useRef, type ReactNode } from 'react'
import { LoaderCircle, Sparkles, TriangleAlert, X } from 'lucide-react'
import { iniciais } from '../utils/formatadores'

// Classes Tailwind reaproveitadas em toda a aplicação
export const classeInput =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
export const classeLabel = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300'
export const classeErroCampo = 'mt-1 text-xs font-medium text-rose-600 dark:text-rose-400'
export const classeBotaoPrimario =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60'
export const classeBotaoSecundario =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
export const classeBotaoPerigo =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60'
export const classeBotaoIA =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60'
export const classeCartao =
  'rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900'

export function Badge({ classe, children }: { classe: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${classe}`}>
      {children}
    </span>
  )
}

export function Avatar({ nome, foto, tamanho = 'md' }: { nome: string; foto?: string | null; tamanho?: 'sm' | 'md' | 'lg' }) {
  const medidas = { sm: 'h-6 w-6 text-[10px]', md: 'h-8 w-8 text-xs', lg: 'h-11 w-11 text-sm' }[tamanho]
  if (foto) {
    return <img src={foto} alt={nome} title={nome} referrerPolicy="no-referrer" className={`${medidas} shrink-0 rounded-full object-cover`} />
  }
  return (
    <span
      title={nome}
      className={`${medidas} inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300`}
    >
      {iniciais(nome)}
    </span>
  )
}

/** Barra de progresso; "alerta" pinta de âmbar/vermelho conforme o valor passa dos limites. */
export function BarraProgresso({
  valor,
  cor = 'bg-indigo-600',
  rotulo,
}: {
  valor: number
  cor?: string
  rotulo?: string
}) {
  const largura = Math.min(Math.max(valor, 0), 100)
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
      role="progressbar"
      aria-valuenow={Math.round(valor)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={rotulo}
    >
      <div className={`h-full rounded-full ${cor} transition-all`} style={{ width: `${largura}%` }} />
    </div>
  )
}

export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500 dark:text-slate-400">
      <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
      {texto}
    </div>
  )
}

export function MensagemErro({ mensagem, aoTentarDeNovo }: { mensagem: string; aoTentarDeNovo?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
      <TriangleAlert className="h-6 w-6" aria-hidden />
      <p>{mensagem}</p>
      {aoTentarDeNovo && (
        <button type="button" onClick={aoTentarDeNovo} className={classeBotaoSecundario}>
          Tentar de novo
        </button>
      )}
    </div>
  )
}

export function EstadoVazio({ titulo, descricao, acao }: { titulo: string; descricao?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700">
      <p className="font-semibold text-slate-700 dark:text-slate-200">{titulo}</p>
      {descricao && <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">{descricao}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  )
}

/** Mostra de onde veio a resposta da IA: Gemini ou regras locais (quando a IA não está disponível). */
export function SeloOrigemIA({ origem, modelo }: { origem: string | null | undefined; modelo?: string }) {
  if (origem === 'gemini') {
    return (
      <Badge classe="bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300">
        <Sparkles className="h-3 w-3" aria-hidden /> Gerado pelo Gemini{modelo ? ` (${modelo})` : ''}
      </Badge>
    )
  }
  return (
    <Badge classe="bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300">
      Regras locais (sem IA)
    </Badge>
  )
}

export function Modal({
  aberto,
  titulo,
  aoFechar,
  children,
  largura = 'max-w-lg',
}: {
  aberto: boolean
  titulo: string
  aoFechar: () => void
  children: ReactNode
  largura?: string
}) {
  const caixa = useRef<HTMLDivElement>(null)
  // Guarda a função mais recente sem refazer o efeito (assim o foco não "pula" a cada renderização)
  const fecharRef = useRef(aoFechar)
  useEffect(() => {
    fecharRef.current = aoFechar
  })

  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && fecharRef.current()
    document.addEventListener('keydown', aoTeclar)
    caixa.current?.focus()
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aberto])

  if (!aberto) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:items-center">
      <div
        ref={caixa}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`w-full ${largura} rounded-2xl bg-white shadow-xl outline-none dark:bg-slate-900 dark:ring-1 dark:ring-slate-700`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold">{titulo}</h2>
          <button
            type="button"
            onClick={aoFechar}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  )
}

export function TituloPagina({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: string; acoes?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  )
}
