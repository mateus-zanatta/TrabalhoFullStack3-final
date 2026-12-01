import type { Prioridade, StatusProjeto, StatusTarefa } from '@prisma/client'
import { diferencaEmDias, hojeBrasil } from './datas.js'

type ValorDecimal = { toString(): string } | number | string

export interface TarefaParaMetrica {
  status: StatusTarefa
  horasEstimadas: number
  horasTrabalhadas: number
  dataLimite: Date | null
  responsavel?: { valorHora: ValorDecimal } | null
}

export interface ProjetoParaMetrica {
  status: StatusProjeto
  prioridade: Prioridade
  orcamento: ValorDecimal
  dataInicio: Date
  dataPrevistaFim: Date
  tarefas: TarefaParaMetrica[]
}

export interface MetricasProjeto {
  totalTarefas: number
  tarefasConcluidas: number
  tarefasAtrasadas: number
  horasEstimadas: number
  horasTrabalhadas: number
  custoRealizado: number
  orcamento: number
  percentualOrcamento: number
  progresso: number
  percentualPrazo: number
  diasRestantes: number
  atrasado: boolean
}

const arred = (valor: number, casas = 1) => {
  const fator = 10 ** casas
  return Math.round(valor * fator) / fator
}

/**
 * Calcula os indicadores de um projeto a partir das suas tarefas:
 * - progresso: % das horas estimadas que pertencem a tarefas concluídas
 * - custo realizado: horas trabalhadas x valor/hora do responsável
 * - consumo do orçamento, % do prazo decorrido e atraso
 */
export function calcularMetricasProjeto(
  projeto: ProjetoParaMetrica,
  hoje: Date = hojeBrasil(),
): MetricasProjeto {
  const { tarefas } = projeto
  const totalTarefas = tarefas.length
  const concluidas = tarefas.filter((t) => t.status === 'CONCLUIDA')

  const horasEstimadas = tarefas.reduce((soma, t) => soma + t.horasEstimadas, 0)
  const horasTrabalhadas = tarefas.reduce((soma, t) => soma + t.horasTrabalhadas, 0)
  const horasConcluidas = concluidas.reduce((soma, t) => soma + t.horasEstimadas, 0)
  const custoRealizado = tarefas.reduce(
    (soma, t) => soma + t.horasTrabalhadas * Number(t.responsavel?.valorHora ?? 0),
    0,
  )

  let progresso = 0
  if (projeto.status === 'CONCLUIDO') progresso = 100
  else if (horasEstimadas > 0) progresso = (horasConcluidas / horasEstimadas) * 100
  else if (totalTarefas > 0) progresso = (concluidas.length / totalTarefas) * 100

  const orcamento = Number(projeto.orcamento)
  const percentualOrcamento = orcamento > 0 ? (custoRealizado / orcamento) * 100 : 0

  const prazoTotal = Math.max(diferencaEmDias(projeto.dataPrevistaFim, projeto.dataInicio), 1)
  const decorrido = Math.min(Math.max(diferencaEmDias(hoje, projeto.dataInicio), 0), prazoTotal)
  const encerrado = projeto.status === 'CONCLUIDO' || projeto.status === 'CANCELADO'
  const percentualPrazo = encerrado ? 100 : (decorrido / prazoTotal) * 100
  const diasRestantes = diferencaEmDias(projeto.dataPrevistaFim, hoje)

  const tarefasAtrasadas = tarefas.filter(
    (t) => t.status !== 'CONCLUIDA' && t.dataLimite !== null && t.dataLimite < hoje,
  ).length

  return {
    totalTarefas,
    tarefasConcluidas: concluidas.length,
    tarefasAtrasadas,
    horasEstimadas: arred(horasEstimadas),
    horasTrabalhadas: arred(horasTrabalhadas),
    custoRealizado: arred(custoRealizado, 2),
    orcamento,
    percentualOrcamento: arred(percentualOrcamento),
    progresso: Math.round(progresso),
    percentualPrazo: Math.round(percentualPrazo),
    diasRestantes,
    atrasado: !encerrado && projeto.dataPrevistaFim < hoje,
  }
}
