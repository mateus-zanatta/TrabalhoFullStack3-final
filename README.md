# ProjetaTI — Gestão Empresarial de Projetos de TI

Sistema full stack para uma empresa de desenvolvimento de software controlar **clientes, projetos, tarefas, horas, custos e prazos**, com um **dashboard gerencial** e **Inteligência Artificial (Google Gemini)** para analisar riscos, sugerir tarefas e gerar relatórios executivos.

Trabalho da disciplina **Programação Full Stack** (Análise e Desenvolvimento de Sistemas): construir uma aplicação com o apoio de IA, usando as tecnologias vistas no curso, e apresentar as IAs usadas, os prompts, os resultados, a análise do código e os testes.

![Dashboard gerencial](docs/screenshots/02-dashboard.png)

## Documentação do trabalho

| Documento | Conteúdo |
|---|---|
| [docs/PROMPTS.md](docs/PROMPTS.md) | IAs utilizadas, prompts informados e resultados obtidos |
| [docs/ANALISE-DO-CODIGO.md](docs/ANALISE-DO-CODIGO.md) | Arquitetura, pontos fortes e pontos de melhoria do código |
| [docs/TESTES.md](docs/TESTES.md) | Testes executados, o que funcionou e problemas encontrados |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Publicação na Vercel (API e front-end) com banco Neon, passo a passo, e alternativas no Render e na Azure |

## Funcionalidades

- **Login** com e-mail e senha (bcrypt + JWT) e **Login Social com Google** (OAuth 2.0)
- **Perfis de acesso**: Administrador, Gerente e Colaborador (cada um vê e faz coisas diferentes)
- **Clientes**: cadastro com validação de CNPJ e valor total contratado
- **Projetos**: orçamento, prazo, metodologia, prioridade e indicadores calculados automaticamente
  (progresso por horas, custo realizado = horas × valor/hora, % do prazo, atraso)
- **Tarefas** em quadro **Kanban**, com responsável, horas estimadas/trabalhadas e data limite
- **Minhas tarefas**: o colaborador atualiza o status e lança horas
- **Dashboard gerencial** (Recharts): KPIs, entregas por mês, carteira por status, consumo do orçamento,
  carga da equipe, risco da carteira, valor por cliente e projetos que precisam de atenção
- **IA (Google Gemini)**:
  - **Análise de risco** do projeto (nível, pontuação, fatores e recomendações), **salva no banco**
  - **Sugestão de tarefas**: a partir da descrição do projeto, a IA monta as tarefas; o gerente escolhe quais aceitar
  - **Relatório executivo** da carteira para a diretoria
  - Sem chave do Gemini (ou se a IA falhar), o sistema usa **regras locais** e avisa o usuário
- Tema **claro/escuro** (Context API), login salvo com **Zustand + LocalStorage**, layout **responsivo**

## Tecnologias (as mesmas do curso)

| Camada | Tecnologias | Aula relacionada |
|---|---|---|
| Back-end | Node.js, Express 5, TypeScript (tsx), Prisma ORM, PostgreSQL, Zod, JWT, bcrypt | Base do curso |
| IA | Google Gemini (`@google/genai`) com resposta em JSON (`responseSchema`) | Consulta com IA |
| Login social | `google-auth-library` (back) + `@react-oauth/google` (front) | Login Social e OAuth 2.0 |
| Front-end | React 19, Vite, TypeScript, Tailwind CSS, React Router, React Hook Form | Base do curso |
| Estado global | Zustand (login) e Context API (tema), com LocalStorage | Contextos no React |
| Dashboard | Recharts + seed com dados gerados por IA | Dashboards |
| Testes | Vitest + Supertest (API) e Playwright (E2E no navegador) | — |
| Deploy | Vercel (API e front-end) e Neon (banco); o Render da aula também funciona | Deploy de Projetos |

## Estrutura

```
TrabalhoFullStack3/
├── backend/            API REST (Express + Prisma)
│   ├── prisma/         schema.prisma, migrations e seed.ts (dados gerados por IA)
│   ├── src/
│   │   ├── routes/     login, auth (Google), usuarios, clientes, projetos, tarefas, dashboard
│   │   ├── services/   iaService.ts (Gemini), prompts.ts, googleAuth.ts
│   │   ├── middlewares/ verificaToken, verificaPerfil, tratarErros
│   │   └── utils/      métricas dos projetos, datas e token
│   ├── scripts/        preparar-banco.mjs (migrations e seed no build da Vercel)
│   ├── tests/          51 testes automatizados
│   └── vercel.json     configuração do deploy da API na Vercel
├── frontend/           React + Vite
│   └── src/            pages, components, stores (Zustand), contexts (tema), services (API)
├── e2e/                teste ponta a ponta com Playwright
└── docs/               documentação e capturas de tela
```

