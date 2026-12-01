import { ApiError, GoogleGenAI, Type, type Schema } from '@google/genai'
import type { NivelRisco, Prioridade } from '@prisma/client'
import {
  promptAnaliseRisco,
  promptRelatorioExecutivo,
  promptSugestaoTarefas,
  type DadosProjetoIA,
  type ResumoPortfolio,
} from './prompts.js'

export type { DadosProjetoIA, ResumoPortfolio } from './prompts.js'

/** De onde veio a resposta: do Gemini ou das regras locais (quando a IA não está disponível). */
export type OrigemIA = 'gemini' | 'heuristica'

interface MetaIA {
  origem: OrigemIA
  modelo?: string
  aviso?: string
}

export interface AnaliseRisco extends MetaIA {
  nivel: NivelRisco
  pontuacao: number
  resumo: string
  fatores: string[]
  recomendacoes: string[]
}

export interface TarefaSugerida {
  titulo: string
  descricao: string
  horasEstimadas: number
  prioridade: Prioridade
}

export interface SugestaoTarefas extends MetaIA {
  tarefas: TarefaSugerida[]
}

export interface RelatorioExecutivo extends MetaIA {
  resumo: string
  destaques: string[]
  alertas: string[]
  proximosPassos: string[]
}

// ============================================================ cliente Gemini

// Os nomes dos modelos mudam com frequência (o gemini-3.6-flash usado em aula, por
// exemplo, já tem data de aposentadoria). Por isso o modelo é configurável e há
// uma lista de alternativas: se um modelo não existir (HTTP 404), tenta o próximo.
const MODELOS_PADRAO = ['gemini-flash-latest', 'gemini-3.7-flash', 'gemini-3.6-flash']

let clienteGemini: GoogleGenAI | null = null
let chaveEmUso = ''
let modeloEmUso: string | null = null

export function geminiConfigurado(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim())
}

function obterClienteGemini(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) return null
  if (!clienteGemini || chaveEmUso !== apiKey) {
    clienteGemini = new GoogleGenAI({ apiKey, httpOptions: { timeout: 30_000 } })
    chaveEmUso = apiKey
    modeloEmUso = null
  }
  return clienteGemini
}

function modelosCandidatos(): string[] {
  if (modeloEmUso) return [modeloEmUso]
  const configurado = process.env.GEMINI_MODEL?.trim()
  const lista = configurado ? [configurado, ...MODELOS_PADRAO] : MODELOS_PADRAO
  return [...new Set(lista)]
}

/**
 * Envia o prompt ao Gemini pedindo a resposta em JSON no formato do schema
 * (mesmo recurso usado em aula: responseMimeType + responseSchema).
 * Obs.: não enviamos temperature/top_p/top_k porque os modelos Gemini mais
 * novos recusam esses parâmetros de amostragem.
 */
async function consultarGeminiJSON<T>(prompt: string, schema: Schema): Promise<{ dados: T; modelo: string }> {
  const ai = obterClienteGemini()
  if (!ai) throw new Error('GEMINI_API_KEY não configurada')

  let ultimoErro: unknown = new Error('Nenhum modelo Gemini disponível')
  for (const modelo of modelosCandidatos()) {
    try {
      const resposta = await ai.models.generateContent({
        model: modelo,
        contents: prompt,
        config: { responseMimeType: 'application/json', responseSchema: schema },
      })
      const texto = resposta.text
      if (!texto) throw new Error('O Gemini retornou uma resposta vazia')
      modeloEmUso = modelo
      return { dados: JSON.parse(texto) as T, modelo }
    } catch (erro) {
      ultimoErro = erro
      if (erro instanceof ApiError && erro.status === 404) continue // modelo inexistente
      throw erro
    }
  }
  throw ultimoErro
}

