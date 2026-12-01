import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowRight,
  CircleCheck,
  CircleHelp,
  FileText,
  LoaderCircle,
  OctagonAlert,
  TriangleAlert,
  X,
} from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import { useApi } from '../hooks/useApi'
import { usePrefereMenosMovimento } from '../hooks/usePrefereMenosMovimento'
import { CartaoGrafico } from '../components/graficos/CartaoGrafico'
import { TooltipGrafico } from '../components/graficos/TooltipGrafico'
import { BarraSegmentada } from '../components/graficos/BarraSegmentada'
import {
  Badge,
  Carregando,
  MensagemErro,
  SeloOrigemIA,
  TituloPagina,
  classeBotaoIA,
  classeCartao,
} from '../components/ui'
import { usePaleta, type PaletaGrafico } from '../utils/coresGraficos'
import type { DadosDashboard, RelatorioExecutivo } from '../types'
import {
  COR_RISCO,
  ROTULO_RISCO,
  ROTULO_STATUS_PROJETO,
  ROTULO_STATUS_TAREFA,
  dataHora,
  moeda,
  moedaCompacta,
  numero,
} from '../utils/formatadores'

const nomeCurto = (nome: string) => {
  const partes = nome.split(' ')
  return partes.length > 2 ? `${partes[0]} ${partes[partes.length - 1]}` : nome
}
const encurtar = (texto: string, max = 22) => (texto.length > max ? `${texto.slice(0, max - 1)}…` : texto)

// ------------------------------------------------------------------ KPIs (stat tiles)

function TileKpi({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: ReactNode }) {
  return (
    <div className={`${classeCartao} flex flex-col gap-1`}>
      <p className="text-sm text-slate-500 dark:text-slate-400">{rotulo}</p>
      <p className="text-3xl font-semibold tracking-tight">{valor}</p>
      {detalhe && <div className="text-xs text-slate-500 dark:text-slate-400">{detalhe}</div>}
    </div>
  )
}

/** Indicador de status: cor + ícone + texto (a cor nunca carrega o significado sozinha). */
function Sinal({ tipo, children }: { tipo: 'bom' | 'alerta' | 'critico'; children: ReactNode }) {
  const p = usePaleta()
  const Icone = tipo === 'bom' ? CircleCheck : tipo === 'alerta' ? TriangleAlert : OctagonAlert
  return (
    <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
      <Icone className="h-3.5 w-3.5" style={{ color: p.status[tipo] }} aria-hidden />
      {children}
    </span>
  )
}

// ------------------------------------------------------------------ Relatório executivo (IA)

