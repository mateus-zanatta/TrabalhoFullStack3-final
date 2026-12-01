/**
 * Seed do ProjetaTI: dados fictícios gerados com IA (Claude) para alimentar o dashboard,
 * conforme o exercício da aula de Dashboards ("Utilizando os seeds e uma IA para geração
 * de dados, insira diversos registros no seu projeto").
 *
 * Todas as empresas, pessoas e e-mails são fictícios.
 * Executar: npm run db:seed   (ou npx prisma db seed): apaga os dados e recria tudo.
 *
 * Com a opção --se-vazio, só cria os dados se o banco ainda não tiver usuários.
 * É assim que o build da Vercel usa o seed: roda em todo deploy, mas só preenche
 * o banco no primeiro, sem apagar o que foi cadastrado depois.
 */
import 'dotenv/config'
import bcrypt from 'bcrypt'
import { PrismaClient, type Metodologia, type Perfil, type Prioridade, type StatusProjeto, type StatusTarefa } from '@prisma/client'
import { analiseRiscoHeuristica } from '../src/services/iaService.js'
import { calcularMetricasProjeto } from '../src/utils/metricas.js'
import { hojeBrasil } from '../src/utils/datas.js'

const prisma = new PrismaClient()

// Gerador pseudoaleatório com semente fixa: o seed gera sempre os mesmos dados
function mulberry32(semente: number) {
  return () => {
    semente |= 0
    semente = (semente + 0x6d2b79f5) | 0
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const aleatorio = mulberry32(2026)
const entre = (min: number, max: number) => min + aleatorio() * (max - min)

const data = (iso: string) => new Date(`${iso}T00:00:00.000Z`)
const somarDias = (d: Date, dias: number) => new Date(d.getTime() + dias * 86_400_000)

// ------------------------------------------------------------------ usuários
type ChaveUsuario = 'admin' | 'carla' | 'rafael' | 'joao' | 'ana' | 'lucas' | 'mariana' | 'pedro' | 'juliana' | 'gabriel'

const usuarios: Record<ChaveUsuario, { nome: string; email: string; cargo: string; perfil: Perfil; valorHora: number }> = {
  admin: { nome: 'Administrador ProjetaTI', email: 'admin@projetati.dev', cargo: 'Diretor de Operações', perfil: 'ADMIN', valorHora: 220 },
  carla: { nome: 'Carla Mendes', email: 'carla.mendes@projetati.dev', cargo: 'Gerente de Projetos', perfil: 'GERENTE', valorHora: 160 },
  rafael: { nome: 'Rafael Duarte', email: 'rafael.duarte@projetati.dev', cargo: 'Gerente de Projetos / Scrum Master', perfil: 'GERENTE', valorHora: 150 },
  joao: { nome: 'João Pereira', email: 'joao.pereira@projetati.dev', cargo: 'Desenvolvedor Back-end Pleno', perfil: 'COLABORADOR', valorHora: 95 },
  ana: { nome: 'Ana Beatriz Lima', email: 'ana.lima@projetati.dev', cargo: 'Desenvolvedora Front-end Sênior', perfil: 'COLABORADOR', valorHora: 120 },
  lucas: { nome: 'Lucas Ferreira', email: 'lucas.ferreira@projetati.dev', cargo: 'Desenvolvedor Full Stack Júnior', perfil: 'COLABORADOR', valorHora: 60 },
  mariana: { nome: 'Mariana Costa', email: 'mariana.costa@projetati.dev', cargo: 'Analista de Qualidade (QA)', perfil: 'COLABORADOR', valorHora: 80 },
  pedro: { nome: 'Pedro Henrique Souza', email: 'pedro.souza@projetati.dev', cargo: 'Engenheiro DevOps', perfil: 'COLABORADOR', valorHora: 130 },
  juliana: { nome: 'Juliana Rocha', email: 'juliana.rocha@projetati.dev', cargo: 'Designer UX/UI e Analista de Requisitos', perfil: 'COLABORADOR', valorHora: 90 },
  gabriel: { nome: 'Gabriel Martins', email: 'gabriel.martins@projetati.dev', cargo: 'Analista de Dados', perfil: 'COLABORADOR', valorHora: 110 },
}

// ------------------------------------------------------------------ clientes
type ChaveCliente = 'agro' | 'clinica' | 'doces' | 'colegio' | 'translagoa' | 'banco' | 'consorcio' | 'moda'

const clientes: Record<ChaveCliente, { nome: string; cnpj: string; email: string; telefone: string; segmento: string; cidade: string }> = {
  agro: { nome: 'Cooperativa Agro Sul', cnpj: '90.111.222/0001-01', email: 'ti@agrosul.exemplo.com', telefone: '(53) 3222-1010', segmento: 'Agronegócio', cidade: 'Pelotas' },
  clinica: { nome: 'Clínica Vida Plena', cnpj: '90.111.222/0001-02', email: 'contato@vidaplena.exemplo.com', telefone: '(53) 3225-2020', segmento: 'Saúde', cidade: 'Pelotas' },
  doces: { nome: 'Doces Pelotenses Ltda', cnpj: '90.111.222/0001-03', email: 'compras@docespelotenses.exemplo.com', telefone: '(53) 3227-3030', segmento: 'Indústria alimentícia', cidade: 'Pelotas' },
  colegio: { nome: 'Colégio Horizonte', cnpj: '90.111.222/0001-04', email: 'secretaria@horizonte.exemplo.com', telefone: '(53) 3231-4040', segmento: 'Educação', cidade: 'Rio Grande' },
  translagoa: { nome: 'TransLagoa Logística', cnpj: '90.111.222/0001-05', email: 'operacoes@translagoa.exemplo.com', telefone: '(53) 3233-5050', segmento: 'Logística', cidade: 'Rio Grande' },
  banco: { nome: 'Banco Comunitário Sul', cnpj: '90.111.222/0001-06', email: 'tecnologia@bancosul.exemplo.com', telefone: '(51) 3210-6060', segmento: 'Financeiro', cidade: 'Porto Alegre' },
  consorcio: { nome: 'Consórcio Intermunicipal Sul', cnpj: '90.111.222/0001-07', email: 'licitacoes@consorciosul.exemplo.com', telefone: '(53) 3252-7070', segmento: 'Setor público', cidade: 'Canguçu' },
  moda: { nome: 'Moda Gaúcha E-commerce', cnpj: '90.111.222/0001-08', email: 'digital@modagaucha.exemplo.com', telefone: '(51) 3212-8080', segmento: 'Varejo', cidade: 'Porto Alegre' },
}

// ------------------------------------------------------------------ projetos e tarefas
// Tarefa: [título, horas estimadas, status, responsável, prioridade]
// Status: C = concluída, R = em revisão, A = em andamento, F = a fazer
type CodigoStatus = 'C' | 'R' | 'A' | 'F'
type TarefaSeed = [string, number, CodigoStatus, ChaveUsuario, Prioridade]

interface ProjetoSeed {
  nome: string
  descricao: string
  tecnologias: string
  metodologia: Metodologia
  status: StatusProjeto
  prioridade: Prioridade
  orcamento: number
  inicio: string
  fim: string
  conclusao?: string
  cliente: ChaveCliente
  gerente: ChaveUsuario
  fatorHoras?: number // > 1 simula equipe gastando mais horas que o estimado (estouro de custo)
  analisarRisco?: boolean
  tarefas: TarefaSeed[]
}

const projetos: ProjetoSeed[] = [
  {
    nome: 'Implantação de ERP Agrícola',
    descricao: 'ERP web para a cooperativa controlar cooperados, propriedades, estoque de insumos, recebimento de grãos e o financeiro, substituindo planilhas e um sistema desktop legado.',
    tecnologias: 'Node.js, React, PostgreSQL, Docker',
    metodologia: 'SCRUM', status: 'EM_ANDAMENTO', prioridade: 'ALTA', orcamento: 180000,
    inicio: '2026-05-04', fim: '2027-02-26', cliente: 'agro', gerente: 'carla', analisarRisco: true,
    tarefas: [
      ['Levantamento de requisitos com a cooperativa', 80, 'C', 'juliana', 'ALTA'],
      ['Modelagem do banco de dados (safras, insumos e cooperados)', 60, 'C', 'joao', 'ALTA'],
      ['Protótipo navegável das telas', 70, 'C', 'juliana', 'MEDIA'],
      ['Módulo de cadastro de cooperados e propriedades', 160, 'C', 'lucas', 'ALTA'],
      ['Módulo de estoque de insumos', 180, 'C', 'joao', 'ALTA'],
      ['Pipeline de deploy com Docker', 40, 'C', 'pedro', 'MEDIA'],
      ['Integração com a balança de grãos', 120, 'C', 'lucas', 'MEDIA'],
      ['Módulo financeiro (contas a pagar e a receber)', 220, 'A', 'joao', 'CRITICA'],
      ['Telas do módulo financeiro', 160, 'A', 'ana', 'ALTA'],
      ['Testes de integração dos módulos', 100, 'F', 'mariana', 'MEDIA'],
      ['Relatórios gerenciais de safra', 90, 'F', 'gabriel', 'MEDIA'],
      ['Treinamento dos usuários e implantação', 60, 'F', 'lucas', 'ALTA'],
    ],
  },
  {
    nome: 'App de Agendamento de Consultas',
    descricao: 'Aplicativo mobile e painel web para pacientes agendarem consultas e exames, com lembretes automáticos e confirmação de presença, integrado à agenda dos médicos.',
    tecnologias: 'React Native, Node.js, Express, PostgreSQL, Firebase',
    metodologia: 'SCRUM', status: 'EM_ANDAMENTO', prioridade: 'CRITICA', orcamento: 95000,
    inicio: '2026-06-15', fim: '2026-11-20', cliente: 'clinica', gerente: 'rafael', analisarRisco: true,
    tarefas: [
      ['Mapeamento do fluxo de agendamento da clínica', 40, 'C', 'juliana', 'ALTA'],
      ['Design das telas do aplicativo', 80, 'C', 'juliana', 'ALTA'],
      ['API de agendas, médicos e especialidades', 140, 'C', 'joao', 'CRITICA'],
      ['Telas de agendamento no aplicativo', 160, 'C', 'ana', 'CRITICA'],
      ['Notificações push de lembrete', 60, 'R', 'lucas', 'ALTA'],
      ['Painel web da recepção', 120, 'A', 'ana', 'ALTA'],
      ['Integração com a agenda dos médicos', 90, 'A', 'joao', 'CRITICA'],
      ['Testes em dispositivos Android e iOS', 70, 'F', 'mariana', 'ALTA'],
      ['Publicação nas lojas de aplicativos', 30, 'F', 'pedro', 'ALTA'],
    ],
  },
  {
    nome: 'E-commerce B2B de Doces',
    descricao: 'Loja virtual B2B para revendedores fazerem pedidos de doces tradicionais com tabela de preços por cliente, controle de crédito e acompanhamento de entregas.',
    tecnologias: 'Next.js, Node.js, PostgreSQL, Mercado Pago',
    metodologia: 'SCRUM', status: 'EM_ANDAMENTO', prioridade: 'ALTA', orcamento: 48000,
    inicio: '2026-07-01', fim: '2027-01-29', cliente: 'doces', gerente: 'carla', fatorHoras: 1.45, analisarRisco: true,
    tarefas: [
      ['Levantamento das regras comerciais B2B', 40, 'C', 'juliana', 'ALTA'],
      ['Catálogo de produtos e tabela de preços por cliente', 120, 'C', 'joao', 'ALTA'],
      ['Carrinho e checkout com Mercado Pago', 110, 'C', 'ana', 'CRITICA'],
      ['Controle de limite de crédito do revendedor', 80, 'A', 'joao', 'ALTA'],
      ['Área do revendedor (pedidos e boletos)', 90, 'A', 'lucas', 'MEDIA'],
      ['Integração com a transportadora', 60, 'F', 'lucas', 'MEDIA'],
      ['Testes de carga do checkout', 40, 'F', 'mariana', 'MEDIA'],
    ],
  },
  {
    nome: 'Portal do Aluno e Diário Online',
    descricao: 'Portal para alunos e responsáveis consultarem notas, frequência e comunicados, e diário de classe online para os professores lançarem aulas e avaliações.',
    tecnologias: 'React, Express, Prisma, PostgreSQL',
    metodologia: 'KANBAN', status: 'EM_ANDAMENTO', prioridade: 'MEDIA', orcamento: 70000,
    inicio: '2026-08-03', fim: '2027-02-26', cliente: 'colegio', gerente: 'rafael',
    tarefas: [
      ['Entrevistas com coordenação e professores', 30, 'C', 'juliana', 'ALTA'],
      ['Modelagem de turmas, disciplinas e avaliações', 40, 'C', 'joao', 'ALTA'],
      ['Login de alunos, responsáveis e professores', 50, 'C', 'lucas', 'ALTA'],
      ['Diário de classe (aulas e frequência)', 120, 'A', 'joao', 'ALTA'],
      ['Lançamento de notas e boletim', 100, 'A', 'ana', 'ALTA'],
      ['Mural de comunicados', 40, 'F', 'lucas', 'BAIXA'],
      ['Relatórios para a secretaria', 60, 'F', 'gabriel', 'MEDIA'],
      ['Testes com uma turma piloto', 50, 'F', 'mariana', 'MEDIA'],
    ],
  },
  {
    nome: 'Rastreamento de Frota em Tempo Real',
    descricao: 'Plataforma para acompanhar caminhões em tempo real no mapa, com alertas de desvio de rota, tempo parado e previsão de chegada para os clientes da transportadora.',
    tecnologias: 'Node.js, WebSocket, MQTT, React, PostgreSQL, PostGIS',
    metodologia: 'SCRUM', status: 'EM_ANDAMENTO', prioridade: 'ALTA', orcamento: 150000,
    inicio: '2026-04-06', fim: '2026-11-13', cliente: 'translagoa', gerente: 'rafael', fatorHoras: 1.15, analisarRisco: true,
    tarefas: [
      ['Especificação dos rastreadores e protocolo MQTT', 50, 'C', 'pedro', 'ALTA'],
      ['Serviço de ingestão de posições (MQTT)', 140, 'C', 'joao', 'CRITICA'],
      ['Banco geográfico com PostGIS', 70, 'C', 'gabriel', 'ALTA'],
      ['Mapa em tempo real com WebSocket', 150, 'C', 'ana', 'CRITICA'],
      ['Alertas de desvio de rota e tempo parado', 120, 'A', 'joao', 'ALTA'],
      ['Previsão de chegada (ETA) para clientes', 100, 'A', 'gabriel', 'MEDIA'],
      ['Aplicativo do motorista', 160, 'A', 'lucas', 'ALTA'],
      ['Testes de campo com 10 caminhões', 60, 'F', 'mariana', 'ALTA'],
      ['Monitoramento e escalabilidade da infraestrutura', 50, 'F', 'pedro', 'MEDIA'],
    ],
  },
  {
    nome: 'Migração do Core Bancário para Nuvem',
    descricao: 'Migração do sistema central de contas e empréstimos do datacenter próprio para a nuvem, com containers, alta disponibilidade, observabilidade e plano de recuperação de desastres.',
    tecnologias: 'Java, Spring Boot, Kubernetes, PostgreSQL, Azure',
    metodologia: 'HIBRIDA', status: 'EM_ANDAMENTO', prioridade: 'CRITICA', orcamento: 320000,
    inicio: '2026-03-02', fim: '2027-03-31', cliente: 'banco', gerente: 'carla', analisarRisco: true,
    tarefas: [
      ['Inventário de sistemas e dependências', 80, 'C', 'pedro', 'ALTA'],
      ['Arquitetura de referência na nuvem', 100, 'C', 'pedro', 'CRITICA'],
      ['Containerização dos serviços de contas', 180, 'C', 'joao', 'ALTA'],
      ['Cluster Kubernetes com alta disponibilidade', 160, 'C', 'pedro', 'CRITICA'],
      ['Migração do banco de dados com replicação', 200, 'A', 'gabriel', 'CRITICA'],
      ['Containerização dos serviços de empréstimos', 180, 'A', 'joao', 'ALTA'],
      ['Observabilidade (logs, métricas e alertas)', 90, 'R', 'pedro', 'ALTA'],
      ['Testes de desempenho e de failover', 120, 'F', 'mariana', 'CRITICA'],
      ['Plano de recuperação de desastres', 80, 'F', 'pedro', 'ALTA'],
      ['Janela de virada (cutover) e operação assistida', 100, 'F', 'joao', 'CRITICA'],
    ],
  },
  {
    nome: 'BI de Vendas e Estoque',
    descricao: 'Painéis de indicadores de vendas, margem e giro de estoque por produto e região, com atualização diária a partir do ERP da fábrica.',
    tecnologias: 'Power BI, Python, SQL Server',
    metodologia: 'KANBAN', status: 'CONCLUIDO', prioridade: 'MEDIA', orcamento: 45000,
    inicio: '2026-03-09', fim: '2026-06-26', conclusao: '2026-06-24', cliente: 'doces', gerente: 'rafael',
    tarefas: [
      ['Levantamento dos indicadores com a diretoria', 30, 'C', 'gabriel', 'ALTA'],
      ['Extração e carga diária dos dados do ERP', 80, 'C', 'gabriel', 'ALTA'],
      ['Modelo dimensional de vendas e estoque', 60, 'C', 'gabriel', 'ALTA'],
      ['Painéis de vendas e margem', 70, 'C', 'ana', 'MEDIA'],
      ['Painel de giro de estoque', 50, 'C', 'ana', 'MEDIA'],
      ['Validação dos números com o financeiro', 30, 'C', 'mariana', 'ALTA'],
    ],
  },
  {
    nome: 'Site Institucional com CMS',
    descricao: 'Novo site institucional do colégio com gerenciador de conteúdo para a equipe de comunicação publicar notícias, eventos e o calendário escolar.',
    tecnologias: 'Next.js, Strapi',
    metodologia: 'KANBAN', status: 'CONCLUIDO', prioridade: 'BAIXA', orcamento: 18000,
    inicio: '2026-05-11', fim: '2026-07-17', conclusao: '2026-07-20', cliente: 'colegio', gerente: 'carla',
    tarefas: [
      ['Layout e identidade visual do site', 40, 'C', 'juliana', 'MEDIA'],
      ['Configuração do CMS e tipos de conteúdo', 30, 'C', 'lucas', 'MEDIA'],
      ['Páginas institucionais e de notícias', 50, 'C', 'lucas', 'MEDIA'],
      ['Publicação e treinamento da equipe', 16, 'C', 'pedro', 'BAIXA'],
    ],
  },
  {
    nome: 'Adequação à LGPD',
    descricao: 'Mapeamento dos dados pessoais de pacientes, ajustes nos sistemas para consentimento, anonimização, logs de auditoria e atendimento aos direitos dos titulares.',
    tecnologias: 'Node.js, PostgreSQL, Criptografia AES',
    metodologia: 'CASCATA', status: 'CONCLUIDO', prioridade: 'ALTA', orcamento: 38000,
    inicio: '2026-04-01', fim: '2026-08-28', conclusao: '2026-08-21', cliente: 'clinica', gerente: 'rafael',
    tarefas: [
      ['Inventário de dados pessoais (data mapping)', 50, 'C', 'gabriel', 'ALTA'],
      ['Criptografia dos dados sensíveis', 60, 'C', 'joao', 'CRITICA'],
      ['Registro de consentimento dos pacientes', 50, 'C', 'lucas', 'ALTA'],
      ['Logs de auditoria de acesso', 40, 'C', 'joao', 'ALTA'],
      ['Portal de solicitações do titular', 50, 'C', 'ana', 'MEDIA'],
      ['Testes e relatório de conformidade', 30, 'C', 'mariana', 'ALTA'],
    ],
  },
  {
    nome: 'Chatbot de Atendimento com IA',
    descricao: 'Assistente virtual no WhatsApp e no site para responder dúvidas sobre pedidos, trocas e tamanhos, usando IA generativa e transferindo para um atendente quando necessário.',
    tecnologias: 'Node.js, Gemini API, WhatsApp Cloud API, React',
    metodologia: 'SCRUM', status: 'EM_ANDAMENTO', prioridade: 'MEDIA', orcamento: 60000,
    inicio: '2026-09-14', fim: '2027-01-15', cliente: 'moda', gerente: 'carla',
    tarefas: [
      ['Base de conhecimento (FAQ, trocas e tamanhos)', 40, 'C', 'juliana', 'ALTA'],
      ['Integração com a API do WhatsApp', 60, 'C', 'joao', 'ALTA'],
      ['Orquestração das respostas com IA generativa', 90, 'A', 'joao', 'CRITICA'],
      ['Consulta de status de pedidos', 50, 'A', 'lucas', 'ALTA'],
      ['Painel de transferência para atendente', 70, 'F', 'ana', 'MEDIA'],
      ['Testes de qualidade das respostas', 40, 'F', 'mariana', 'ALTA'],
    ],
  },
  {
    nome: 'Sistema de Gestão de Licitações',
    descricao: 'Sistema para os municípios do consórcio publicarem editais, receberem propostas de fornecedores, conduzirem pregões eletrônicos e acompanharem contratos.',
    tecnologias: 'Java, Angular, Oracle',
    metodologia: 'CASCATA', status: 'PLANEJAMENTO', prioridade: 'MEDIA', orcamento: 210000,
    inicio: '2026-12-07', fim: '2027-08-27', cliente: 'consorcio', gerente: 'rafael',
    tarefas: [],
  },
  {
    nome: 'Data Warehouse de Safras',
    descricao: 'Repositório central de dados históricos de safras, clima e produtividade dos cooperados, com painéis de análise e previsão de colheita.',
    tecnologias: 'Python, Airflow, PostgreSQL, Metabase',
    metodologia: 'KANBAN', status: 'PLANEJAMENTO', prioridade: 'BAIXA', orcamento: 85000,
    inicio: '2027-01-11', fim: '2027-06-30', cliente: 'agro', gerente: 'carla',
    tarefas: [
      ['Levantamento das fontes de dados', 30, 'A', 'gabriel', 'MEDIA'],
      ['Proposta de arquitetura de dados', 24, 'F', 'gabriel', 'MEDIA'],
    ],
  },
  {
    nome: 'Aplicativo de Fidelidade',
    descricao: 'Programa de fidelidade com acúmulo de pontos por compra, cupons personalizados e notificações de promoções no aplicativo da loja.',
    tecnologias: 'Flutter, Firebase, Node.js',
    metodologia: 'SCRUM', status: 'PAUSADO', prioridade: 'BAIXA', orcamento: 55000,
    inicio: '2026-06-01', fim: '2026-12-11', cliente: 'moda', gerente: 'rafael', analisarRisco: true,
    tarefas: [
      ['Regras do programa de pontos', 30, 'C', 'juliana', 'MEDIA'],
      ['API de pontos e cupons', 90, 'C', 'joao', 'ALTA'],
      ['Telas do aplicativo', 120, 'A', 'ana', 'ALTA'],
      ['Notificações de promoções', 40, 'F', 'lucas', 'BAIXA'],
      ['Testes e publicação', 50, 'F', 'mariana', 'MEDIA'],
    ],
  },
  {
    nome: 'Integração com API de Pagamentos Pix',
    descricao: 'Integração dos canais digitais com a API Pix para cobranças com QR Code dinâmico e conciliação automática. Cancelado pelo cliente após mudança de fornecedor.',
    tecnologias: 'Node.js, API Pix, Redis',
    metodologia: 'SCRUM', status: 'CANCELADO', prioridade: 'MEDIA', orcamento: 40000,
    inicio: '2026-02-02', fim: '2026-05-29', cliente: 'banco', gerente: 'carla',
    tarefas: [
      ['Estudo da especificação da API Pix', 30, 'C', 'joao', 'ALTA'],
      ['Geração de QR Code dinâmico', 60, 'A', 'joao', 'ALTA'],
      ['Conciliação automática de pagamentos', 80, 'F', 'gabriel', 'MEDIA'],
    ],
  },
]

const STATUS_TAREFA: Record<CodigoStatus, StatusTarefa> = {
  C: 'CONCLUIDA',
  R: 'EM_REVISAO',
  A: 'EM_ANDAMENTO',
  F: 'A_FAZER',
}

async function main() {
  if (process.argv.includes('--se-vazio')) {
    const existentes = await prisma.usuario.count()
    if (existentes > 0) {
      console.log(`Seed ignorado: o banco já tem dados (${existentes} usuários). Nada foi apagado.`)
      return
    }
  }

  console.log('Limpando dados anteriores...')
  await prisma.tarefa.deleteMany()
  await prisma.projeto.deleteMany()
  await prisma.cliente.deleteMany()
  await prisma.usuario.deleteMany()

  console.log('Criando usuários...')
  const hashAdmin = await bcrypt.hash('Admin@123', 12)
  const hashPadrao = await bcrypt.hash('Senha@123', 12)
  const idsUsuarios = {} as Record<ChaveUsuario, string>
  for (const [chave, u] of Object.entries(usuarios) as [ChaveUsuario, (typeof usuarios)[ChaveUsuario]][]) {
    const criado = await prisma.usuario.create({
      data: { ...u, senha: chave === 'admin' ? hashAdmin : hashPadrao },
    })
    idsUsuarios[chave] = criado.id
  }

  console.log('Criando clientes...')
  const idsClientes = {} as Record<ChaveCliente, number>
  for (const [chave, c] of Object.entries(clientes) as [ChaveCliente, (typeof clientes)[ChaveCliente]][]) {
    const criado = await prisma.cliente.create({ data: c })
    idsClientes[chave] = criado.id
  }

  console.log('Criando projetos e tarefas...')
  const hoje = hojeBrasil()
  let totalTarefas = 0

  for (const p of projetos) {
    const inicio = data(p.inicio)
    const fim = data(p.fim)
    const duracao = Math.max((fim.getTime() - inicio.getTime()) / 86_400_000, 1)

    const projeto = await prisma.projeto.create({
      data: {
        nome: p.nome,
        descricao: p.descricao,
        tecnologias: p.tecnologias,
        metodologia: p.metodologia,
        status: p.status,
        prioridade: p.prioridade,
        orcamento: p.orcamento,
        dataInicio: inicio,
        dataPrevistaFim: fim,
        dataConclusao: p.conclusao ? data(p.conclusao) : null,
        clienteId: idsClientes[p.cliente],
        gerenteId: idsUsuarios[p.gerente],
      },
    })

    const n = p.tarefas.length
    const ultimaConcluida = p.tarefas.map(([, , c]) => c).lastIndexOf('C')
    for (const [i, [titulo, horas, codigo, responsavel, prioridade]] of p.tarefas.entries()) {
      const status = STATUS_TAREFA[codigo]
      // Datas limite distribuídas ao longo do projeto, na ordem das tarefas
      let dataLimite = somarDias(inicio, Math.round((duracao * (i + 1)) / n))
      // Em projetos ativos e dentro do prazo, a maioria das tarefas abertas foi replanejada
      // para as próximas semanas (só algumas ficam vencidas, como na vida real)
      const projetoNoPrazo = fim >= hoje && p.status !== 'CANCELADO'
      if (codigo !== 'C' && projetoNoPrazo && dataLimite < hoje && aleatorio() < 0.75) {
        const replanejada = somarDias(hoje, Math.round(entre(5, 35)))
        dataLimite = replanejada > fim ? fim : replanejada
      }
      const fator = p.fatorHoras ?? 1
      const horasTrabalhadas =
        codigo === 'C' ? horas * fator * entre(0.85, 1.2)
        : codigo === 'R' ? horas * fator * entre(0.8, 1.0)
        : codigo === 'A' ? horas * fator * entre(0.3, 0.65)
        : 0

      let concluidaEm: Date | null = null
      if (codigo === 'C') {
        const prevista = somarDias(dataLimite, Math.round(entre(-6, 4)))
        concluidaEm = prevista >= hoje ? somarDias(hoje, -Math.round(entre(1, 10))) : prevista
        // A última entrega dos projetos em andamento aconteceu neste mês
        if (p.status === 'EM_ANDAMENTO' && i === ultimaConcluida) {
          concluidaEm = somarDias(hoje, -Math.round(entre(2, 20)))
        }
        concluidaEm.setUTCHours(18, 0, 0, 0) // fim do expediente (evita "virar o mês" pelo fuso)
      }

      await prisma.tarefa.create({
        data: {
          titulo,
          descricao: `${titulo} - projeto ${p.nome}.`,
          status,
          prioridade,
          horasEstimadas: horas,
          horasTrabalhadas: Math.round(horasTrabalhadas * 10) / 10,
          dataLimite,
          concluidaEm,
          projetoId: projeto.id,
          responsavelId: idsUsuarios[responsavel],
        },
      })
      totalTarefas++
    }

    // Alguns projetos já saem com a análise de risco feita (pelas regras locais),
    // para o gráfico "Risco por nível" do dashboard ter dados.
    if (p.analisarRisco) {
      const completo = await prisma.projeto.findUniqueOrThrow({
        where: { id: projeto.id },
        include: {
          cliente: true,
          tarefas: { include: { responsavel: { select: { valorHora: true } } } },
        },
      })
      const analise = analiseRiscoHeuristica({
        nome: completo.nome,
        descricao: completo.descricao,
        tecnologias: completo.tecnologias,
        metodologia: completo.metodologia,
        status: completo.status,
        prioridade: completo.prioridade,
        cliente: completo.cliente.nome,
        segmento: completo.cliente.segmento,
        dataInicio: completo.dataInicio,
        dataPrevistaFim: completo.dataPrevistaFim,
        metricas: calcularMetricasProjeto(completo, hoje),
        tarefasExistentes: completo.tarefas.map((t) => t.titulo),
      })
      await prisma.projeto.update({
        where: { id: projeto.id },
        data: {
          riscoNivel: analise.nivel,
          riscoPontuacao: analise.pontuacao,
          riscoResumo: analise.resumo,
          riscoFatores: analise.fatores,
          riscoRecomendacoes: analise.recomendacoes,
          riscoOrigem: 'heuristica',
          riscoAnalisadoEm: new Date(),
        },
      })
    }
  }

  console.log(
    `Seed concluído: ${Object.keys(usuarios).length} usuários, ${Object.keys(clientes).length} clientes, ${projetos.length} projetos e ${totalTarefas} tarefas.`,
  )
  console.log('Acesso: admin@projetati.dev / Admin@123  |  demais usuários: Senha@123')
}

main()
  .catch((erro) => {
    console.error(erro)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
