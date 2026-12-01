import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { auth, criarUsuario, limparBanco, login } from './helpers.js'

let tokenAdmin: string
let tokenGerente: string
let tokenColab: string
let tokenColab2: string
let idAdmin: string
let idGerente: string
let idColab: string
let idColab2: string
let clienteId: number
let projetoId: number
let tarefaColab: number
let tarefaColab2: number

const projetoValido = () => ({
  nome: 'Sistema de Estoque',
  descricao: 'Sistema web para controle de estoque da loja do cliente.',
  tecnologias: 'React, Node.js, PostgreSQL',
  metodologia: 'SCRUM',
  status: 'EM_ANDAMENTO',
  prioridade: 'ALTA',
  orcamento: 100000,
  dataInicio: '2026-01-05',
  dataPrevistaFim: '2027-12-17',
  clienteId,
  gerenteId: idGerente,
})

beforeAll(async () => {
  await limparBanco()
  const admin = await criarUsuario({ nome: 'Admin Teste', email: 'admin@teste.com', senha: 'Admin@123', perfil: 'ADMIN', valorHora: 200 })
  const gerente = await criarUsuario({ nome: 'Gerente Teste', email: 'gerente@teste.com', senha: 'Gerente@123', perfil: 'GERENTE', valorHora: 150 })
  const colab = await criarUsuario({ nome: 'Colaborador Um', email: 'colab1@teste.com', senha: 'Colab@123', valorHora: 100 })
  const colab2 = await criarUsuario({ nome: 'Colaborador Dois', email: 'colab2@teste.com', senha: 'Colab@123', valorHora: 50 })
  idAdmin = admin.id
  idGerente = gerente.id
  idColab = colab.id
  idColab2 = colab2.id
  tokenAdmin = await login('admin@teste.com', 'Admin@123')
  tokenGerente = await login('gerente@teste.com', 'Gerente@123')
  tokenColab = await login('colab1@teste.com', 'Colab@123')
  tokenColab2 = await login('colab2@teste.com', 'Colab@123')
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('Cadastro e login', () => {
  it('rejeita senha fraca no cadastro', async () => {
    const r = await request(app).post('/usuarios').send({ nome: 'Fulano', email: 'fulano@teste.com', senha: '123' })
    expect(r.status).toBe(400)
    expect(r.body.erro).toMatch(/8 caracteres/)
  })

  it('cadastra novo usuário como COLABORADOR e não devolve a senha', async () => {
    const r = await request(app)
      .post('/usuarios')
      .send({ nome: 'Fulano de Tal', email: 'Fulano@Teste.com', senha: 'Fulano@2026' })
    expect(r.status).toBe(201)
    expect(r.body.perfil).toBe('COLABORADOR')
    expect(r.body.email).toBe('fulano@teste.com') // e-mail normalizado
    expect(r.body).not.toHaveProperty('senha')

    const noBanco = await prisma.usuario.findUnique({ where: { email: 'fulano@teste.com' } })
    expect(noBanco?.senha).toMatch(/^\$2b\$12\$/) // hash bcrypt, nunca texto puro
  })

  it('não permite e-mail duplicado', async () => {
    const r = await request(app).post('/usuarios').send({ nome: 'Outro', email: 'fulano@teste.com', senha: 'Fulano@2026' })
    expect(r.status).toBe(409)
  })

  it('faz login e devolve token, perfil e dados do usuário', async () => {
    const r = await request(app).post('/login').send({ email: 'FULANO@teste.com', senha: 'Fulano@2026' })
    expect(r.status).toBe(200)
    expect(r.body.token).toBeTypeOf('string')
    expect(r.body.perfil).toBe('COLABORADOR')
  })

  it('recusa senha incorreta com mensagem genérica', async () => {
    const r = await request(app).post('/login').send({ email: 'fulano@teste.com', senha: 'errada' })
    expect(r.status).toBe(401)
    expect(r.body.erro).toBe('E-mail ou senha incorretos')
  })

  it('exige token nas rotas protegidas', async () => {
    expect((await request(app).get('/projetos')).status).toBe(401)
    expect((await request(app).get('/projetos').set(auth('token-falso'))).status).toBe(401)
  })
})

describe('Perfis de acesso', () => {
  it('colaborador não cadastra cliente nem acessa o dashboard', async () => {
    const r1 = await request(app).post('/clientes').set(auth(tokenColab)).send({ nome: 'Empresa X' })
    const r2 = await request(app).get('/dashboard').set(auth(tokenColab))
    expect(r1.status).toBe(403)
    expect(r2.status).toBe(403)
  })

  it('admin não pode remover o próprio acesso de administrador', async () => {
    const r = await request(app).put(`/usuarios/${idAdmin}`).set(auth(tokenAdmin)).send({ perfil: 'COLABORADOR' })
    expect(r.status).toBe(400)
  })

  it('usuário desativado perde o acesso na hora, mesmo com token válido', async () => {
    const temp = await criarUsuario({ nome: 'Temporário', email: 'temp@teste.com', senha: 'Temp@1234' })
    const tokenTemp = await login('temp@teste.com', 'Temp@1234')
    expect((await request(app).get('/usuarios/me').set(auth(tokenTemp))).status).toBe(200)

    const r = await request(app).put(`/usuarios/${temp.id}`).set(auth(tokenAdmin)).send({ ativo: false })
    expect(r.status).toBe(200)
    expect((await request(app).get('/usuarios/me').set(auth(tokenTemp))).status).toBe(401)
  })
})

describe('Clientes', () => {
  it('valida o formato do CNPJ', async () => {
    const r = await request(app).post('/clientes').set(auth(tokenGerente)).send({ nome: 'Loja Teste', cnpj: '123' })
    expect(r.status).toBe(400)
    expect(r.body.erro).toMatch(/CNPJ/)
  })

  it('gerente cadastra cliente (campos vazios viram null)', async () => {
    const r = await request(app)
      .post('/clientes')
      .set(auth(tokenGerente))
      .send({ nome: 'Loja Teste', cnpj: '12.345.678/0001-90', email: '', segmento: 'Varejo', cidade: 'Pelotas' })
    expect(r.status).toBe(201)
    expect(r.body.email).toBeNull()
    clienteId = r.body.id
  })
})

describe('Projetos', () => {
  it('valida término anterior ao início', async () => {
    const r = await request(app)
      .post('/projetos')
      .set(auth(tokenGerente))
      .send({ ...projetoValido(), dataInicio: '2026-10-01', dataPrevistaFim: '2026-09-01' })
    expect(r.status).toBe(400)
    expect(r.body.erro).toMatch(/término/)
  })

  it('exige gerente com perfil GERENTE ou ADMIN', async () => {
    const r = await request(app).post('/projetos').set(auth(tokenGerente)).send({ ...projetoValido(), gerenteId: idColab })
    expect(r.status).toBe(400)
    expect(r.body.erro).toMatch(/GERENTE ou ADMIN/)
  })

  it('gerente cadastra projeto', async () => {
    const r = await request(app).post('/projetos').set(auth(tokenGerente)).send(projetoValido())
    expect(r.status).toBe(201)
    expect(r.body.orcamento).toBe('100000') // Decimal do Prisma é serializado como texto
    projetoId = r.body.id
  })

  it('colaborador não pode excluir projeto', async () => {
    const r = await request(app).delete(`/projetos/${projetoId}`).set(auth(tokenColab))
    expect(r.status).toBe(403)
  })

  it('não exclui cliente com projetos vinculados', async () => {
    const r = await request(app).delete(`/clientes/${clienteId}`).set(auth(tokenGerente))
    expect(r.status).toBe(409)
  })

  it('lista clientes com o valor total contratado', async () => {
    const r = await request(app).get('/clientes').set(auth(tokenColab))
    expect(r.status).toBe(200)
    expect(r.body[0].valorContratado).toBe(100000)
    expect(r.body[0]._count.projetos).toBe(1)
  })
})

describe('Tarefas e indicadores', () => {
  it('calcula progresso, custo e atrasos a partir das tarefas', async () => {
    const t1 = await request(app).post('/tarefas').set(auth(tokenGerente)).send({
      titulo: 'Modelagem do banco',
      projetoId,
      responsavelId: idColab,
      horasEstimadas: 10,
      horasTrabalhadas: 8,
      status: 'CONCLUIDA',
    })
    const t2 = await request(app).post('/tarefas').set(auth(tokenGerente)).send({
      titulo: 'Tela de produtos',
      projetoId,
      responsavelId: idColab2,
      horasEstimadas: 30,
      horasTrabalhadas: 6,
      dataLimite: '2026-02-01', // já vencida
    })
    expect(t1.status).toBe(201)
    expect(t1.body.concluidaEm).not.toBeNull()
    expect(t2.status).toBe(201)
    tarefaColab = t1.body.id
    tarefaColab2 = t2.body.id

    const r = await request(app).get(`/projetos/${projetoId}`).set(auth(tokenGerente))
    expect(r.status).toBe(200)
    expect(r.body.metricas).toMatchObject({
      totalTarefas: 2,
      tarefasConcluidas: 1,
      tarefasAtrasadas: 1,
      progresso: 25, // 10h concluídas de 40h estimadas
      custoRealizado: 1100, // 8h x R$100 + 6h x R$50
      percentualOrcamento: 1.1,
      atrasado: false,
    })
  })

  it('colaborador atualiza o andamento da própria tarefa', async () => {
    const r = await request(app)
      .patch(`/tarefas/${tarefaColab2}/andamento`)
      .set(auth(tokenColab2))
      .send({ status: 'EM_ANDAMENTO', horasTrabalhadas: 12 })
    expect(r.status).toBe(200)
    expect(r.body.status).toBe('EM_ANDAMENTO')
    expect(r.body.horasTrabalhadas).toBe(12)
  })

  it('colaborador não altera tarefa de outra pessoa', async () => {
    const r = await request(app).patch(`/tarefas/${tarefaColab}/andamento`).set(auth(tokenColab2)).send({ status: 'A_FAZER' })
    expect(r.status).toBe(403)
  })

  it('concluir registra a data de conclusão e reabrir limpa a data', async () => {
    const concluir = await request(app).patch(`/tarefas/${tarefaColab2}/andamento`).set(auth(tokenColab2)).send({ status: 'CONCLUIDA' })
    expect(concluir.body.concluidaEm).not.toBeNull()
    const reabrir = await request(app).patch(`/tarefas/${tarefaColab2}/andamento`).set(auth(tokenColab2)).send({ status: 'EM_REVISAO' })
    expect(reabrir.body.concluidaEm).toBeNull()
  })

  it('colaborador só enxerga projetos e tarefas em que participa', async () => {
    const outro = await request(app).post('/projetos').set(auth(tokenAdmin)).send({ ...projetoValido(), nome: 'Projeto Sigiloso' })
    expect(outro.status).toBe(201)

    const lista = await request(app).get('/projetos').set(auth(tokenColab))
    expect(lista.body.map((p: { nome: string }) => p.nome)).toEqual(['Sistema de Estoque'])
    expect((await request(app).get(`/projetos/${outro.body.id}`).set(auth(tokenColab))).status).toBe(403)

    const tarefas = await request(app).get('/tarefas').set(auth(tokenColab))
    expect(tarefas.body.length).toBeGreaterThan(0)
    expect(tarefas.body.every((t: { responsavelId: string }) => t.responsavelId === idColab)).toBe(true)
  })

  it('valor/hora da equipe não é enviado ao colaborador', async () => {
    const projeto = await request(app).get(`/projetos/${projetoId}`).set(auth(tokenColab))
    expect(projeto.body.tarefas[0].responsavel).not.toHaveProperty('valorHora')
    const equipe = await request(app).get('/usuarios').set(auth(tokenColab))
    expect(equipe.body[0]).not.toHaveProperty('valorHora')
    const equipeGestor = await request(app).get('/usuarios').set(auth(tokenGerente))
    expect(equipeGestor.body[0]).toHaveProperty('valorHora')
  })
})

describe('Inteligência Artificial (sem GEMINI_API_KEY: usa as regras locais)', () => {
  it('analisa o risco do projeto e salva o resultado no banco', async () => {
    const r = await request(app).post(`/projetos/${projetoId}/analise-risco`).set(auth(tokenGerente))
    expect(r.status).toBe(200)
    expect(r.body.riscoOrigem).toBe('heuristica')
    expect(['BAIXO', 'MEDIO', 'ALTO']).toContain(r.body.riscoNivel)
    expect(r.body.riscoFatores.length).toBeGreaterThan(0)
    expect(r.body.aviso).toMatch(/GEMINI_API_KEY/)

    const salvo = await prisma.projeto.findUnique({ where: { id: projetoId } })
    expect(salvo?.riscoNivel).toBe(r.body.riscoNivel)
    expect(salvo?.riscoAnalisadoEm).not.toBeNull()
  })

  it('colaborador não pode acionar a IA', async () => {
    const r = await request(app).post(`/projetos/${projetoId}/analise-risco`).set(auth(tokenColab))
    expect(r.status).toBe(403)
  })

  it('sugere tarefas sem repetir as já cadastradas', async () => {
    await request(app).post('/tarefas').set(auth(tokenGerente)).send({ titulo: 'Homologação com o cliente', projetoId })
    const r = await request(app).post(`/projetos/${projetoId}/sugestoes-tarefas`).set(auth(tokenGerente))
    expect(r.status).toBe(200)
    expect(r.body.origem).toBe('heuristica')
    expect(r.body.tarefas.length).toBeGreaterThan(3)
    const titulos = r.body.tarefas.map((t: { titulo: string }) => t.titulo)
    expect(titulos).not.toContain('Homologação com o cliente')
  })

  it('grava em lote as tarefas sugeridas que o gerente aprovou', async () => {
    const r = await request(app)
      .post('/tarefas/lote')
      .set(auth(tokenGerente))
      .send({
        projetoId,
        tarefas: [
          { titulo: 'Configurar pipeline CI/CD', horasEstimadas: 8, prioridade: 'MEDIA' },
          { titulo: 'Testes automatizados', horasEstimadas: 16, prioridade: 'ALTA' },
        ],
      })
    expect(r.status).toBe(201)
    expect(r.body.quantidade).toBe(2)
    expect(r.body.tarefas.every((t: { geradaPorIA: boolean }) => t.geradaPorIA)).toBe(true)
  })

  it('gera o relatório executivo da carteira', async () => {
    const r = await request(app).post('/dashboard/relatorio-ia').set(auth(tokenAdmin))
    expect(r.status).toBe(200)
    expect(r.body.resumo).toMatch(/2 projetos/)
    expect(r.body.proximosPassos.length).toBeGreaterThan(0)
  })
})

describe('Dashboard', () => {
  it('retorna os indicadores consolidados para os gestores', async () => {
    const r = await request(app).get('/dashboard').set(auth(tokenGerente))
    expect(r.status).toBe(200)
    expect(r.body.kpis.totalProjetos).toBe(2)
    expect(r.body.kpis.emAndamento).toBe(2)
    expect(r.body.kpis.totalClientes).toBe(1)

    const totalTarefas = await prisma.tarefa.count()
    const somaStatus = r.body.tarefasPorStatus.reduce((s: number, t: { total: number }) => s + t.total, 0)
    expect(somaStatus).toBe(totalTarefas)
    expect(r.body.concluidasPorMes).toHaveLength(6)
    expect(r.body.orcamentoVsCusto[0]).toHaveProperty('orcamento')
  })
})

describe('Diagnóstico do deploy (GET /saude)', () => {
  it('informa banco conectado e configurações presentes, sem mostrar as chaves', async () => {
    const r = await request(app).get('/saude')
    expect(r.status).toBe(200)
    expect(r.body.status).toBe('ok')
    expect(r.body.banco).toBe('conectado')
    expect(r.body.usuarios).toBeGreaterThan(0)
    expect(r.body.jwt).toBe('configurado')
    expect(r.body.frontEndsLiberados).toEqual(['http://localhost:5173'])
    expect(JSON.stringify(r.body)).not.toContain(process.env.JWT_KEY)
  })

  it('avisa quando falta a JWT_KEY', async () => {
    const chave = process.env.JWT_KEY
    delete process.env.JWT_KEY
    try {
      const r = await request(app).get('/saude')
      expect(r.status).toBe(503)
      expect(r.body.jwt).toBe('faltando a variável JWT_KEY')
    } finally {
      process.env.JWT_KEY = chave
    }
  })
})
