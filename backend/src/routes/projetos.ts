import { Router } from 'express'
import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { verificaToken } from '../middlewares/verificaToken.js'
import { verificaPerfil } from '../middlewares/verificaPerfil.js'
import { erroValidacao, filtroProjetosSchema, idNumerico, projetoSchema } from '../schemas/validacoes.js'
import { analisarRiscoProjeto, sugerirTarefas, type DadosProjetoIA } from '../services/iaService.js'
import { calcularMetricasProjeto } from '../utils/metricas.js'
import { hojeBrasil } from '../utils/datas.js'

const router = Router()
router.use(verificaToken)

const ehGestor = (perfil?: string) => perfil === 'ADMIN' || perfil === 'GERENTE'

// Campos das tarefas necessários para calcular progresso, custo e atrasos
const tarefasParaMetrica = {
  select: {
    titulo: true,
    status: true,
    horasEstimadas: true,
    horasTrabalhadas: true,
    dataLimite: true,
    responsavel: { select: { valorHora: true } },
  },
} as const

// GET /projetos?status=&prioridade=&clienteId=&busca=
router.get('/', async (req, res) => {
  const filtro = filtroProjetosSchema.safeParse(req.query)
  if (!filtro.success) {
    res.status(400).json(erroValidacao(filtro.error))
    return
  }
  const { status, prioridade, clienteId, busca } = filtro.data

  const where: Prisma.ProjetoWhereInput = {
    status,
    prioridade,
    clienteId,
    ...(busca && {
      OR: [
        { nome: { contains: busca, mode: 'insensitive' } },
        { tecnologias: { contains: busca, mode: 'insensitive' } },
        { cliente: { nome: { contains: busca, mode: 'insensitive' } } },
      ],
    }),
    // Colaboradores só enxergam os projetos em que têm tarefas
    ...(!ehGestor(req.userLogadoPerfil) && { tarefas: { some: { responsavelId: req.userLogadoId } } }),
  }

  const projetos = await prisma.projeto.findMany({
    where,
    orderBy: [{ dataPrevistaFim: 'asc' }],
    include: {
      cliente: { select: { id: true, nome: true, segmento: true } },
      gerente: { select: { id: true, nome: true, foto: true } },
      tarefas: tarefasParaMetrica,
    },
  })

  // Ordem de exibição: projetos ativos primeiro; dentro de cada status, o prazo mais próximo
  const ORDEM_STATUS = { EM_ANDAMENTO: 0, PLANEJAMENTO: 1, PAUSADO: 2, CONCLUIDO: 3, CANCELADO: 4 } as const
  projetos.sort((a, b) => ORDEM_STATUS[a.status] - ORDEM_STATUS[b.status])

  const hoje = hojeBrasil()
  res.json(projetos.map(({ tarefas, ...projeto }) => ({ ...projeto, metricas: calcularMetricasProjeto({ ...projeto, tarefas }, hoje) })))
})

// GET /projetos/:id -> detalhes, tarefas e indicadores
router.get('/:id', async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }

  const projeto = await prisma.projeto.findUnique({
    where: { id },
    include: {
      cliente: true,
      gerente: { select: { id: true, nome: true, email: true, foto: true, cargo: true } },
      tarefas: {
        orderBy: [{ status: 'asc' }, { dataLimite: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
        include: { responsavel: { select: { id: true, nome: true, foto: true, valorHora: true } } },
      },
    },
  })

  if (!projeto) {
    res.status(404).json({ erro: 'Projeto não encontrado' })
    return
  }

  const gestor = ehGestor(req.userLogadoPerfil)
  if (!gestor && !projeto.tarefas.some((t) => t.responsavelId === req.userLogadoId)) {
    res.status(403).json({ erro: 'Você não participa deste projeto' })
    return
  }

  const metricas = calcularMetricasProjeto(projeto)
  // valor/hora da equipe é informação gerencial: não vai para colaboradores
  const tarefas = projeto.tarefas.map(({ responsavel, ...t }) => ({
    ...t,
    responsavel: responsavel && {
      id: responsavel.id,
      nome: responsavel.nome,
      foto: responsavel.foto,
      ...(gestor && { valorHora: responsavel.valorHora }),
    },
  }))

  res.json({ ...projeto, tarefas, metricas })
})

