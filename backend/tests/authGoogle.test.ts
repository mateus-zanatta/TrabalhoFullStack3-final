import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'

// Simula a validação do ID Token do Google (nenhuma chamada real ao Google)
const { verificarTokenGoogle } = vi.hoisted(() => ({ verificarTokenGoogle: vi.fn() }))
vi.mock('../src/services/googleAuth.js', () => ({
  verificarTokenGoogle,
  loginGoogleConfigurado: () => true,
}))

import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { auth, criarUsuario, limparBanco } from './helpers.js'

const credencial = 'x'.repeat(40)

beforeAll(async () => {
  await limparBanco()
})

beforeEach(() => {
  verificarTokenGoogle.mockReset()
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('Login Social com Google (POST /auth/google)', () => {
  it('cria o usuário no primeiro acesso, sem senha e como COLABORADOR', async () => {
    verificarTokenGoogle.mockResolvedValue({
      googleId: '109876543210',
      email: 'nova.pessoa@gmail.com',
      nome: 'Nova Pessoa',
      foto: 'https://lh3.googleusercontent.com/foto',
      emailVerificado: true,
    })

    const r = await request(app).post('/auth/google').send({ credential: credencial })
    expect(r.status).toBe(200)
    expect(r.body.perfil).toBe('COLABORADOR')
    expect(r.body.token).toBeTypeOf('string')

    const usuario = await prisma.usuario.findUnique({ where: { email: 'nova.pessoa@gmail.com' } })
    expect(usuario?.googleId).toBe('109876543210')
    expect(usuario?.senha).toBeNull()

    // o JWT da aplicação dá acesso às rotas protegidas
    const me = await request(app).get('/usuarios/me').set(auth(r.body.token))
    expect(me.status).toBe(200)
    expect(me.body.nome).toBe('Nova Pessoa')
  })

  it('no segundo acesso reconhece o mesmo usuário pelo googleId', async () => {
    verificarTokenGoogle.mockResolvedValue({
      googleId: '109876543210',
      email: 'nova.pessoa@gmail.com',
      nome: 'Nova Pessoa',
      foto: null,
      emailVerificado: true,
    })
    await request(app).post('/auth/google').send({ credential: credencial })
    expect(await prisma.usuario.count({ where: { email: 'nova.pessoa@gmail.com' } })).toBe(1)
  })

  it('vincula a conta Google a um cadastro existente com o mesmo e-mail', async () => {
    const existente = await criarUsuario({ nome: 'Gerente Antigo', email: 'gerente@empresa.com', senha: 'Senha@123', perfil: 'GERENTE' })
    verificarTokenGoogle.mockResolvedValue({
      googleId: '555',
      email: 'gerente@empresa.com',
      nome: 'Gerente no Google',
      foto: null,
      emailVerificado: true,
    })

    const r = await request(app).post('/auth/google').send({ credential: credencial })
    expect(r.status).toBe(200)
    expect(r.body.id).toBe(existente.id)
    expect(r.body.perfil).toBe('GERENTE') // mantém o perfil que já tinha

    // continua podendo entrar com e-mail e senha
    const login = await request(app).post('/login').send({ email: 'gerente@empresa.com', senha: 'Senha@123' })
    expect(login.status).toBe(200)
  })

  it('recusa token inválido ou expirado', async () => {
    verificarTokenGoogle.mockRejectedValue(new Error('Token used too late'))
    const r = await request(app).post('/auth/google').send({ credential: credencial })
    expect(r.status).toBe(401)
  })

  it('recusa conta Google com e-mail não verificado', async () => {
    verificarTokenGoogle.mockResolvedValue({
      googleId: '777',
      email: 'nao.verificado@gmail.com',
      nome: 'Sem Verificação',
      foto: null,
      emailVerificado: false,
    })
    const r = await request(app).post('/auth/google').send({ credential: credencial })
    expect(r.status).toBe(401)
  })

  it('exige a credencial no corpo da requisição', async () => {
    const r = await request(app).post('/auth/google').send({})
    expect(r.status).toBe(400)
  })
})
