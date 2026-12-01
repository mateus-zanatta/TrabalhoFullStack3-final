export type Perfil = 'ADMIN' | 'GERENTE' | 'COLABORADOR'
export type StatusProjeto = 'PLANEJAMENTO' | 'EM_ANDAMENTO' | 'PAUSADO' | 'CONCLUIDO' | 'CANCELADO'
export type StatusTarefa = 'A_FAZER' | 'EM_ANDAMENTO' | 'EM_REVISAO' | 'CONCLUIDA'
export type Prioridade = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA'
export type Metodologia = 'SCRUM' | 'KANBAN' | 'CASCATA' | 'HIBRIDA'
export type NivelRisco = 'BAIXO' | 'MEDIO' | 'ALTO'

export interface UsuarioLogado {
  id: string
  nome: string
  email: string
  perfil: Perfil
  cargo: string | null
  foto: string | null
  token: string
}

export interface Usuario {
  id: string
  nome: string
  email: string
  cargo: string | null
  perfil: Perfil
  foto: string | null
  ativo: boolean
  valorHora?: string // Decimal do Prisma chega como texto
  createdAt: string
  _count?: { tarefas: number; projetosGerenciados: number }
}

export interface Cliente {
  id: number
  nome: string
  cnpj: string | null
  email: string | null
  telefone: string | null
  segmento: string | null
  cidade: string | null
  valorContratado?: number
  _count?: { projetos: number }
}

export interface Metricas {
  totalTarefas: number
  tarefasConcluidas: number
  tarefasAtrasadas: number
  horasEstimadas: number
  horasTrabalhadas: number
  custoRealizado: number
  orcamento: number
  percentualOrcamento: number
  progresso: number
  percentualPrazo: number
  diasRestantes: number
  atrasado: boolean
}

export interface PessoaResumo {
  id: string
  nome: string
  foto: string | null
  email?: string
  cargo?: string | null
  valorHora?: string
}

export interface Tarefa {
  id: number
  titulo: string
  descricao: string | null
  status: StatusTarefa
  prioridade: Prioridade
  horasEstimadas: number
  horasTrabalhadas: number
  dataLimite: string | null
  concluidaEm: string | null
  geradaPorIA: boolean
  projetoId: number
  responsavelId: string | null
  responsavel: PessoaResumo | null
  projeto?: { id: number; nome: string; status: StatusProjeto }
}

export interface AnaliseRiscoSalva {
  riscoNivel: NivelRisco | null
  riscoPontuacao: number | null
  riscoResumo: string | null
  riscoFatores: string[]
  riscoRecomendacoes: string[]
  riscoOrigem: string | null
  riscoAnalisadoEm: string | null
}

export interface Projeto extends AnaliseRiscoSalva {
  id: number
  nome: string
  descricao: string
  tecnologias: string | null
  metodologia: Metodologia
  status: StatusProjeto
  prioridade: Prioridade
  orcamento: string
  dataInicio: string
  dataPrevistaFim: string
  dataConclusao: string | null
  clienteId: number
  gerenteId: string
  cliente: { id: number; nome: string; segmento?: string | null }
  gerente: PessoaResumo
  metricas: Metricas
  tarefas?: Tarefa[]
}

export interface RespostaIA {
  origem: 'gemini' | 'heuristica'
  modelo?: string
  aviso?: string
}

export type ResultadoAnaliseRisco = AnaliseRiscoSalva & RespostaIA & { id: number }

export interface TarefaSugerida {
  titulo: string
  descricao: string
  horasEstimadas: number
  prioridade: Prioridade
}

export interface SugestaoTarefas extends RespostaIA {
  tarefas: TarefaSugerida[]
}

export interface RelatorioExecutivo extends RespostaIA {
  resumo: string
  destaques: string[]
  alertas: string[]
  proximosPassos: string[]
  geradoEm: string
}

export interface DadosDashboard {
  kpis: {
    totalProjetos: number
    emAndamento: number
    concluidos: number
    atrasados: number
    orcamentoTotal: number
    custoTotal: number
    horasEstimadas: number
    horasTrabalhadas: number
    tarefasAbertas: number
    tarefasConcluidas: number
    tarefasAtrasadas: number
    totalClientes: number
    progressoMedio: number
  }
  projetosPorStatus: { status: StatusProjeto; total: number }[]
  projetosPorPrioridade: { prioridade: Prioridade; total: number }[]
  tarefasPorStatus: { status: StatusTarefa; total: number }[]
  orcamentoVsCusto: { id: number; projeto: string; orcamento: number; custo: number }[]
  cargaPorColaborador: { id: string; nome: string; abertas: number; horasRestantes: number }[]
  concluidasPorMes: { mes: string; total: number }[]
  riscoPorNivel: { nivel: NivelRisco | 'NAO_ANALISADO'; total: number }[]
  valorPorCliente: { cliente: string; valor: number }[]
  projetosAtencao: {
    id: number
    nome: string
    cliente: string
    status: StatusProjeto
    riscoNivel: NivelRisco | null
    progresso: number
    percentualPrazo: number
    percentualOrcamento: number
    diasRestantes: number
    tarefasAtrasadas: number
    atrasado: boolean
  }[]
}
