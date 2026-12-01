import { describe, expect, it } from 'vitest'
import { chaveMes, formatarData, hojeBrasil } from '../src/utils/datas.js'
import { calcularMetricasProjeto } from '../src/utils/metricas.js'

describe('Datas e fuso horário', () => {
  it('"hoje" segue o fuso de Brasília (22h30 do dia 26 = 01h30 UTC do dia 27)', () => {
    expect(hojeBrasil(new Date('2026-11-27T01:30:00Z')).toISOString()).toBe('2026-11-26T00:00:00.000Z')
  })

  it('formata datas @db.Date sem "voltar" um dia', () => {
    expect(formatarData(new Date('2026-12-01T00:00:00Z'))).toBe('01/12/2026')
  })

  it('agrupa por mês no fuso de Brasília', () => {
    expect(chaveMes(new Date('2026-12-01T02:00:00Z'))).toBe('2026-11')
  })
})

describe('Indicadores do projeto', () => {
  const base = {
    status: 'EM_ANDAMENTO' as const,
    prioridade: 'MEDIA' as const,
    orcamento: '10000',
    dataInicio: new Date('2026-01-01T00:00:00Z'),
    dataPrevistaFim: new Date('2026-01-31T00:00:00Z'),
  }
  const hoje = new Date('2026-01-16T00:00:00Z')

  it('calcula progresso por horas, custo, prazo e atrasos', () => {
    const m = calcularMetricasProjeto(
      {
        ...base,
        tarefas: [
          { status: 'CONCLUIDA', horasEstimadas: 20, horasTrabalhadas: 25, dataLimite: null, responsavel: { valorHora: '100' } },
          { status: 'A_FAZER', horasEstimadas: 60, horasTrabalhadas: 0, dataLimite: new Date('2026-01-10T00:00:00Z'), responsavel: null },
        ],
      },
      hoje,
    )
    expect(m).toMatchObject({
      progresso: 25,
      custoRealizado: 2500,
      percentualOrcamento: 25,
      percentualPrazo: 50,
      diasRestantes: 15,
      tarefasAtrasadas: 1,
      atrasado: false,
    })
  })

  it('marca como atrasado quando passou o prazo e não foi concluído', () => {
    const m = calcularMetricasProjeto({ ...base, tarefas: [] }, new Date('2026-02-05T00:00:00Z'))
    expect(m.atrasado).toBe(true)
    expect(m.diasRestantes).toBe(-5)
  })

  it('projeto concluído tem 100% de progresso e não fica atrasado', () => {
    const m = calcularMetricasProjeto({ ...base, status: 'CONCLUIDO', tarefas: [] }, new Date('2026-03-01T00:00:00Z'))
    expect(m.progresso).toBe(100)
    expect(m.atrasado).toBe(false)
  })
})
