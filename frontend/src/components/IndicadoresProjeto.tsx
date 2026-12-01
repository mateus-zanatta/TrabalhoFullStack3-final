import type { Metricas, StatusProjeto } from '../types'
import { dataCurta, moeda } from '../utils/formatadores'
import { BarraProgresso } from './ui'

/** Cor da barra de orçamento: verde até 80%, âmbar até 100%, vermelho acima disso. */
export const corOrcamento = (percentual: number) =>
  percentual > 100 ? 'bg-rose-500' : percentual > 80 ? 'bg-amber-500' : 'bg-emerald-500'

/** Texto do prazo: "Faltam X dias", "Atrasado há X dias" ou "Concluído em ...". */
export function textoPrazo(m: Metricas, status: StatusProjeto, dataPrevistaFim: string, dataConclusao: string | null) {
  if (status === 'CONCLUIDO') return { texto: `Concluído em ${dataCurta(dataConclusao)}`, alerta: false }
  if (status === 'CANCELADO') return { texto: 'Projeto cancelado', alerta: false }
  if (m.atrasado) return { texto: `Atrasado há ${Math.abs(m.diasRestantes)} dia(s)`, alerta: true }
  if (m.diasRestantes === 0) return { texto: 'Termina hoje', alerta: true }
  return { texto: `Faltam ${m.diasRestantes} dia(s) · ${dataCurta(dataPrevistaFim)}`, alerta: false }
}

export function LinhaIndicador({
  rotulo,
  valor,
  percentual,
  cor,
}: {
  rotulo: string
  valor: string
  percentual: number
  cor?: string
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">{rotulo}</span>
        <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">{valor}</span>
      </div>
      <BarraProgresso valor={percentual} cor={cor} rotulo={rotulo} />
    </div>
  )
}

export function IndicadoresResumidos({ m }: { m: Metricas }) {
  return (
    <div className="space-y-3">
      <LinhaIndicador rotulo="Progresso" valor={`${m.progresso}%`} percentual={m.progresso} />
      <LinhaIndicador
        rotulo="Orçamento consumido"
        valor={`${m.percentualOrcamento.toLocaleString('pt-BR')}% de ${moeda(m.orcamento)}`}
        percentual={m.percentualOrcamento}
        cor={corOrcamento(m.percentualOrcamento)}
      />
    </div>
  )
}
