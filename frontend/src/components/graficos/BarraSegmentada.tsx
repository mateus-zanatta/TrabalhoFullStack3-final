import { useState } from 'react'

export interface ParteSegmento {
  chave: string
  rotulo: string
  valor: number
  cor: string
  corTexto: string
}

/**
 * Barra segmentada "alta": um todo dividido em partes (até 6), lida de relance.
 * Cada parte é um bloco proporcional ao valor, com a parcela impressa dentro quando cabe,
 * 2px de espaço (cor da superfície) entre blocos e uma legenda com os nomes na mesma ordem.
 * Passar o mouse ou focar com o teclado mostra nome, quantidade e percentual.
 */
export function BarraSegmentada({ partes, unidade }: { partes: ParteSegmento[]; unidade: string }) {
  const [ativa, setAtiva] = useState<string | null>(null)
  const total = partes.reduce((soma, p) => soma + p.valor, 0)
  const visiveis = partes.filter((p) => p.valor > 0)
  const destaque = partes.find((p) => p.chave === ativa)

  if (total === 0) return <p className="text-sm text-slate-500">Sem dados.</p>

  return (
    <div className="space-y-3">
      <div
        className="flex h-7 w-full gap-[2px]"
        role="img"
        aria-label={partes.map((p) => `${p.rotulo}: ${p.valor} ${unidade}`).join('; ')}
      >
        {visiveis.map((parte) => {
          const percentual = (parte.valor / total) * 100
          return (
            <div
              key={parte.chave}
              tabIndex={0}
              onMouseEnter={() => setAtiva(parte.chave)}
              onMouseLeave={() => setAtiva(null)}
              onFocus={() => setAtiva(parte.chave)}
              onBlur={() => setAtiva(null)}
              aria-label={`${parte.rotulo}: ${parte.valor} ${unidade} (${Math.round(percentual)}%)`}
              className={`flex min-w-0 items-center rounded px-2 text-xs font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                ativa && ativa !== parte.chave ? 'opacity-50' : ''
              }`}
              style={{ width: `${percentual}%`, background: parte.cor, color: parte.corTexto }}
            >
              {/* o número só aparece se o bloco tiver largura para ele (senão fica no tooltip/tabela) */}
              {percentual >= 9 && <span className="truncate">{parte.valor}</span>}
            </div>
          )
        })}
      </div>

      <p className="h-4 text-xs text-slate-600 dark:text-slate-300" aria-live="polite">
        {destaque
          ? `${destaque.rotulo}: ${destaque.valor} ${unidade} (${Math.round((destaque.valor / total) * 100)}%)`
          : `Total: ${total} ${unidade}`}
      </p>

      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
        {partes.map((parte) => (
          <li key={parte.chave} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: parte.cor }} aria-hidden />
            {parte.rotulo}
          </li>
        ))}
      </ul>
    </div>
  )
}
