const UM_DIA_MS = 24 * 60 * 60 * 1000

/**
 * "Hoje" no fuso de Brasília, representado como meia-noite UTC.
 * As colunas @db.Date do Prisma chegam como meia-noite UTC, então comparar
 * nesse mesmo formato evita erros de um dia causados pelo fuso horário.
 */
export function hojeBrasil(agora: Date = new Date()): Date {
  const dataISO = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora) // ex.: 2026-11-26
  return new Date(`${dataISO}T00:00:00.000Z`)
}

/** Diferença em dias inteiros (a - b). */
export function diferencaEmDias(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / UM_DIA_MS)
}

/** Formata uma data @db.Date como dd/mm/aaaa (sempre em UTC para não "voltar" um dia). */
export function formatarData(data: Date | null | undefined): string {
  if (!data) return '-'
  return data.toLocaleDateString('pt-BR', { timeZone: 'UTC' })
}

/** Chave ano-mês (ex.: 2026-11) no fuso de Brasília. */
export function chaveMes(data: Date): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  }).format(data)
  return partes.slice(0, 7)
}
