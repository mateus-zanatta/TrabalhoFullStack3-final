import { Router } from 'express'
import { Prioridade, StatusProjeto, StatusTarefa } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { verificaToken } from '../middlewares/verificaToken.js'
import { verificaPerfil } from '../middlewares/verificaPerfil.js'
import { gerarRelatorioExecutivo, type ResumoPortfolio } from '../services/iaService.js'
import { calcularMetricasProjeto } from '../utils/metricas.js'
import { chaveMes, hojeBrasil } from '../utils/datas.js'

const router = Router()

// Indicadores gerenciais: apenas ADMIN e GERENTE
router.use(verificaToken, verificaPerfil('ADMIN', 'GERENTE'))

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const soma = (valores: number[]) => valores.reduce((a, b) => a + b, 0)
const arred = (valor: number) => Math.round(valor * 100) / 100

async function montarDashboard() {
  const hoje = hojeBrasil()

  const [projetos, totalClientes, tarefas] = await Promise.all([
    prisma.projeto.findMany({
      include: {
        cliente: { select: { id: true, nome: true } },
        tarefas: {
          select: {
            status: true,
            horasEstimadas: true,
            horasTrabalhadas: true,
            dataLimite: true,
            responsavel: { select: { valorHora: true } },
          },
        },
      },
    }),
    prisma.cliente.count(),
    prisma.tarefa.findMany({
      select: {
        status: true,
        horasEstimadas: true,
        horasTrabalhadas: true,
        dataLimite: true,
        concluidaEm: true,
        responsavel: { select: { id: true, nome: true } },
      },
    }),
  ])

  const comMetricas = projetos.map((p) => ({ p, m: calcularMetricasProjeto(p, hoje) }))
  const naoCancelados = comMetricas.filter(({ p }) => p.status !== 'CANCELADO')
  const emAberto = comMetricas.filter(({ p }) => p.status !== 'CONCLUIDO' && p.status !== 'CANCELADO')
  const emAndamento = comMetricas.filter(({ p }) => p.status === 'EM_ANDAMENTO')
  const tarefasAbertas = tarefas.filter((t) => t.status !== 'CONCLUIDA')

  const kpis = {
    totalProjetos: projetos.length,
    emAndamento: emAndamento.length,
    concluidos: projetos.filter((p) => p.status === 'CONCLUIDO').length,
    atrasados: comMetricas.filter(({ m }) => m.atrasado).length,
    orcamentoTotal: arred(soma(naoCancelados.map(({ m }) => m.orcamento))),
    custoTotal: arred(soma(naoCancelados.map(({ m }) => m.custoRealizado))),
    horasEstimadas: Math.round(soma(tarefas.map((t) => t.horasEstimadas))),
    horasTrabalhadas: Math.round(soma(tarefas.map((t) => t.horasTrabalhadas))),
    tarefasAbertas: tarefasAbertas.length,
    tarefasConcluidas: tarefas.length - tarefasAbertas.length,
    tarefasAtrasadas: tarefasAbertas.filter((t) => t.dataLimite && t.dataLimite < hoje).length,
    totalClientes,
    progressoMedio: emAndamento.length
      ? Math.round(soma(emAndamento.map(({ m }) => m.progresso)) / emAndamento.length)
      : 0,
  }

  const projetosPorStatus = Object.values(StatusProjeto).map((status) => ({
    status,
    total: projetos.filter((p) => p.status === status).length,
  }))

  const projetosPorPrioridade = Object.values(Prioridade).map((prioridade) => ({
    prioridade,
    total: emAberto.filter(({ p }) => p.prioridade === prioridade).length,
  }))

  const tarefasPorStatus = Object.values(StatusTarefa).map((status) => ({
    status,
    total: tarefas.filter((t) => t.status === status).length,
  }))

  const orcamentoVsCusto = [...naoCancelados]
    .sort((a, b) => b.m.orcamento - a.m.orcamento)
    .slice(0, 8)
    .map(({ p, m }) => ({ id: p.id, projeto: p.nome, orcamento: m.orcamento, custo: m.custoRealizado }))

  // Carga de trabalho: tarefas em aberto e horas restantes por colaborador
  const carga = new Map<string, { id: string; nome: string; abertas: number; horasRestantes: number }>()
  for (const t of tarefasAbertas) {
    if (!t.responsavel) continue
    const atual = carga.get(t.responsavel.id) ?? { ...t.responsavel, abertas: 0, horasRestantes: 0 }
    atual.abertas += 1
    atual.horasRestantes += Math.max(t.horasEstimadas - t.horasTrabalhadas, 0)
    carga.set(t.responsavel.id, atual)
  }
  const cargaPorColaborador = [...carga.values()]
    .map((c) => ({ ...c, horasRestantes: Math.round(c.horasRestantes) }))
    .sort((a, b) => b.horasRestantes - a.horasRestantes)
    .slice(0, 10)

  // Tarefas concluídas nos últimos 6 meses (entregas por mês)
  const concluidasPorMes: { chave: string; mes: string; total: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const data = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - i, 1))
    const chave = `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, '0')}`
    concluidasPorMes.push({
      chave,
      mes: `${MESES[data.getUTCMonth()]}/${String(data.getUTCFullYear()).slice(2)}`,
      total: 0,
    })
  }
  for (const t of tarefas) {
    if (!t.concluidaEm) continue
    const item = concluidasPorMes.find((c) => c.chave === chaveMes(t.concluidaEm!))
    if (item) item.total += 1
  }

  const riscoPorNivel = (['BAIXO', 'MEDIO', 'ALTO', 'NAO_ANALISADO'] as const).map((nivel) => ({
    nivel,
    total: emAberto.filter(({ p }) => (p.riscoNivel ?? 'NAO_ANALISADO') === nivel).length,
  }))

  const porCliente = new Map<string, number>()
  for (const { p, m } of naoCancelados) {
    porCliente.set(p.cliente.nome, (porCliente.get(p.cliente.nome) ?? 0) + m.orcamento)
  }
  const valorPorCliente = [...porCliente.entries()]
    .map(([cliente, valor]) => ({ cliente, valor: arred(valor) }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 6)

  // Projetos que precisam de atenção: atrasados, risco alto, orçamento quase no fim ou tarefas vencidas
  const gravidade = ({ p, m }: (typeof comMetricas)[number]) =>
    (m.atrasado ? 4 : 0) +
    (p.riscoNivel === 'ALTO' ? 3 : 0) +
    (m.percentualOrcamento > 100 ? 3 : m.percentualOrcamento > 90 ? 1 : 0) +
    (m.tarefasAtrasadas > 0 ? 1 : 0)

  const projetosAtencao = emAberto
    .filter((item) => gravidade(item) > 0)
    .sort((a, b) => gravidade(b) - gravidade(a))
    .slice(0, 6)
    .map(({ p, m }) => ({
      id: p.id,
      nome: p.nome,
      cliente: p.cliente.nome,
      status: p.status,
      riscoNivel: p.riscoNivel,
      progresso: m.progresso,
      percentualPrazo: m.percentualPrazo,
      percentualOrcamento: m.percentualOrcamento,
      diasRestantes: m.diasRestantes,
      tarefasAtrasadas: m.tarefasAtrasadas,
      atrasado: m.atrasado,
    }))

  const resumoPortfolio: ResumoPortfolio = {
    totalProjetos: kpis.totalProjetos,
    emAndamento: kpis.emAndamento,
    atrasados: kpis.atrasados,
    concluidos: kpis.concluidos,
    orcamentoTotal: kpis.orcamentoTotal,
    custoTotal: kpis.custoTotal,
    tarefasAbertas: kpis.tarefasAbertas,
    tarefasAtrasadas: kpis.tarefasAtrasadas,
    projetos: naoCancelados.map(({ p, m }) => ({
      nome: p.nome,
      cliente: p.cliente.nome,
      status: p.status,
      progresso: m.progresso,
      percentualPrazo: m.percentualPrazo,
      percentualOrcamento: m.percentualOrcamento,
      atrasado: m.atrasado,
      risco: p.riscoNivel,
    })),
  }

  return {
    painel: {
      kpis,
      projetosPorStatus,
      projetosPorPrioridade,
      tarefasPorStatus,
      orcamentoVsCusto,
      cargaPorColaborador,
      concluidasPorMes: concluidasPorMes.map(({ mes, total }) => ({ mes, total })),
      riscoPorNivel,
      valorPorCliente,
      projetosAtencao,
    },
    resumoPortfolio,
  }
}

// GET /dashboard -> todos os dados dos gráficos em uma única chamada
router.get('/', async (_req, res) => {
  const { painel } = await montarDashboard()
  res.json(painel)
})

// POST /dashboard/relatorio-ia -> relatório executivo da carteira gerado pela IA (sob demanda)
router.post('/relatorio-ia', async (_req, res) => {
  const { resumoPortfolio } = await montarDashboard()
  const relatorio = await gerarRelatorioExecutivo(resumoPortfolio)
  res.json({ ...relatorio, geradoEm: new Date() })
})

export default router
