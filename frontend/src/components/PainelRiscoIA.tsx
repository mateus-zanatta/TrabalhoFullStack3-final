import { useState } from 'react'
import { toast } from 'sonner'
import { BrainCircuit, Lightbulb, LoaderCircle, RefreshCw, ShieldAlert } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import type { Projeto, ResultadoAnaliseRisco } from '../types'
import { COR_RISCO, ROTULO_RISCO, dataHora } from '../utils/formatadores'
import { Badge, BarraProgresso, SeloOrigemIA, classeBotaoIA, classeCartao } from './ui'

const COR_BARRA_RISCO = { BAIXO: 'bg-emerald-500', MEDIO: 'bg-amber-500', ALTO: 'bg-rose-500' } as const

/**
 * Análise de risco com IA. O resultado fica salvo no banco: a tela mostra a última
 * análise sem consultar a IA de novo, e o gerente pode pedir uma nova análise.
 */
export function PainelRiscoIA({
  projeto,
  podeAnalisar,
  aoAtualizar,
}: {
  projeto: Projeto
  podeAnalisar: boolean
  aoAtualizar: (analise: ResultadoAnaliseRisco) => void
}) {
  const [analisando, setAnalisando] = useState(false)

  async function analisar() {
    setAnalisando(true)
    try {
      const analise = await api<ResultadoAnaliseRisco>(`/projetos/${projeto.id}/analise-risco`, 'POST')
      aoAtualizar(analise)
      if (analise.aviso) toast.info(analise.aviso)
      else toast.success('Análise de risco concluída pelo Gemini')
    } catch (erro) {
      toast.error(mensagemErro(erro))
    } finally {
      setAnalisando(false)
    }
  }

  const nivel = projeto.riscoNivel

  return (
    <section className={`${classeCartao} flex flex-col gap-4`} aria-labelledby="titulo-risco">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-violet-100 p-2 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
            <BrainCircuit className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 id="titulo-risco" className="font-semibold">Análise de risco com IA</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Prazo, orçamento, andamento e complexidade</p>
          </div>
        </div>
        {podeAnalisar && (
          <button type="button" onClick={analisar} disabled={analisando} className={classeBotaoIA}>
            {analisando ? <LoaderCircle className="h-4 w-4 animate-spin" /> : nivel ? <RefreshCw className="h-4 w-4" /> : <BrainCircuit className="h-4 w-4" />}
            {analisando ? 'Consultando a IA...' : nivel ? 'Reanalisar' : 'Analisar risco'}
          </button>
        )}
      </div>

      {!nivel ? (
        <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
          Este projeto ainda não foi analisado.{' '}
          {podeAnalisar ? 'Clique em "Analisar risco" para a IA avaliar a situação.' : 'Peça ao gerente para executar a análise.'}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Badge classe={`${COR_RISCO[nivel]} text-sm`}>Risco {ROTULO_RISCO[nivel].toLowerCase()}</Badge>
            <div className="min-w-40 flex-1">
              <BarraProgresso valor={projeto.riscoPontuacao ?? 0} cor={COR_BARRA_RISCO[nivel]} rotulo="Pontuação de risco" />
            </div>
            <span className="text-sm font-semibold tabular-nums">{projeto.riscoPontuacao}/100</span>
          </div>

          {projeto.riscoResumo && <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{projeto.riscoResumo}</p>}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-rose-700 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4" aria-hidden /> Fatores de risco
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                {projeto.riscoFatores.map((fator) => (
                  <li key={fator} className="flex gap-2"><span className="text-rose-400">•</span>{fator}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                <Lightbulb className="h-4 w-4" aria-hidden /> Recomendações
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                {projeto.riscoRecomendacoes.map((rec) => (
                  <li key={rec} className="flex gap-2"><span className="text-emerald-500">•</span>{rec}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <SeloOrigemIA origem={projeto.riscoOrigem} />
            <span>Analisado em {dataHora(projeto.riscoAnalisadoEm)}</span>
          </div>
        </>
      )}
    </section>
  )
}
