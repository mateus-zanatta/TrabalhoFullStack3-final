import { z } from 'zod'
import { Metodologia, Perfil, Prioridade, StatusProjeto, StatusTarefa } from '@prisma/client'

/** Converte "" (campo de formulário vazio) em null antes de validar. */
const vazioParaNull = (valor: unknown) =>
  typeof valor === 'string' && valor.trim() === '' ? null : valor

const textoOpcional = (max: number) =>
  z.preprocess(vazioParaNull, z.string().trim().max(max).nullable().optional())

const dataOpcional = z.preprocess(vazioParaNull, z.coerce.date().nullable().optional())

// ----------------------------------------------------------------- usuários
export const senhaForte = z
  .string()
  .min(8, 'A senha deve ter no mínimo 8 caracteres')
  .max(60, 'A senha deve ter no máximo 60 caracteres')
  .regex(/[a-z]/, 'A senha deve conter letra minúscula')
  .regex(/[A-Z]/, 'A senha deve conter letra maiúscula')
  .regex(/[0-9]/, 'A senha deve conter número')
  .regex(/[^A-Za-z0-9]/, 'A senha deve conter símbolo (ex.: @ # !)')

export const cadastroUsuarioSchema = z.object({
  nome: z.string().trim().min(3, 'Nome deve ter no mínimo 3 caracteres').max(60),
  email: z.email('E-mail inválido').max(80).transform((e) => e.toLowerCase()),
  senha: senhaForte,
  cargo: textoOpcional(50),
})

export const atualizacaoUsuarioSchema = z.object({
  nome: z.string().trim().min(3).max(60).optional(),
  cargo: textoOpcional(50),
  perfil: z.enum(Perfil).optional(),
  valorHora: z.coerce.number().min(0, 'Valor/hora não pode ser negativo').max(10000).optional(),
  ativo: z.boolean().optional(),
})

// ----------------------------------------------------------------- clientes
export const clienteSchema = z.object({
  nome: z.string().trim().min(2, 'Nome do cliente deve ter no mínimo 2 caracteres').max(80),
  cnpj: z.preprocess(
    vazioParaNull,
    z
      .string()
      .regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, 'CNPJ deve estar no formato 00.000.000/0000-00')
      .nullable()
      .optional(),
  ),
  email: z.preprocess(vazioParaNull, z.email('E-mail inválido').max(80).nullable().optional()),
  telefone: textoOpcional(20),
  segmento: textoOpcional(40),
  cidade: textoOpcional(40),
})

// ----------------------------------------------------------------- projetos
export const projetoSchema = z
  .object({
    nome: z.string().trim().min(3, 'Nome do projeto deve ter no mínimo 3 caracteres').max(100),
    descricao: z.string().trim().min(10, 'Descreva o projeto com pelo menos 10 caracteres').max(5000),
    tecnologias: textoOpcional(200),
    metodologia: z.enum(Metodologia).default('SCRUM'),
    status: z.enum(StatusProjeto).default('PLANEJAMENTO'),
    prioridade: z.enum(Prioridade).default('MEDIA'),
    orcamento: z.coerce.number().positive('Orçamento deve ser maior que zero').max(1e10),
    dataInicio: z.coerce.date({ error: 'Data de início inválida' }),
    dataPrevistaFim: z.coerce.date({ error: 'Data prevista de término inválida' }),
    clienteId: z.coerce.number().int().positive('Selecione o cliente'),
    gerenteId: z.uuid('Selecione o gerente do projeto'),
  })
  .refine((p) => p.dataPrevistaFim >= p.dataInicio, {
    message: 'A data prevista de término deve ser igual ou posterior à data de início',
    path: ['dataPrevistaFim'],
  })

export const filtroProjetosSchema = z.object({
  status: z.enum(StatusProjeto).optional(),
  prioridade: z.enum(Prioridade).optional(),
  clienteId: z.coerce.number().int().positive().optional(),
  busca: z.string().trim().max(100).optional(),
})

// ----------------------------------------------------------------- tarefas
export const tarefaSchema = z.object({
  titulo: z.string().trim().min(3, 'Título deve ter no mínimo 3 caracteres').max(120),
  descricao: textoOpcional(2000),
  status: z.enum(StatusTarefa).default('A_FAZER'),
  prioridade: z.enum(Prioridade).default('MEDIA'),
  horasEstimadas: z.coerce.number().min(0).max(2000).default(0),
  horasTrabalhadas: z.coerce.number().min(0).max(5000).default(0),
  dataLimite: dataOpcional,
  projetoId: z.coerce.number().int().positive('Informe o projeto'),
  responsavelId: z.preprocess(vazioParaNull, z.uuid().nullable().optional()),
})

export const loteTarefasSchema = z.object({
  projetoId: z.coerce.number().int().positive(),
  tarefas: z
    .array(
      z.object({
        titulo: z.string().trim().min(3).max(120),
        descricao: textoOpcional(2000),
        prioridade: z.enum(Prioridade).default('MEDIA'),
        horasEstimadas: z.coerce.number().min(0).max(2000).default(0),
        responsavelId: z.preprocess(vazioParaNull, z.uuid().nullable().optional()),
      }),
    )
    .min(1, 'Selecione ao menos uma tarefa')
    .max(20, 'Envie no máximo 20 tarefas por vez'),
})

export const andamentoTarefaSchema = z
  .object({
    status: z.enum(StatusTarefa).optional(),
    horasTrabalhadas: z.coerce.number().min(0).max(5000).optional(),
  })
  .refine((d) => d.status !== undefined || d.horasTrabalhadas !== undefined, {
    message: 'Informe o novo status e/ou as horas trabalhadas',
  })

export const filtroTarefasSchema = z.object({
  projetoId: z.coerce.number().int().positive().optional(),
  responsavelId: z.uuid().optional(),
  status: z.enum(StatusTarefa).optional(),
  minhas: z.enum(['true', 'false']).optional(),
})

/** Resposta padrão para erros de validação do Zod. */
export function erroValidacao(erro: z.ZodError) {
  const detalhes = erro.issues.map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message))
  return { erro: erro.issues[0]?.message ?? 'Dados inválidos', detalhes }
}

/**
 * Converte o parâmetro :id da rota em número inteiro (ou null se inválido).
 * Obs.: nos tipos do Express 5, req.params pode ser string | string[]
 * (por causa das rotas com curinga), por isso o parâmetro aceita os dois.
 */
export function idNumerico(valor: string | string[] | undefined): number | null {
  const id = Number(Array.isArray(valor) ? valor[0] : valor)
  return Number.isInteger(id) && id > 0 ? id : null
}

/** Lê um parâmetro de rota como texto simples. */
export function textoParam(valor: string | string[] | undefined): string {
  return String(Array.isArray(valor) ? valor[0] : (valor ?? ''))
}