function motivoFalha(erro: unknown): string {
  if (!geminiConfigurado()) return 'GEMINI_API_KEY não configurada no servidor'
  if (erro instanceof ApiError) {
    if (erro.status === 429) return 'limite de uso do Gemini atingido (HTTP 429)'
    // Atenção: chave inválida volta como HTTP 400 (API_KEY_INVALID), não 401
    if (erro.status === 401 || erro.status === 403 || /API_KEY_INVALID|API key not valid/i.test(erro.message)) {
      return 'chave do Gemini inválida ou sem permissão'
    }
    return `o Gemini respondeu com erro HTTP ${erro.status}`
  }
  if (erro instanceof SyntaxError) return 'o Gemini retornou um JSON inválido'
  return erro instanceof Error ? erro.message : 'falha desconhecida ao consultar o Gemini'
}

// ============================================================ normalização
// A resposta da IA pode vir incompleta ou fora do padrão: nunca confiamos nela "às cegas".

const limitar = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)

function listaDeTextos(valor: unknown, maxItens = 6): string[] {
  if (!Array.isArray(valor)) return []
  return valor
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().slice(0, 400))
    .slice(0, maxItens)
}

function nivelPorPontuacao(pontuacao: number): NivelRisco {
  if (pontuacao >= 60) return 'ALTO'
  if (pontuacao >= 30) return 'MEDIO'
  return 'BAIXO'
}

const PRIORIDADES: Prioridade[] = ['BAIXA', 'MEDIA', 'ALTA', 'CRITICA']

export function normalizarAnaliseRisco(bruto: Record<string, unknown>): Omit<AnaliseRisco, keyof MetaIA> {
  const pontuacao = Math.round(limitar(Number(bruto.pontuacao) || 0, 0, 100))
  const nivelInformado = String(bruto.nivel ?? '').toUpperCase().replace('MÉDIO', 'MEDIO')
  const nivel = (['BAIXO', 'MEDIO', 'ALTO'] as const).includes(nivelInformado as NivelRisco)
    ? (nivelInformado as NivelRisco)
    : nivelPorPontuacao(pontuacao)

  return {
    nivel,
    pontuacao,
    resumo: String(bruto.resumo ?? '').trim().slice(0, 1500) || 'Análise sem resumo.',
    fatores: listaDeTextos(bruto.fatores),
    recomendacoes: listaDeTextos(bruto.recomendacoes),
  }
}

export function normalizarTarefas(bruto: Record<string, unknown>, existentes: string[]): TarefaSugerida[] {
  const jaExistem = new Set(existentes.map((t) => t.trim().toLowerCase()))
  const lista = Array.isArray(bruto.tarefas) ? bruto.tarefas : []

  return lista
    .filter((t): t is Record<string, unknown> => typeof t === 'object' && t !== null)
    .map((t) => {
      const prioridade = String(t.prioridade ?? '').toUpperCase().replace('MÉDIA', 'MEDIA') as Prioridade
      return {
        titulo: String(t.titulo ?? '').trim().slice(0, 120),
        descricao: String(t.descricao ?? '').trim().slice(0, 2000),
        horasEstimadas: Math.round(limitar(Number(t.horasEstimadas) || 8, 1, 200)),
        prioridade: PRIORIDADES.includes(prioridade) ? prioridade : 'MEDIA',
      }
    })
    .filter((t) => t.titulo.length >= 3 && !jaExistem.has(t.titulo.toLowerCase()))
    .slice(0, 12)
}

// ============================================================ schemas de resposta

const schemaRisco: Schema = {
  type: Type.OBJECT,
  properties: {
    nivel: { type: Type.STRING, enum: ['BAIXO', 'MEDIO', 'ALTO'], description: 'Nível geral de risco' },
    pontuacao: { type: Type.INTEGER, description: 'Pontuação de risco de 0 a 100' },
    resumo: { type: Type.STRING, description: 'Resumo executivo da situação em até 3 frases' },
    fatores: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Principais fatores de risco (3 a 5)' },
    recomendacoes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Ações recomendadas ao gerente do projeto (3 a 5)',
    },
  },
  required: ['nivel', 'pontuacao', 'resumo', 'fatores', 'recomendacoes'],
}

