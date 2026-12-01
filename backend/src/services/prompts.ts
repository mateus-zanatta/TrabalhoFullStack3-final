// Prompts enviados ao Google Gemini pela aplicação.
// Ficam separados do código de integração para facilitar a leitura e ajustes.

import { formatarData } from '../utils/datas.js'
import type { MetricasProjeto } from '../utils/metricas.js'

const moeda = (valor: number) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export interface DadosProjetoIA {
  nome: string
  descricao: string
  tecnologias: string | null
  metodologia: string
  status: string
  prioridade: string
  cliente: string
  segmento: string | null
  dataInicio: Date
  dataPrevistaFim: Date
  metricas: MetricasProjeto
  tarefasExistentes: string[]
}

export function promptAnaliseRisco(p: DadosProjetoIA): string {
  const m = p.metricas
  return `Você é um gerente de projetos de TI sênior, com experiência em PMBOK e métodos ágeis.
Avalie o RISCO do projeto abaixo considerando prazo, orçamento, andamento das tarefas,
complexidade técnica e prioridade para o cliente.

PROJETO: ${p.nome}
DESCRIÇÃO: ${p.descricao}
TECNOLOGIAS: ${p.tecnologias ?? 'não informadas'}
METODOLOGIA: ${p.metodologia}
STATUS ATUAL: ${p.status} | PRIORIDADE: ${p.prioridade}
CLIENTE: ${p.cliente}${p.segmento ? ` (segmento: ${p.segmento})` : ''}
PERÍODO: ${formatarData(p.dataInicio)} a ${formatarData(p.dataPrevistaFim)} | prazo decorrido: ${m.percentualPrazo}% | dias restantes: ${m.diasRestantes}${m.atrasado ? ' (PRAZO VENCIDO)' : ''}
ORÇAMENTO: ${moeda(m.orcamento)} | custo realizado: ${moeda(m.custoRealizado)} (${m.percentualOrcamento}% consumido)
TAREFAS: ${m.totalTarefas} no total, ${m.tarefasConcluidas} concluídas, ${m.tarefasAtrasadas} com data limite vencida
PROGRESSO (por horas concluídas): ${m.progresso}% | horas estimadas: ${m.horasEstimadas} h | horas trabalhadas: ${m.horasTrabalhadas} h

Regras:
- "pontuacao" vai de 0 (sem risco) a 100 (risco máximo) e deve ser coerente com o "nivel".
- Liste de 3 a 5 fatores de risco concretos, citando os números acima quando fizer sentido.
- Liste de 3 a 5 recomendações práticas para o gerente do projeto.
- Responda em português do Brasil, de forma objetiva.`
}

export function promptSugestaoTarefas(p: DadosProjetoIA): string {
  const prazoDias = Math.max(
    Math.round((p.dataPrevistaFim.getTime() - p.dataInicio.getTime()) / 86_400_000),
    1,
  )
  const existentes = p.tarefasExistentes.length
    ? p.tarefasExistentes.map((t) => `- ${t}`).join('\n')
    : '- (nenhuma tarefa cadastrada ainda)'

  return `Você é um gerente de projetos de TI experiente. Faça a quebra do projeto abaixo
em tarefas (Estrutura Analítica do Projeto) para a equipe de desenvolvimento.

PROJETO: ${p.nome}
DESCRIÇÃO: ${p.descricao}
TECNOLOGIAS: ${p.tecnologias ?? 'a definir'}
METODOLOGIA: ${p.metodologia}
PRAZO TOTAL: ${prazoDias} dias

TAREFAS JÁ CADASTRADAS (não repita):
${existentes}

Regras:
- Gere entre 6 e 10 tarefas novas, na ordem lógica de execução.
- Título curto e objetivo (até 80 caracteres) e descrição de 1 a 2 frases.
- "horasEstimadas" realista para uma pessoa, entre 2 e 80 horas.
- "prioridade" deve ser BAIXA, MEDIA, ALTA ou CRITICA.
- Responda em português do Brasil.`
}

export interface ResumoPortfolio {
  totalProjetos: number
  emAndamento: number
  atrasados: number
  concluidos: number
  orcamentoTotal: number
  custoTotal: number
  tarefasAbertas: number
  tarefasAtrasadas: number
  projetos: {
    nome: string
    cliente: string
    status: string
    progresso: number
    percentualPrazo: number
    percentualOrcamento: number
    atrasado: boolean
    risco: string | null
  }[]
}

export function promptRelatorioExecutivo(r: ResumoPortfolio): string {
  const linhas = r.projetos
    .map(
      (p) =>
        `- ${p.nome} (${p.cliente}) | ${p.status} | progresso ${p.progresso}% | prazo decorrido ${p.percentualPrazo}% | orçamento consumido ${p.percentualOrcamento}%${p.atrasado ? ' | ATRASADO' : ''}${p.risco ? ` | risco ${p.risco}` : ''}`,
    )
    .join('\n')

  return `Você é o diretor de operações (PMO) de uma empresa de desenvolvimento de software.
Escreva um relatório executivo curto sobre a carteira de projetos abaixo, para a diretoria.

INDICADORES GERAIS:
- Projetos: ${r.totalProjetos} (${r.emAndamento} em andamento, ${r.concluidos} concluídos, ${r.atrasados} atrasados)
- Orçamento total: ${moeda(r.orcamentoTotal)} | custo realizado: ${moeda(r.custoTotal)}
- Tarefas abertas: ${r.tarefasAbertas} (${r.tarefasAtrasadas} com data limite vencida)

PROJETOS:
${linhas}

Regras:
- "resumo": parágrafo de 3 a 4 frases sobre a saúde geral da carteira.
- "destaques": 2 a 4 pontos positivos.
- "alertas": 2 a 4 riscos ou problemas que exigem atenção (cite os projetos).
- "proximosPassos": 3 a 4 ações recomendadas para a próxima semana.
- Responda em português do Brasil.`
}
