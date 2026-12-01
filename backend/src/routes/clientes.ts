import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { verificaToken } from '../middlewares/verificaToken.js'
import { verificaPerfil } from '../middlewares/verificaPerfil.js'
import { clienteSchema, erroValidacao, idNumerico } from '../schemas/validacoes.js'

const router = Router()

router.use(verificaToken)

// GET /clientes -> lista com quantidade de projetos e valor total contratado
router.get('/', async (_req, res) => {
  const [clientes, valores] = await Promise.all([
    prisma.cliente.findMany({
      orderBy: { nome: 'asc' },
      include: { _count: { select: { projetos: true } } },
    }),
    prisma.projeto.groupBy({ by: ['clienteId'], _sum: { orcamento: true } }),
  ])

  const valorPorCliente = new Map(valores.map((v) => [v.clienteId, Number(v._sum.orcamento ?? 0)]))
  res.json(clientes.map((c) => ({ ...c, valorContratado: valorPorCliente.get(c.id) ?? 0 })))
})

router.get('/:id', async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }

  const cliente = await prisma.cliente.findUnique({
    where: { id },
    include: {
      projetos: {
        orderBy: { dataInicio: 'desc' },
        select: { id: true, nome: true, status: true, orcamento: true, dataInicio: true, dataPrevistaFim: true },
      },
    },
  })
  if (!cliente) {
    res.status(404).json({ erro: 'Cliente não encontrado' })
    return
  }
  res.json(cliente)
})

router.post('/', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const valida = clienteSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }
  const cliente = await prisma.cliente.create({ data: valida.data })
  res.status(201).json(cliente)
})

router.put('/:id', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const id = idNumerico(req.params.id)
  const valida = clienteSchema.safeParse(req.body)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }
  const cliente = await prisma.cliente.update({ where: { id }, data: valida.data })
  res.json(cliente)
})

router.delete('/:id', verificaPerfil('ADMIN', 'GERENTE'), async (req, res) => {
  const id = idNumerico(req.params.id)
  if (!id) {
    res.status(400).json({ erro: 'Id inválido' })
    return
  }

  const qtdProjetos = await prisma.projeto.count({ where: { clienteId: id } })
  if (qtdProjetos > 0) {
    res.status(409).json({ erro: `Cliente possui ${qtdProjetos} projeto(s) vinculado(s) e não pode ser excluído` })
    return
  }

  const cliente = await prisma.cliente.delete({ where: { id } })
  res.json(cliente)
})

export default router
