import type { PaletaGrafico } from '../../utils/coresGraficos'

interface ItemTooltip {
  name?: string | number
  value?: string | number | (string | number)[]
  color?: string
  stroke?: string
  fill?: string
  dataKey?: string | number | ((obj: unknown) => unknown)
  payload?: Record<string, unknown>
}

/**
 * Conteúdo do tooltip dos gráficos Recharts: o VALOR vem em destaque e o nome da
 * série fica secundário; a série é identificada por um traço da sua cor (não uma caixa).
 */
export function TooltipGrafico({
  active,
  payload,
  label,
  paleta,
  formatarValor = (v) => String(v),
  rotuloSerie,
  detalhe,
}: {
  active?: boolean
  payload?: ItemTooltip[]
  label?: string | number
  paleta: PaletaGrafico
  formatarValor?: (valor: number) => string
  rotuloSerie?: (item: ItemTooltip) => string
  detalhe?: (dados: Record<string, unknown>) => string | null
}) {
  if (!active || !payload?.length) return null
  const extra = detalhe && payload[0].payload ? detalhe(payload[0].payload) : null

  return (
    <div
      className="min-w-40 rounded-lg border px-3 py-2 text-xs shadow-lg"
      style={{ background: paleta.superficie, borderColor: paleta.eixo, color: paleta.textoPrimario }}
    >
      {label !== undefined && <p className="mb-1.5" style={{ color: paleta.textoSecundario }}>{label}</p>}
      <ul className="space-y-1">
        {payload.map((item) => (
          <li key={String(item.dataKey ?? item.name)} className="flex items-center gap-2">
            <span className="h-0.5 w-3 rounded-full" style={{ background: item.stroke ?? item.color ?? item.fill }} aria-hidden />
            <span className="text-sm font-semibold tabular-nums">{formatarValor(Number(item.value))}</span>
            <span style={{ color: paleta.textoSecundario }}>{rotuloSerie ? rotuloSerie(item) : item.name}</span>
          </li>
        ))}
      </ul>
      {extra && <p className="mt-1.5" style={{ color: paleta.textoSecundario }}>{extra}</p>}
    </div>
  )
}
