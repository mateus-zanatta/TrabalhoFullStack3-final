import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@google/genai'

// Simula o SDK do Gemini: nenhum teste chama a API real do Google
const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }))

vi.mock('@google/genai', async (importOriginal) => {
  const original = await importOriginal<typeof import('@google/genai')>()
  class GoogleGenAIFalso {
    models = { generateContent }
  }
  return { ...original, GoogleGenAI: GoogleGenAIFalso }
})

import {
  analisarRiscoProjeto,
  normalizarTarefas,
  sugerirTarefas,
  type DadosProjetoIA,
} from '../src/services/iaService.js'

const dados: DadosProjetoIA = {
  nome: 'App de Agendamento',
  descricao: 'Aplicativo para agendar consultas',
  tecnologias: 'React Native, Node.js',
  metodologia: 'SCRUM',
  status: 'EM_ANDAMENTO',
  prioridade: 'ALTA',
  cliente: 'Clínica Teste',
  segmento: 'Saúde',
  dataInicio: new Date('2026-06-01T00:00:00Z'),
  dataPrevistaFim: new Date('2026-12-01T00:00:00Z'),
  metricas: {
    totalTarefas: 4,
    tarefasConcluidas: 1,
    tarefasAtrasadas: 2,
    horasEstimadas: 100,
    horasTrabalhadas: 70,
    custoRealizado: 7000,
    orcamento: 10000,
    percentualOrcamento: 70,
    progresso: 20,
    percentualPrazo: 80,
    diasRestantes: 20,
    atrasado: false,
  },
  tarefasExistentes: ['Levantamento de requisitos'],
}

let contador = 0
// Cada teste usa uma "chave" diferente para começar sem modelo em cache
const novaChave = () => {
  process.env.GEMINI_API_KEY = `chave-falsa-${++contador}`
}

beforeEach(() => {
  generateContent.mockReset()
  process.env.GEMINI_MODEL = ''
})

describe('Integração com o Gemini (SDK simulado)', () => {
  it('pede JSON com schema, sem temperature, e normaliza a resposta', async () => {
    novaChave()
    generateContent.mockResolvedValue({
      text: JSON.stringify({
        nivel: 'alto',
        pontuacao: 150,
        resumo: '  Projeto em situação crítica.  ',
        fatores: ['Prazo apertado', '', 42, 'Equipe reduzida'],
        recomendacoes: ['Repriorizar o backlog'],
      }),
    })

    const r = await analisarRiscoProjeto(dados)

    expect(r).toMatchObject({
      origem: 'gemini',
      modelo: 'gemini-flash-latest',
      nivel: 'ALTO',
      pontuacao: 100, // limitado a 0..100
      resumo: 'Projeto em situação crítica.',
      fatores: ['Prazo apertado', 'Equipe reduzida'], // itens vazios/inválidos descartados
    })
    const chamada = generateContent.mock.calls[0][0]
    expect(chamada.config.responseMimeType).toBe('application/json')
    expect(chamada.config.responseSchema).toBeDefined()
    expect(chamada.config).not.toHaveProperty('temperature')
    expect(chamada.contents).toContain('App de Agendamento')
  })

  it('tenta o próximo modelo quando o modelo não existe (HTTP 404)', async () => {
    novaChave()
    generateContent
      .mockRejectedValueOnce(new ApiError({ message: 'model not found', status: 404 }))
      .mockResolvedValueOnce({
        text: JSON.stringify({
          tarefas: [{ titulo: 'Telas de agendamento', descricao: 'Criar telas', horasEstimadas: 40, prioridade: 'ALTA' }],
        }),
      })

    const r = await sugerirTarefas(dados)

    expect(r.origem).toBe('gemini')
    expect(r.modelo).toBe('gemini-3.7-flash')
    expect(generateContent.mock.calls.map((c) => c[0].model)).toEqual(['gemini-flash-latest', 'gemini-3.7-flash'])
  })

  it('usa primeiro o modelo configurado em GEMINI_MODEL', async () => {
    novaChave()
    process.env.GEMINI_MODEL = 'gemini-modelo-escolhido'
    generateContent.mockResolvedValue({ text: JSON.stringify({ tarefas: [{ titulo: 'Tarefa X', horasEstimadas: 5 }] }) })
    const r = await sugerirTarefas(dados)
    expect(r.modelo).toBe('gemini-modelo-escolhido')
  })

  it('usa as regras locais quando o limite de uso é atingido (HTTP 429)', async () => {
    novaChave()
    generateContent.mockRejectedValue(new ApiError({ message: 'quota', status: 429 }))
    const r = await analisarRiscoProjeto(dados)
    expect(r.origem).toBe('heuristica')
    expect(r.aviso).toMatch(/429/)
    expect(r.fatores.length).toBeGreaterThan(0)
  })

  it('explica que a chave é inválida (o Google responde HTTP 400, não 401)', async () => {
    novaChave()
    generateContent.mockRejectedValue(
      new ApiError({
        message: '{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT"}}',
        status: 400,
      }),
    )
    const r = await analisarRiscoProjeto(dados)
    expect(r.origem).toBe('heuristica')
    expect(r.aviso).toMatch(/chave do Gemini inválida/)
  })

  it('usa as regras locais quando o Gemini devolve JSON inválido', async () => {
    novaChave()
    generateContent.mockResolvedValue({ text: 'isto não é JSON' })
    const r = await analisarRiscoProjeto(dados)
    expect(r.origem).toBe('heuristica')
    expect(r.aviso).toMatch(/JSON inválido/)
  })

  it('não chama o Gemini quando não há chave configurada', async () => {
    process.env.GEMINI_API_KEY = ''
    const r = await sugerirTarefas(dados)
    expect(generateContent).not.toHaveBeenCalled()
    expect(r.origem).toBe('heuristica')
    expect(r.tarefas.map((t) => t.titulo)).not.toContain('Levantamento de requisitos')
  })
})

describe('Normalização das tarefas sugeridas', () => {
  it('remove duplicadas e corrige prioridade e horas inválidas', () => {
    const tarefas = normalizarTarefas(
      {
        tarefas: [
          { titulo: 'Levantamento de requisitos', horasEstimadas: 10, prioridade: 'ALTA' },
          { titulo: 'Deploy', horasEstimadas: -5, prioridade: 'urgentíssima' },
          { titulo: 'x' },
        ],
      },
      ['levantamento de requisitos'],
    )
    expect(tarefas).toEqual([{ titulo: 'Deploy', descricao: '', horasEstimadas: 1, prioridade: 'MEDIA' }])
  })
})