function PainelRelatorio({ relatorio, aoFechar }: { relatorio: RelatorioExecutivo; aoFechar: () => void }) {
  const colunas = [
    { titulo: 'Destaques', itens: relatorio.destaques, icone: <CircleCheck className="h-4 w-4 text-emerald-600" aria-hidden /> },
    { titulo: 'Alertas', itens: relatorio.alertas, icone: <TriangleAlert className="h-4 w-4 text-amber-500" aria-hidden /> },
    { titulo: 'Próximos passos', itens: relatorio.proximosPassos, icone: <ArrowRight className="h-4 w-4 text-indigo-600" aria-hidden /> },
  ]
  return (
    <section className={`${classeCartao} mb-6 space-y-4 border-violet-200 dark:border-violet-500/30`} aria-labelledby="titulo-relatorio">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="titulo-relatorio" className="flex items-center gap-2 font-semibold">
            <FileText className="h-4 w-4 text-violet-600" aria-hidden /> Relatório executivo da carteira
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <SeloOrigemIA origem={relatorio.origem} modelo={relatorio.modelo} />
            <span>Gerado em {dataHora(relatorio.geradoEm)}</span>
          </div>
        </div>
        <button type="button" onClick={aoFechar} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" aria-label="Fechar relatório">
          <X className="h-5 w-5" />
        </button>
      </div>
      {relatorio.aviso && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">{relatorio.aviso}</p>}
      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{relatorio.resumo}</p>
      <div className="grid gap-4 md:grid-cols-3">
        {colunas.map((coluna) => (
          <div key={coluna.titulo}>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">{coluna.icone} {coluna.titulo}</h3>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              {coluna.itens.map((item) => (
                <li key={item} className="leading-snug">{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

// ------------------------------------------------------------------ Lista de medidores (orçamento)

function ListaMedidores({ itens, p }: { itens: DadosDashboard['orcamentoVsCusto']; p: PaletaGrafico }) {
  // Uma única grade para todas as linhas: assim as barras ficam alinhadas entre si
  return (
    <ul className="grid grid-cols-1 gap-x-3 gap-y-1.5 sm:grid-cols-[minmax(0,11rem)_1fr_auto] sm:items-center sm:gap-y-3.5">
      {itens.map((item) => {
        const percentual = item.orcamento > 0 ? (item.custo / item.orcamento) * 100 : 0
        const severidade = percentual > 100 ? 'critico' : percentual > 80 ? 'alerta' : null
        const cor = severidade ? p.status[severidade] : p.serie[0]
        return (
          <li key={item.id} className="contents">
            <Link to={`/projetos/${item.id}`} className="truncate text-sm font-medium hover:text-indigo-700 hover:underline dark:hover:text-indigo-300" title={item.projeto}>
              {item.projeto}
            </Link>
            <div
              className="h-2 overflow-hidden rounded-full"
              style={{ background: `${cor}33` }}
              role="meter"
              aria-valuenow={Math.round(percentual)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Orçamento consumido de ${item.projeto}`}
            >
              <div className="h-full rounded-full" style={{ width: `${Math.min(percentual, 100)}%`, background: cor }} />
            </div>
            <span className="mb-2 flex items-center gap-1.5 text-xs tabular-nums text-slate-600 sm:mb-0 sm:justify-end dark:text-slate-300">
              {severidade && <Sinal tipo={severidade}>{severidade === 'critico' ? 'Estourado' : 'Atenção'}</Sinal>}
              {moedaCompacta(item.custo)} de {moedaCompacta(item.orcamento)} · {Math.round(percentual)}%
            </span>
          </li>
        )
      })}
    </ul>
  )
}

// ------------------------------------------------------------------ Página

export default function Dashboard() {
  const p = usePaleta()
  const animar = !usePrefereMenosMovimento()
  const { dados: d, carregando, erro, recarregar } = useApi<DadosDashboard>('/dashboard')
  const [relatorio, setRelatorio] = useState<RelatorioExecutivo | null>(null)
  const [gerando, setGerando] = useState(false)

  async function gerarRelatorio() {
    setGerando(true)
    try {
      const r = await api<RelatorioExecutivo>('/dashboard/relatorio-ia', 'POST')
      setRelatorio(r)
      if (r.aviso) toast.info(r.aviso)
    } catch (e) {
      toast.error(mensagemErro(e))
    } finally {
      setGerando(false)
    }
  }

  if (carregando && !d) return <Carregando texto="Carregando indicadores..." />
  if (erro || !d) return <MensagemErro mensagem={erro ?? 'Erro ao carregar o dashboard'} aoTentarDeNovo={recarregar} />

  const k = d.kpis
  const percentualCusto = k.orcamentoTotal > 0 ? Math.round((k.custoTotal / k.orcamentoTotal) * 100) : 0
  const eixo = { tick: { fill: p.textoSecundario, fontSize: 12 }, tickLine: false } as const

  const partesProjetos = d.projetosPorStatus.map((item, i) => ({
    chave: item.status,
    rotulo: ROTULO_STATUS_PROJETO[item.status],
    valor: item.total,
    cor: p.serie[i],
    corTexto: p.textoSobreSerie[i],
  }))
  const partesTarefas = d.tarefasPorStatus.map((item, i) => ({
    chave: item.status,
    rotulo: ROTULO_STATUS_TAREFA[item.status],
    valor: item.total,
    cor: p.ordinal[i],
    corTexto: p.textoSobreOrdinal[i],
  }))
  const carga = d.cargaPorColaborador.map((c) => ({ ...c, nomeCurto: nomeCurto(c.nome) }))
  const ultimoMes = d.concluidasPorMes.length - 1

  const riscos = [
    { nivel: 'BAIXO', cor: p.status.bom, Icone: CircleCheck },
    { nivel: 'MEDIO', cor: p.status.alerta, Icone: TriangleAlert },
    { nivel: 'ALTO', cor: p.status.critico, Icone: OctagonAlert },
    { nivel: 'NAO_ANALISADO', cor: p.status.neutro, Icone: CircleHelp },
  ] as const

  return (
    <div className={carregando ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      <TituloPagina
        titulo="Dashboard gerencial"
        subtitulo="Visão consolidada da carteira de projetos de TI"
        acoes={
          <button type="button" onClick={gerarRelatorio} disabled={gerando} className={classeBotaoIA}>
            {gerando ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            {gerando ? 'Gerando relatório...' : 'Relatório executivo com IA'}
          </button>
        }
      />

      {relatorio && <PainelRelatorio relatorio={relatorio} aoFechar={() => setRelatorio(null)} />}

      {/* KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <TileKpi rotulo="Projetos em andamento" valor={numero(k.emAndamento)} detalhe={`de ${k.totalProjetos} na carteira`} />
        <TileKpi
          rotulo="Projetos atrasados"
          valor={numero(k.atrasados)}
          detalhe={k.atrasados > 0 ? <Sinal tipo="critico">prazo final vencido</Sinal> : <Sinal tipo="bom">nenhum atraso</Sinal>}
        />
        <TileKpi rotulo="Orçamento da carteira" valor={moedaCompacta(k.orcamentoTotal)} detalhe={`${k.totalClientes} clientes atendidos`} />
        <TileKpi rotulo="Custo realizado" valor={moedaCompacta(k.custoTotal)} detalhe={`${percentualCusto}% do orçamento`} />
        <TileKpi
          rotulo="Tarefas abertas"
          valor={numero(k.tarefasAbertas)}
          detalhe={k.tarefasAtrasadas > 0 ? <Sinal tipo="alerta">{k.tarefasAtrasadas} com prazo vencido</Sinal> : 'nenhuma vencida'}
        />
        <TileKpi rotulo="Progresso médio" valor={`${k.progressoMedio}%`} detalhe="dos projetos em andamento" />
      </div>

      {/* Entregas no tempo + composição da carteira */}
      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <CartaoGrafico
          className="xl:col-span-2"
          titulo="Entregas por mês"
          subtitulo="Tarefas concluídas nos últimos 6 meses"
          tabela={{ colunas: ['Mês', 'Tarefas concluídas'], linhas: d.concluidasPorMes.map((m) => [m.mes, m.total]) }}
        >
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={d.concluidasPorMes} margin={{ top: 24, right: 24, bottom: 4, left: -16 }}>
              <CartesianGrid stroke={p.grade} vertical={false} />
              <XAxis dataKey="mes" {...eixo} axisLine={{ stroke: p.eixo }} />
              <YAxis allowDecimals={false} {...eixo} axisLine={false} width={44} />
              <Tooltip
                cursor={{ stroke: p.eixo, strokeWidth: 1 }}
                content={(props) => (
                  <TooltipGrafico
                    active={props.active}
                    payload={props.payload as never}
                    label={props.label as string}
                    paleta={p}
                    rotuloSerie={() => 'tarefas concluídas'}
                  />
                )}
              />
              <Area
                type="monotone"
                dataKey="total"
                name="Tarefas concluídas"
                stroke={p.serie[0]}
                strokeWidth={2}
                fill={p.serie[0]}
                fillOpacity={0.1}
                isAnimationActive={animar}
                dot={{ r: 4, fill: p.serie[0], stroke: p.superficie, strokeWidth: 2 }}
                activeDot={{ r: 5, fill: p.serie[0], stroke: p.superficie, strokeWidth: 2 }}
              >
                {/* rótulo só no último ponto (mês atual) */}
                <LabelList
                  dataKey="total"
                  content={(props) => {
                    const { x, y, value, index } = props as { x?: number; y?: number; value?: number; index?: number }
                    if (index !== ultimoMes || x === undefined || y === undefined) return null
                    return (
                      <text x={x} y={y - 12} textAnchor="middle" fill={p.textoPrimario} fontSize={12} fontWeight={600}>
                        {value}
                      </text>
                    )
                  }}
                />
              </Area>
            </AreaChart>
          </ResponsiveContainer>
        </CartaoGrafico>

        <div className="grid gap-4">
          <CartaoGrafico
            titulo="Carteira por status"
            subtitulo="Projetos em cada situação"
            tabela={{ colunas: ['Status', 'Projetos'], linhas: partesProjetos.map((s) => [s.rotulo, s.valor]) }}
          >
            <BarraSegmentada partes={partesProjetos} unidade="projetos" />
          </CartaoGrafico>
          <CartaoGrafico
            titulo="Fluxo das tarefas"
            subtitulo="Tarefas em cada etapa do quadro"
            tabela={{ colunas: ['Etapa', 'Tarefas'], linhas: partesTarefas.map((s) => [s.rotulo, s.valor]) }}
          >
            <BarraSegmentada partes={partesTarefas} unidade="tarefas" />
          </CartaoGrafico>
        </div>
      </div>

      {/* Orçamento e carga da equipe */}
      <div className="mb-6 grid gap-4 xl:grid-cols-2">
        <CartaoGrafico
          titulo="Consumo do orçamento por projeto"
          subtitulo="Custo realizado (horas × valor/hora) sobre o orçamento · 8 maiores orçamentos"
          tabela={{
            colunas: ['Projeto', 'Orçamento', 'Custo realizado', '% consumido'],
            linhas: d.orcamentoVsCusto.map((o) => [o.projeto, moeda(o.orcamento), moeda(o.custo), `${o.orcamento ? Math.round((o.custo / o.orcamento) * 100) : 0}%`]),
          }}
        >
          <ListaMedidores itens={d.orcamentoVsCusto} p={p} />
        </CartaoGrafico>

        <CartaoGrafico
          titulo="Carga de trabalho da equipe"
          subtitulo="Horas estimadas restantes nas tarefas em aberto, por pessoa"
          tabela={{ colunas: ['Colaborador', 'Tarefas abertas', 'Horas restantes'], linhas: d.cargaPorColaborador.map((c) => [c.nome, c.abertas, c.horasRestantes]) }}
        >
          <ResponsiveContainer width="100%" height={Math.max(carga.length * 38 + 30, 120)}>
            <BarChart data={carga} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }} barCategoryGap={8}>
              <CartesianGrid stroke={p.grade} horizontal={false} />
              <XAxis type="number" {...eixo} axisLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="nomeCurto" width={120} tick={{ fill: p.textoPrimario, fontSize: 12 }} tickLine={false} axisLine={{ stroke: p.eixo }} />
              <Tooltip
                cursor={{ fill: p.grade, fillOpacity: 0.6 }}
                content={(props) => (
                  <TooltipGrafico
                    active={props.active}
                    payload={props.payload as never}
                    label={(props.payload?.[0]?.payload as { nome?: string } | undefined)?.nome}
                    paleta={p}
                    formatarValor={(v) => `${v} h`}
                    rotuloSerie={() => 'restantes'}
                    detalhe={(linha) => `${linha.abertas} tarefa(s) em aberto`}
                  />
                )}
              />
              <Bar dataKey="horasRestantes" name="Horas restantes" fill={p.serie[0]} radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={animar}>
                <LabelList dataKey="horasRestantes" position="right" fill={p.textoSecundario} fontSize={12} formatter={(v) => `${v} h`} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CartaoGrafico>
      </div>

      {/* Risco e clientes */}
      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <CartaoGrafico
          titulo="Risco dos projetos em aberto"
          subtitulo="Última análise de risco (IA) de cada projeto"
          tabela={{ colunas: ['Nível de risco', 'Projetos'], linhas: d.riscoPorNivel.map((r) => [ROTULO_RISCO[r.nivel], r.total]) }}
        >
          <div className="grid grid-cols-2 gap-3">
            {riscos.map(({ nivel, cor, Icone }) => {
              const total = d.riscoPorNivel.find((r) => r.nivel === nivel)?.total ?? 0
              return (
                <div key={nivel} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <Icone className="h-4 w-4" style={{ color: cor }} aria-hidden />
                    {nivel === 'NAO_ANALISADO' ? 'Não analisado' : `Risco ${ROTULO_RISCO[nivel].toLowerCase()}`}
                  </p>
                  <p className="mt-1 text-2xl font-semibold">{total}</p>
                </div>
              )
            })}
          </div>
        </CartaoGrafico>

        <CartaoGrafico
          className="xl:col-span-2"
          titulo="Valor contratado por cliente"
          subtitulo="Soma dos orçamentos dos projetos (exceto cancelados)"
          tabela={{ colunas: ['Cliente', 'Valor contratado'], linhas: d.valorPorCliente.map((c) => [c.cliente, moeda(c.valor)]) }}
        >
          <ResponsiveContainer width="100%" height={Math.max(d.valorPorCliente.length * 38 + 30, 120)}>
            <BarChart data={d.valorPorCliente} layout="vertical" margin={{ top: 0, right: 72, bottom: 0, left: 0 }} barCategoryGap={8}>
              <CartesianGrid stroke={p.grade} horizontal={false} />
              <XAxis type="number" {...eixo} axisLine={false} tickFormatter={(v: number) => moedaCompacta(v)} />
              <YAxis
                type="category"
                dataKey="cliente"
                width={210}
                tick={{ fill: p.textoPrimario, fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: p.eixo }}
                tickFormatter={(v: string) => encurtar(v, 30)}
              />
              <Tooltip
                cursor={{ fill: p.grade, fillOpacity: 0.6 }}
                content={(props) => (
                  <TooltipGrafico
                    active={props.active}
                    payload={props.payload as never}
                    label={props.label as string}
                    paleta={p}
                    formatarValor={moeda}
                    rotuloSerie={() => 'contratados'}
                  />
                )}
              />
              <Bar dataKey="valor" name="Valor contratado" fill={p.serie[0]} radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={animar}>
                <LabelList dataKey="valor" position="right" fill={p.textoSecundario} fontSize={12} formatter={(v) => moedaCompacta(Number(v))} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CartaoGrafico>
      </div>

      {/* Projetos que precisam de atenção */}
      <section className={classeCartao} aria-labelledby="titulo-atencao">
        <h2 id="titulo-atencao" className="font-semibold">Projetos que precisam de atenção</h2>
        <p className="mb-4 mt-0.5 text-xs text-slate-500 dark:text-slate-400">Atrasados, com risco alto, orçamento acima de 90% ou tarefas vencidas</p>
        {d.projetosAtencao.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500"><Sinal tipo="bom">Nenhum projeto em situação de alerta.</Sinal></p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 font-semibold">Projeto</th>
                  <th className="py-2 text-right font-semibold">Progresso</th>
                  <th className="py-2 text-right font-semibold">Prazo decorrido</th>
                  <th className="py-2 text-right font-semibold">Orçamento</th>
                  <th className="py-2 pl-4 font-semibold">Risco</th>
                  <th className="py-2 font-semibold">Sinais</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {d.projetosAtencao.map((projeto) => (
                  <tr key={projeto.id}>
                    <td className="py-2.5 pr-3">
                      <Link to={`/projetos/${projeto.id}`} className="font-medium hover:text-indigo-700 hover:underline dark:hover:text-indigo-300">{projeto.nome}</Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{projeto.cliente}</p>
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{projeto.progresso}%</td>
                    <td className="py-2.5 text-right tabular-nums">{projeto.percentualPrazo}%</td>
                    <td className="py-2.5 text-right tabular-nums">{Math.round(projeto.percentualOrcamento)}%</td>
                    <td className="py-2.5 pl-4">
                      {projeto.riscoNivel ? (
                        <Badge classe={COR_RISCO[projeto.riscoNivel]}>{ROTULO_RISCO[projeto.riscoNivel]}</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        {projeto.atrasado && <Sinal tipo="critico">Atrasado há {Math.abs(projeto.diasRestantes)} dia(s)</Sinal>}
                        {projeto.percentualOrcamento > 100 && <Sinal tipo="critico">Orçamento estourado</Sinal>}
                        {projeto.percentualOrcamento > 90 && projeto.percentualOrcamento <= 100 && <Sinal tipo="alerta">Orçamento acima de 90%</Sinal>}
                        {projeto.tarefasAtrasadas > 0 && <Sinal tipo="alerta">{projeto.tarefasAtrasadas} tarefa(s) vencida(s)</Sinal>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-6 text-center text-xs text-slate-400">
        Cores dos gráficos validadas para daltonismo; use "Ver tabela" para ler os valores sem depender das cores.
      </p>
    </div>
  )
}
