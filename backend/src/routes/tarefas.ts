import { Router } from 'express'
import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { verificaToken } from '../middlewares/verificaToken.js'
import { verificaPerfil } from '../middlewares/verificaPerfil.js'
import {
  andamentoTarefaSchema,
  erroValidacao,
  filtroTarefasSchema,
  idNumerico,
  loteTarefasSchema,
  tarefaSchema,
} from '../schemas/validacoes.js'

const router = Router()
router.use(verificaToken)

const ehGestor = (perfil?: string) => perfil === 'ADMIN' || perfil === 'GERENTE'

const incluirRelacoes = {
  projeto: { select: { id: true, nome: true, status: true } },
  responsavel: { select: { id: true, nome: true, foto: true } },
} as const

// GET /tarefas?projetoId=&responsavelId=&status=&minhas=true
// Colaboradores sempre recebem apenas as próprias tarefas.
router.get('/', async (req, res) => {
  const filtro = filtroTarefasSchema.safeParse(req.query)
  if (!filtro.success) {
    res.status(400).json(erroValidacao(filtro.error))
    return
  }
  const { projetoId, responsavelId, status, minhas } = filtro.data
  const somenteMinhas = minhas === 'true' || !ehGestor(req.userLogadoPerfil)

  const tarefas = await prisma.tarefa.findMany({
    where: { projetoId, status, responsavelId: somenteMinhas ? req.userLogadoId : responsavelId },
    include: incluirRelacoes,
    orderBy: [{ status: 'asc' }, { dataLimite: { sort: 'asc', nulls: 'last' } }, { prioridade: 'desc' }],
  })
  res.json(tarefas)
})

router.post('/', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const valida = tarefaSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }
  const dados = valida.data
  const tarefa = await prisma.tarefa.create({
    data: { ...dados, concluidaEm: dados.status === 'CONCLUIDA' ? new Date() : null },
    include: incluirRelacoes,
  })
  res.status(201).json(tarefa)
})

// POST /tarefas/lote -> grava as tarefas sugeridas pela IA que o gerente aprovou
router.post('/lote', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const valida = loteTarefasSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }
  const { projetoId, tarefas } = valida.data

  const projeto = await prisma.projeto.findUnique({ where: { id: projetoId }, select: { id: true } })
  if (!projeto) {
    res.status(404).json({ erro: 'Projeto não encontrado' })
    return
  }

  const criadas = await prisma.tarefa.createManyAndReturn({
    data: tarefas.map((t) => ({ ...t, projetoId, geradaPorIA: true })),
  })
  res.status(201).json({ quantidade: criadas.length, tarefas: criadas })
})

router.put('/:id', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }
  const valida = tarefaSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }

  const atual = await prisma.tarefa.findUnique({ where: { id }, select: { concluidaEm: true } })
  if (!atual) {
    res.status(404).json({ erro: 'Tarefa não encontrada' })
    return
  }

  const dados = valida.data
  const concluidaEm = dados.status === 'CONCLUIDA' ? (atual.concluidaEm ?? new Date()) : null
  const tarefa = await prisma.tarefa.update({
    where: { id },
    data: { ...dados, concluidaEm },
    include: incluirRelacoes,
  })
  res.json(tarefa)
})

// PATCH /tarefas/:id/andamento -> muda status e/ou horas trabalhadas.
// Permitido ao gestor ou ao próprio responsável pela tarefa.
router.patch('/:id/andamento', async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }
  const valida = andamentoTarefaSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }

  const tarefa = await prisma.tarefa.findUnique({
    where: { id },
    select: { responsavelId: true, concluidaEm: true },
  })
  if (!tarefa) {
    res.status(404).json({ erro: 'Tarefa não encontrada' })
    return
  }
  if (!ehGestor(req.userLogadoPerfil) && tarefa.responsavelId !== req.userLogadoId) {
    res.status(403).json({ erro: 'Você só pode atualizar as suas próprias tarefas' })
    return
  }

  const { status, horasTrabalhadas } = valida.data
  const data: Prisma.TarefaUpdateInput = {}
  if (horasTrabalhadas !== undefined) data.horasTrabalhadas = horasTrabalhadas
  if (status) {
    data.status = status
    data.concluidaEm = status === 'CONCLUIDA' ? (tarefa.concluidaEm ?? new Date()) : null
  }

  const atualizada = await prisma.tarefa.update({ where: { id }, data, include: incluirRelacoes })
  res.json(atualizada)
})

router.delete('/:id', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }
  const tarefa = await prisma.tarefa.delete({ where: { id } })
  res.json(tarefa)
})

export default router