## Como rodar localmente

Pré-requisitos: **Node.js 22** (a versão configurada para a Vercel; outras versões recentes funcionam, com um aviso do npm) e **PostgreSQL** (local ou um banco gratuito no [Neon](https://neon.tech)).

### 1. Back-end

```bash
cd backend
```

```bash
npm install
```

Copie o arquivo de exemplo e ajuste o `DATABASE_URL` com o seu banco:

```bash
cp .env.example .env
```

Crie as tabelas e carregue os dados de exemplo:

```bash
npx prisma migrate dev
```

```bash
npm run db:seed
```

```bash
npm run dev
```

A API sobe em `http://localhost:3000`.

### 2. Front-end (em outro terminal)

```bash
cd frontend
```

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npm run dev
```

Acesse `http://localhost:5173`.

### Contas de demonstração (criadas pelo seed)

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@projetati.dev` | `Admin@123` |
| Gerente | `carla.mendes@projetati.dev` | `Senha@123` |
| Colaborador | `joao.pereira@projetati.dev` | `Senha@123` |

Na tela de login há botões que preenchem essas contas (desligue com `VITE_MODO_DEMO="false"`).

### Variáveis de ambiente

**backend/.env**

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | Conexão com o PostgreSQL |
| `JWT_KEY` | Chave para assinar os tokens (texto longo e aleatório) |
| `GEMINI_API_KEY` | Chave do [Google AI Studio](https://aistudio.google.com/api-keys). Sem ela, a IA usa regras locais |
| `GEMINI_MODEL` | Opcional: força um modelo. Padrão: tenta `gemini-flash-latest`, `gemini-3.7-flash` e `gemini-3.6-flash` |
| `GOOGLE_CLIENT_ID` | ID do cliente OAuth do Google Cloud (login social) |
| `FRONTEND_URL` | Endereço(s) do front-end liberados no CORS, separados por vírgula |

**frontend/.env**

| Variável | Para que serve |
|---|---|
| `VITE_API_URL` | Endereço da API |
| `VITE_GOOGLE_CLIENT_ID` | O mesmo Client ID do Google (sem ele, o botão do Google não aparece) |
| `VITE_MODO_DEMO` | `"false"` esconde os atalhos das contas de demonstração |

## Testes

API (usa um banco separado, `gestao_ti_test`; crie-o antes ou defina `TEST_DATABASE_URL`):

```bash
cd backend && npm test
```

Ponta a ponta no navegador (com a API e o front-end rodando, e o banco recém-populado pelo seed):

```bash
node e2e/fluxo-completo.cjs
```

Resultados e problemas encontrados: [docs/TESTES.md](docs/TESTES.md).

## Rotas da API

| Método | Rota | Acesso |
|---|---|---|
| GET | `/`, `/saude` | público (situação da API e diagnóstico do deploy) |
| POST | `/login` | público |
| POST | `/auth/google` | público (login social) |
| POST | `/usuarios` | público (cadastro) |
| GET | `/usuarios`, `/usuarios/me` | logado |
| PUT | `/usuarios/:id` | admin |
| GET | `/clientes`, `/clientes/:id` | logado |
| POST, PUT, DELETE | `/clientes`, `/clientes/:id` | admin e gerente |
| GET | `/projetos`, `/projetos/:id` | logado (colaborador só vê os projetos em que trabalha) |
| POST, PUT | `/projetos`, `/projetos/:id` | admin e gerente |
| DELETE | `/projetos/:id` | admin |
| POST | `/projetos/:id/analise-risco` | admin e gerente (IA) |
| POST | `/projetos/:id/sugestoes-tarefas` | admin e gerente (IA) |
| GET | `/tarefas` | logado (colaborador só recebe as próprias) |
| POST, PUT, DELETE | `/tarefas`, `/tarefas/lote`, `/tarefas/:id` | admin e gerente |
| PATCH | `/tarefas/:id/andamento` | gestor ou responsável pela tarefa |
| GET | `/dashboard` | admin e gerente |
| POST | `/dashboard/relatorio-ia` | admin e gerente (IA) |