async function validarReferencias(clienteId: number, gerenteId: string): Promise<string | null> {
  const [cliente, gerente] = await Promise.all([
    prisma.cliente.findUnique({ where: { id: clienteId }, select: { id: true } }),
    prisma.usuario.findUnique({ where: { id: gerenteId }, select: { perfil: true, ativo: true } }),
  ])
  if (!cliente) return 'Cliente não encontrado'
  if (!gerente || !gerente.ativo) return 'Gerente não encontrado ou desativado'
  if (gerente.perfil === 'COLABORADOR') return 'O gerente do projeto deve ter perfil GERENTE ou ADMIN'
  return null
}

router.post('/', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const valida = projetoSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }
  const dados = valida.data

  const erroReferencia = await validarReferencias(dados.clienteId, dados.gerenteId)
  if (erroReferencia) {
    res.status(400).json({ erro: erroReferencia })
    return
  }

  const projeto = await prisma.projeto.create({
    data: { ...dados, dataConclusao: dados.status === 'CONCLUIDO' ? hojeBrasil() : null },
  })
  res.status(201).json(projeto)
})

router.put('/:id', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }
  const valida = projetoSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }
  const dados = valida.data

  const atual = await prisma.projeto.findUnique({ where: { id }, select: { dataConclusao: true } })
  if (!atual) {
    res.status(404).json({ erro: 'Projeto não encontrado' })
    return
  }

  const erroReferencia = await validarReferencias(dados.clienteId, dados.gerenteId)
  if (erroReferencia) {
    res.status(400).json({ erro: erroReferencia })
    return
  }

  // Ao concluir, registra a data de conclusão; ao reabrir, limpa a data
  const dataConclusao = dados.status === 'CONCLUIDO' ? (atual.dataConclusao ?? hojeBrasil()) : null

  const projeto = await prisma.projeto.update({ where: { id }, data: { ...dados, dataConclusao } })
  res.json(projeto)
})

router.delete('/:id', verificaPerfil('ADMIN'), async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }
  // As tarefas são excluídas junto (onDelete: Cascade no schema)
  const projeto = await prisma.projeto.delete({ where: { id } })
  res.json(projeto)
})

// ------------------------------------------------------------------ IA

async function carregarProjetoParaIA(id: number) {
  return prisma.projeto.findUnique({
    where: { id },
    include: { cliente: { select: { nome: true, segmento: true } }, tarefas: tarefasParaMetrica },
  })
}

function montarDadosIA(projeto: NonNullable<Awaited<ReturnType<typeof carregarProjetoParaIA>>>): DadosProjetoIA {
  return {
    nome: projeto.nome,
    descricao: projeto.descricao,
    tecnologias: projeto.tecnologias,
    metodologia: projeto.metodologia,
    status: projeto.status,
    prioridade: projeto.prioridade,
    cliente: projeto.cliente.nome,
    segmento: projeto.cliente.segmento,
    dataInicio: projeto.dataInicio,
    dataPrevistaFim: projeto.dataPrevistaFim,
    metricas: calcularMetricasProjeto(projeto),
    tarefasExistentes: projeto.tarefas.map((t) => t.titulo),
  }
}

// POST /projetos/:id/analise-risco -> consulta a IA e SALVA o resultado no banco
// (assim a análise não é refeita a cada exibição da tela; o usuário pode reanalisar).
router.post('/:id/analise-risco', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }
  const projeto = await carregarProjetoParaIA(id)
  if (!projeto) {
    res.status(404).json({ erro: 'Projeto não encontrado' })
    return
  }

  const analise = await analisarRiscoProjeto(montarDadosIA(projeto))

  const atualizado = await prisma.projeto.update({
    where: { id },
    data: {
      riscoNivel: analise.nivel,
      riscoPontuacao: analise.pontuacao,
      riscoResumo: analise.resumo,
      riscoFatores: analise.fatores,
      riscoRecomendacoes: analise.recomendacoes,
      riscoOrigem: analise.origem,
      riscoAnalisadoEm: new Date(),
    },
    select: {
      id: true,
      riscoNivel: true,
      riscoPontuacao: true,
      riscoResumo: true,
      riscoFatores: true,
      riscoRecomendacoes: true,
      riscoOrigem: true,
      riscoAnalisadoEm: true,
    },
  })

  res.json({ ...atualizado, modelo: analise.modelo, aviso: analise.aviso })
})

// POST /projetos/:id/sugestoes-tarefas -> a IA sugere tarefas (NÃO salva: o gerente escolhe quais aceitar)
router.post('/:id/sugestoes-tarefas', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }
  const projeto = await carregarProjetoParaIA(id)
  if (!projeto) {
    res.status(404).json({ erro: 'Projeto não encontrado' })
    return
  }

  const sugestao = await sugerirTarefas(montarDadosIA(projeto))
  res.json(sugestao)
})

export default router