const schemaTarefas: Schema = {
  type: Type.OBJECT,
  properties: {
    tarefas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          titulo: { type: Type.STRING, description: 'Título curto da tarefa' },
          descricao: { type: Type.STRING, description: 'O que deve ser feito, em 1 a 2 frases' },
          horasEstimadas: { type: Type.NUMBER, description: 'Estimativa de esforço em horas' },
          prioridade: { type: Type.STRING, enum: ['BAIXA', 'MEDIA', 'ALTA', 'CRITICA'] },
        },
        required: ['titulo', 'descricao', 'horasEstimadas', 'prioridade'],
      },
    },
  },
  required: ['tarefas'],
}

const schemaRelatorio: Schema = {
  type: Type.OBJECT,
  properties: {
    resumo: { type: Type.STRING },
    destaques: { type: Type.ARRAY, items: { type: Type.STRING } },
    alertas: { type: Type.ARRAY, items: { type: Type.STRING } },
    proximosPassos: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['resumo', 'destaques', 'alertas', 'proximosPassos'],
}

// ============================================================ funções públicas

export async function analisarRiscoProjeto(dados: DadosProjetoIA): Promise<AnaliseRisco> {
  try {
    const { dados: bruto, modelo } = await consultarGeminiJSON<Record<string, unknown>>(
      promptAnaliseRisco(dados),
      schemaRisco,
    )
    return { ...normalizarAnaliseRisco(bruto), origem: 'gemini', modelo }
  } catch (erro) {
    if (geminiConfigurado()) console.log('Falha ao consultar o Gemini:', motivoFalha(erro))
    return { ...analiseRiscoHeuristica(dados), origem: 'heuristica', aviso: `Análise feita por regras locais: ${motivoFalha(erro)}.` }
  }
}

export async function sugerirTarefas(dados: DadosProjetoIA): Promise<SugestaoTarefas> {
  try {
    const { dados: bruto, modelo } = await consultarGeminiJSON<Record<string, unknown>>(
      promptSugestaoTarefas(dados),
      schemaTarefas,
    )
    const tarefas = normalizarTarefas(bruto, dados.tarefasExistentes)
    if (tarefas.length === 0) throw new Error('o Gemini não retornou tarefas válidas')
    return { tarefas, origem: 'gemini', modelo }
  } catch (erro) {
    if (geminiConfigurado()) console.log('Falha ao consultar o Gemini:', motivoFalha(erro))
    return {
      tarefas: tarefasModeloPadrao(dados),
      origem: 'heuristica',
      aviso: `Sugestões geradas a partir de um modelo padrão: ${motivoFalha(erro)}.`,
    }
  }
}

export async function gerarRelatorioExecutivo(resumo: ResumoPortfolio): Promise<RelatorioExecutivo> {
  try {
    const { dados: bruto, modelo } = await consultarGeminiJSON<Record<string, unknown>>(
      promptRelatorioExecutivo(resumo),
      schemaRelatorio,
    )
    return {
      resumo: String(bruto.resumo ?? '').trim(),
      destaques: listaDeTextos(bruto.destaques),
      alertas: listaDeTextos(bruto.alertas),
      proximosPassos: listaDeTextos(bruto.proximosPassos),
      origem: 'gemini',
      modelo,
    }
  } catch (erro) {
    if (geminiConfigurado()) console.log('Falha ao consultar o Gemini:', motivoFalha(erro))
    return {
      ...relatorioHeuristico(resumo),
      origem: 'heuristica',
      aviso: `Relatório montado por regras locais: ${motivoFalha(erro)}.`,
    }
  }
}

// ============================================================ alternativas sem IA (fallback)

export function analiseRiscoHeuristica(dados: DadosProjetoIA): Omit<AnaliseRisco, keyof MetaIA> {
  const m = dados.metricas
  let pontos = 0
  const fatores: string[] = []
  const recomendacoes: string[] = []

  if (m.atrasado) {
    pontos += 35
    fatores.push(`Prazo final vencido há ${Math.abs(m.diasRestantes)} dia(s) e o projeto ainda não foi concluído.`)
    recomendacoes.push('Renegociar o cronograma com o cliente e priorizar as entregas essenciais.')
  } else if (m.percentualPrazo - m.progresso > 25) {
    pontos += 25
    fatores.push(`Andamento (${m.progresso}%) bem abaixo do prazo já decorrido (${m.percentualPrazo}%).`)
    recomendacoes.push('Revisar o escopo das próximas entregas e reforçar a equipe nas tarefas críticas.')
  }

  if (m.percentualOrcamento > 100) {
    pontos += 30
    fatores.push(`Custo realizado já ultrapassou o orçamento (${m.percentualOrcamento}% consumido).`)
    recomendacoes.push('Levantar as causas do estouro e negociar um aditivo contratual ou corte de escopo.')
  } else if (m.percentualOrcamento - m.progresso > 20) {
    pontos += 15
    fatores.push(`Consumo do orçamento (${m.percentualOrcamento}%) maior que o progresso (${m.progresso}%).`)
    recomendacoes.push('Acompanhar semanalmente o custo por entrega e revisar as estimativas de horas.')
  }

  if (m.tarefasAtrasadas > 0) {
    pontos += Math.min(20, m.tarefasAtrasadas * 5)
    fatores.push(`${m.tarefasAtrasadas} tarefa(s) com data limite vencida.`)
    recomendacoes.push('Redistribuir as tarefas atrasadas e remover impedimentos na reunião diária.')
  }

  if (m.totalTarefas === 0) {
    pontos += 15
    fatores.push('Projeto sem tarefas planejadas: escopo ainda não detalhado.')
    recomendacoes.push('Detalhar o escopo em tarefas (use a sugestão de tarefas com IA).')
  }

  if (dados.status === 'PAUSADO') {
    pontos += 10
    fatores.push('Projeto pausado: risco de perda de contexto e de desmobilização da equipe.')
  }

  if (dados.prioridade === 'CRITICA') pontos += 10
  else if (dados.prioridade === 'ALTA') pontos += 5

  const qtdTecnologias = (dados.tecnologias ?? '').split(',').filter((t) => t.trim()).length
  if (qtdTecnologias >= 5) {
    pontos += 5
    fatores.push(`Stack com ${qtdTecnologias} tecnologias aumenta a complexidade de integração.`)
  }

  if (fatores.length === 0) {
    fatores.push('Nenhum fator crítico identificado: prazo, custo e andamento estão equilibrados.')
  }
  if (recomendacoes.length === 0) {
    recomendacoes.push('Manter o acompanhamento semanal dos indicadores e o alinhamento com o cliente.')
  }

  const pontuacao = limitar(pontos, 5, 100)
  const nivel = nivelPorPontuacao(pontuacao)

  return {
    nivel,
    pontuacao,
    resumo: `Risco ${nivel.toLowerCase()} (${pontuacao}/100): progresso de ${m.progresso}% com ${m.percentualPrazo}% do prazo decorrido e ${m.percentualOrcamento}% do orçamento consumido.`,
    fatores,
    recomendacoes,
  }
}

export function tarefasModeloPadrao(dados: DadosProjetoIA): TarefaSugerida[] {
  const prazoDias = Math.max(
    Math.round((dados.dataPrevistaFim.getTime() - dados.dataInicio.getTime()) / 86_400_000),
    1,
  )
  const fator = limitar(prazoDias / 90, 0.5, 2) // projetos mais longos => tarefas maiores

  // Modelo genérico: diferente da IA, ele não "entende" o projeto (não sabe, por exemplo,
  // quais tecnologias são de back-end ou de front-end), por isso os títulos são neutros.
  const modelo: [string, string, number, Prioridade][] = [
    ['Levantamento e refinamento de requisitos', 'Reuniões com o cliente para detalhar requisitos, regras de negócio e critérios de aceite.', 16, 'ALTA'],
    ['Modelagem do banco de dados e arquitetura', 'Definir o modelo de dados, a arquitetura da solução e os padrões do projeto.', 16, 'ALTA'],
    ['Configuração do ambiente e pipeline de CI/CD', 'Criar repositório, ambientes de desenvolvimento/homologação e o deploy automatizado.', 8, 'MEDIA'],
    ['Desenvolvimento do back-end/API', 'Implementar as regras de negócio, rotas da API, autenticação e integrações.', 40, 'ALTA'],
    ['Desenvolvimento das telas (front-end)', 'Construir as telas, formulários e integração com a API, seguindo o protótipo.', 40, 'ALTA'],
    ['Testes automatizados e de integração', 'Escrever testes das funcionalidades principais e corrigir os defeitos encontrados.', 24, 'MEDIA'],
    ['Homologação com o cliente', 'Apresentar a solução ao cliente, registrar ajustes e obter o aceite formal.', 16, 'MEDIA'],
    ['Implantação em produção e treinamento', 'Publicar a versão final, documentar e treinar os usuários-chave.', 12, 'MEDIA'],
  ]

  const jaExistem = new Set(dados.tarefasExistentes.map((t) => t.trim().toLowerCase()))
  return modelo
    .map(([titulo, descricao, horas, prioridade]) => ({
      titulo,
      descricao,
      horasEstimadas: Math.round(horas * fator),
      prioridade,
    }))
    .filter((t) => !jaExistem.has(t.titulo.toLowerCase()))
}

export function relatorioHeuristico(r: ResumoPortfolio): Omit<RelatorioExecutivo, keyof MetaIA> {
  const atrasados = r.projetos.filter((p) => p.atrasado)
  const estourados = r.projetos.filter((p) => p.percentualOrcamento > 100)
  const altoRisco = r.projetos.filter((p) => p.risco === 'ALTO')
  const adiantados = r.projetos.filter(
    (p) => p.status === 'EM_ANDAMENTO' && p.progresso >= p.percentualPrazo,
  )
  const percentualCusto = r.orcamentoTotal > 0 ? Math.round((r.custoTotal / r.orcamentoTotal) * 100) : 0

  const destaques = [
    `${r.concluidos} projeto(s) concluído(s) e ${r.emAndamento} em andamento.`,
    ...(adiantados.length
      ? [`Em dia ou adiantados: ${adiantados.map((p) => p.nome).slice(0, 4).join(', ')}.`]
      : []),
    `Custo realizado equivale a ${percentualCusto}% do orçamento total da carteira.`,
  ]

  const alertas = [
    ...(atrasados.length ? [`Projetos com prazo vencido: ${atrasados.map((p) => p.nome).join(', ')}.`] : []),
    ...(estourados.length ? [`Orçamento estourado: ${estourados.map((p) => p.nome).join(', ')}.`] : []),
    ...(altoRisco.length ? [`Risco alto (análise de IA): ${altoRisco.map((p) => p.nome).join(', ')}.`] : []),
    ...(r.tarefasAtrasadas ? [`${r.tarefasAtrasadas} tarefa(s) com data limite vencida.`] : []),
  ]
  if (alertas.length === 0) alertas.push('Nenhum alerta crítico na carteira neste momento.')

  return {
    resumo: `A carteira tem ${r.totalProjetos} projetos, sendo ${r.emAndamento} em andamento e ${r.atrasados} com prazo vencido. Há ${r.tarefasAbertas} tarefas abertas e o custo realizado está em ${percentualCusto}% do orçamento total.`,
    destaques,
    alertas,
    proximosPassos: [
      'Revisar com os gerentes os projetos atrasados e definir planos de recuperação.',
      'Atualizar as horas trabalhadas das tarefas para manter os custos confiáveis.',
      'Executar a análise de risco com IA nos projetos ainda não analisados.',
    ],
  }
}
