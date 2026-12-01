import type { Metodologia, NivelRisco, Perfil, Prioridade, StatusProjeto, StatusTarefa } from '../types'

export const moeda = (valor: number | string) =>
  Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const moedaCompacta = (valor: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(valor)

export const numero = (valor: number) => valor.toLocaleString('pt-BR')

/**
 * Datas "puras" (sem hora) chegam da API como meia-noite UTC (ex.: 2026-12-01T00:00:00Z).
 * Formatar em UTC evita que, no fuso do Brasil (UTC-3), a data apareça como 30/11.
 */
export const dataCurta = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—'

export const dataHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'

/** Valor para <input type="date"> (aaaa-mm-dd). */
export const paraInputData = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '')

export const iniciais = (nome: string) =>
  nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase()

export const ROTULO_STATUS_PROJETO: Record<StatusProjeto, string> = {
  PLANEJAMENTO: 'Planejamento',
  EM_ANDAMENTO: 'Em andamento',
  PAUSADO: 'Pausado',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
}

export const ROTULO_STATUS_TAREFA: Record<StatusTarefa, string> = {
  A_FAZER: 'A fazer',
  EM_ANDAMENTO: 'Em andamento',
  EM_REVISAO: 'Em revisão',
  CONCLUIDA: 'Concluída',
}

export const ROTULO_PRIORIDADE: Record<Prioridade, string> = {
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
}

export const ROTULO_METODOLOGIA: Record<Metodologia, string> = {
  SCRUM: 'Scrum',
  KANBAN: 'Kanban',
  CASCATA: 'Cascata',
  HIBRIDA: 'Híbrida',
}

export const ROTULO_PERFIL: Record<Perfil, string> = {
  ADMIN: 'Administrador',
  GERENTE: 'Gerente',
  COLABORADOR: 'Colaborador',
}

export const ROTULO_RISCO: Record<NivelRisco | 'NAO_ANALISADO', string> = {
  BAIXO: 'Baixo',
  MEDIO: 'Médio',
  ALTO: 'Alto',
  NAO_ANALISADO: 'Não analisado',
}

export const COR_STATUS_PROJETO: Record<StatusProjeto, string> = {
  PLANEJAMENTO: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  EM_ANDAMENTO: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
  PAUSADO: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  CONCLUIDO: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  CANCELADO: 'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
}

export const COR_STATUS_TAREFA: Record<StatusTarefa, string> = {
  A_FAZER: 'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
  EM_ANDAMENTO: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
  EM_REVISAO: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
  CONCLUIDA: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
}

export const COR_PRIORIDADE: Record<Prioridade, string> = {
  BAIXA: 'bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300',
  MEDIA: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  ALTA: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  CRITICA: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
}

export const COR_RISCO: Record<NivelRisco, string> = {
  BAIXO: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  MEDIO: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  ALTO: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
}

export const STATUS_PROJETO: StatusProjeto[] = ['PLANEJAMENTO', 'EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO', 'CANCELADO']
export const STATUS_TAREFA: StatusTarefa[] = ['A_FAZER', 'EM_ANDAMENTO', 'EM_REVISAO', 'CONCLUIDA']
export const PRIORIDADES: Prioridade[] = ['BAIXA', 'MEDIA', 'ALTA', 'CRITICA']
export const METODOLOGIAS: Metodologia[] = ['SCRUM', 'KANBAN', 'CASCATA', 'HIBRIDA']
