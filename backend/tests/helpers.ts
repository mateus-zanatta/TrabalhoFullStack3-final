import request from 'supertest'
import bcrypt from 'bcrypt'
import type { Perfil } from '@prisma/client'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'

export async function limparBanco() {
  await prisma.tarefa.deleteMany()
  await prisma.projeto.deleteMany()
  await prisma.cliente.deleteMany()
  await prisma.usuario.deleteMany()
}

export async function criarUsuario(dados: {
  nome: string
  email: string
  senha: string
  perfil?: Perfil
  valorHora?: number
}) {
  return prisma.usuario.create({
    data: {
      nome: dados.nome,
      email: dados.email,
      senha: await bcrypt.hash(dados.senha, 4), // custo baixo só para os testes ficarem rápidos
      perfil: dados.perfil ?? 'COLABORADOR',
      valorHora: dados.valorHora ?? 0,
    },
  })
}

export async function login(email: string, senha: string): Promise<string> {
  const resposta = await request(app).post('/login').send({ email, senha })
  if (resposta.status !== 200) throw new Error(`Login falhou para ${email}: ${resposta.status}`)
  return resposta.body.token as string
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` })
