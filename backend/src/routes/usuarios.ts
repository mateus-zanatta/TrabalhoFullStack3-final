import { Router } from 'express'
import bcrypt from 'bcrypt'
import { prisma } from '../lib/prisma.js'
import { verificaToken } from '../middlewares/verificaToken.js'
import { verificaPerfil } from '../middlewares/verificaPerfil.js'
import { atualizacaoUsuarioSchema, cadastroUsuarioSchema, erroValidacao, textoParam } from '../schemas/validacoes.js'

const router = Router()

const camposPublicos = {
  id: true,
  nome: true,
  email: true,
  cargo: true,
  perfil: true,
  foto: true,
  ativo: true,
  createdAt: true,
} as const

// POST /usuarios -> cadastro (público). Novos usuários entram como COLABORADOR.
router.post('/', async (req, res) => {
  const valida = cadastroUsuarioSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }

  const { nome, email, senha, cargo } = valida.data

  const existe = await prisma.usuario.findUnique({ where: { email } })
  if (existe) {
    res.status(409).json({ erro: 'Este e-mail já está cadastrado' })
    return
  }

  // bcrypt com custo 12: a senha nunca é salva em texto puro
  const hash = await bcrypt.hash(senha, 12)

  const usuario = await prisma.usuario.create({
    data: { nome, email, senha: hash, cargo },
    select: camposPublicos,
  })
  res.status(201).json(usuario)
})

// GET /usuarios -> lista da equipe (valor/hora só aparece para ADMIN e GERENTE)
router.get('/', verificaToken, async (req, res) => {
  const podeVerValores = req.userLogadoPerfil === 'ADMIN' || req.userLogadoPerfil === 'GERENTE'

  const usuarios = await prisma.usuario.findMany({
    orderBy: { nome: 'asc' },
    select: {
      ...camposPublicos,
      valorHora: podeVerValores,
      _count: { select: { tarefas: true, projetosGerenciados: true } },
    },
  })
  res.json(usuarios)
})

// GET /usuarios/me -> dados do usuário logado
router.get('/me', verificaToken, async (req, res) => {
  const usuario = await prisma.usuario.findUnique({
    where: { id: req.userLogadoId },
    select: { ...camposPublicos, valorHora: true },
  })
  res.json(usuario)
})

// PUT /usuarios/:id -> ADMIN altera perfil, cargo, valor/hora e situação
router.put('/:id', verificaToken, verificaPerfil('ADMIN'), async (req, res) => {
  const valida = atualizacaoUsuarioSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json(erroValidacao(valida.error))
    return
  }

  const dados = valida.data
  const id = textoParam(req.params.id)
  const alterandoASiMesmo = id === req.userLogadoId
  if (alterandoASiMesmo && ((dados.perfil && dados.perfil !== 'ADMIN') || dados.ativo === false)) {
    res.status(400).json({ erro: 'Você não pode remover o seu próprio acesso de administrador' })
    return
  }

  const usuario = await prisma.usuario.update({
    where: { id },
    data: dados,
    select: { ...camposPublicos, valorHora: true },
  })
  res.json(usuario)
})

export default router
