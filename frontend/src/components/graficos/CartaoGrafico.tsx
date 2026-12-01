import { useState, type ReactNode } from 'react'
import { ChartColumn, Table2 } from 'lucide-react'
import { classeCartao } from '../ui'

export interface TabelaGrafico {
  colunas: string[]
  linhas: (string | number)[][]
}

/**
 * Moldura padrão dos gráficos: título, subtítulo e o botão "Ver tabela".
 * Todo gráfico tem uma tabela equivalente (acessibilidade: o valor nunca depende só da cor
 * ou do tooltip).
 */
export function CartaoGrafico({
  titulo,
  subtitulo,
  tabela,
  children,
  className = '',
}: {
  titulo: string
  subtitulo?: string
  tabela?: TabelaGrafico
  children: ReactNode
  className?: string
}) {
  const [verTabela, setVerTabela] = useState(false)

  return (
    <figure className={`${classeCartao} flex min-w-0 flex-col gap-4 ${className}`}>
      <figcaption className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{titulo}</h2>
          {subtitulo && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitulo}</p>}
        </div>
        {tabela && (
          <button
            type="button"
            onClick={() => setVerTabela((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-pressed={verTabela}
          >
            {verTabela ? <ChartColumn className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
            {verTabela ? 'Ver gráfico' : 'Ver tabela'}
          </button>
        )}
      </figcaption>

      {verTabela && tabela ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <tr>
                {tabela.colunas.map((coluna, i) => (
                  <th key={coluna} className={`py-2 font-semibold ${i > 0 ? 'text-right' : ''}`}>{coluna}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {tabela.linhas.map((linha) => (
                <tr key={String(linha[0])}>
                  {linha.map((celula, i) => (
                    <td key={i} className={`py-1.5 ${i > 0 ? 'text-right tabular-nums' : ''}`}>{celula}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </figure>
  )
}
