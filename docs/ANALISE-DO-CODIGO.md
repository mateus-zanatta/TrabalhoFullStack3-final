# Análise do código

## 1. Arquitetura

```mermaid
flowchart LR
  U[Navegador<br/>React + Vite] -- "HTTPS + JWT" --> API[API REST<br/>Express 5 + TypeScript]
  U -- "ID Token do Google" --> G[(Google<br/>OAuth 2.0)]
  API -- "valida o ID Token" --> G
  API -- Prisma ORM --> DB[(PostgreSQL)]
  API -- "prompt + responseSchema" --> GEM[Google Gemini]
  GEM -. "sem chave / erro" .-> REG[Regras locais<br/>plano B]
```

- **Front-end** (React): telas, gráficos e estado da sessão. Nunca fala com o banco nem com o Gemini diretamente.
- **API** (Express): regras de negócio, autenticação, autorização por perfil, cálculos e integração com a IA.
- **Banco** (PostgreSQL via Prisma): 4 tabelas (`usuarios`, `clientes`, `projetos`, `tarefas`).
- **Gemini**: chamado só pelo back-end, com a chave guardada no `.env` (a chave nunca vai para o navegador).

Números: ~2.000 linhas no back-end, ~3.800 no front-end, ~700 de testes de API, 26 rotas e 51 testes automatizados.

## 2. Back-end: destaques

| Ponto | Onde | Por que é bom |
|---|---|---|
| Middlewares de segurança em camadas | `middlewares/verificaToken.ts`, `verificaPerfil.ts` | `verificaToken` confere o JWT **e** consulta o banco: um usuário desativado perde o acesso na hora, e mudança de perfil vale sem novo login |
| Validação com Zod em todas as entradas | `schemas/validacoes.ts` | Mensagens em português, campos vazios viram `null`, datas e números são convertidos com segurança |
| Tratamento central de erros | `middlewares/tratarErros.ts` | No Express 5, erros de rotas `async` chegam sozinhos ao tratador; erros do Prisma viram 404/409/400 com mensagem clara |
| Indicadores calculados, não digitados | `utils/metricas.ts` | Progresso (por horas concluídas), custo (horas × valor/hora), % do prazo e atraso saem das tarefas: não há como ficarem inconsistentes |
| IA com validação da resposta | `services/iaService.ts` | A resposta do Gemini é normalizada (pontuação 0-100, listas sem itens vazios, nível coerente). Se a IA falhar, entram as regras locais e o usuário é avisado |
| Prompts separados do código | `services/prompts.ts` | Fica fácil ler, ajustar e mostrar os prompts |
| Login social seguro | `routes/auth.ts`, `services/googleAuth.ts` | O ID Token é validado no servidor (assinatura, `aud`, `iss`, `exp`) e só e-mails verificados entram; a conta Google é vinculada a um cadastro existente pelo e-mail |
| Privacidade de dados gerenciais | `routes/usuarios.ts`, `routes/projetos.ts` | O valor/hora da equipe (dado salarial) não é enviado a colaboradores |
| Fuso horário tratado | `utils/datas.ts` | "Hoje" é calculado no fuso de Brasília; datas sem hora não "voltam um dia" no navegador |
| Pronto para a Vercel | `app.ts`, `vercel.json`, `scripts/preparar-banco.mjs` | O app é exportado (`export default`) para virar função serverless; os imports têm extensão `.js`, que o Node do servidor exige (o `tsconfig` com `NodeNext` acusa um esquecimento); o build aplica as migrations e só preenche o banco quando ele está vazio; a rota `/saude` ajuda a conferir o deploy |

## 3. Front-end: destaques

| Ponto | Onde | Por que é bom |
|---|---|---|
| Zustand + armazenamento escolhido pelo usuário | `stores/authStore.ts` | "Manter conectado" grava no `localStorage`; sem a opção, no `sessionStorage`. Token vencido é descartado ao abrir o sistema |
| Context API com hook próprio | `contexts/ThemeContext.tsx` | `useTema()` em vez de `useContext` espalhado (boa prática da aula); o tema é aplicado antes do React carregar, sem "piscar" |
| Logout automático no 401 | `services/api.ts` | Como o Zustand é reativo, as rotas protegidas mandam para o login sozinhas |
| Code splitting | `App.tsx` | O Dashboard (Recharts) só é baixado quando aberto: o carregamento inicial caiu de 900 kB para 424 kB |
| Acessibilidade nos gráficos | `pages/Dashboard.tsx`, `components/graficos/` | Paleta validada para daltonismo, tabela equivalente em todo gráfico, ícone + texto junto das cores de status, respeito a "reduzir movimento" |
| IA com revisão humana | `components/ModalSugestoesIA.tsx` | As tarefas sugeridas só são gravadas depois que o gerente escolhe e define os responsáveis |

## 4. Pontos de atenção e melhorias sugeridas

| Ponto | Risco | Sugestão |
|---|---|---|
| Sem limite de tentativas de login | Ataque de força bruta de senhas | `express-rate-limit` na rota `/login` ou bloqueio após N tentativas |
| Token JWT guardado no navegador (localStorage) | Se houver uma falha de XSS, o token pode ser roubado | Cookie `httpOnly` + refresh token |
| Cadastro público | Qualquer pessoa pode criar conta (entra como colaborador, sem acesso a dados) | Em produção, convites enviados pelo administrador |
| Custo calculado com o valor/hora **atual** | Se o valor/hora de alguém mudar, o custo histórico dos projetos também muda | Guardar o valor/hora na tarefa (ou criar uma tabela de apontamento de horas) |
| Dashboard calcula em memória | Ótimo para centenas de registros; lento para milhares | Agregações no SQL (`groupBy`) e cache |
| Listagens sem paginação | Listas grandes ficam lentas | Paginação com `skip`/`take` |
| Texto do usuário vai para o prompt da IA | Uma descrição maliciosa pode tentar "mandar" na IA (*prompt injection*) | O risco é baixo aqui: a resposta é presa a um schema JSON, é normalizada e só é exibida como texto. Mesmo assim, vale limitar o tamanho e registrar as consultas |
| Gerente pode editar qualquer projeto | Regra simples, mas pouco restritiva | Restringir ao gerente responsável (admin edita todos) |
| Recuperação de senha | Não implementada | Envio de código por e-mail (Mailtrap, visto no curso) |

## 5. Avaliação do uso da IA no código

**O que a IA fez bem**

- Seguiu os padrões das aulas, que estavam nos PDFs (nomes de rotas, `responseSchema`, Zustand + Context, Render/Vercel).
- Conferiu versões e APIs reais das bibliotecas em vez de "chutar" (leu os arquivos de tipos dos pacotes).
- Escreveu testes e **usou os testes e as capturas de tela para encontrar e corrigir os próprios erros**.
- Documentou o código em português e explicou as decisões nos comentários.

**Onde foi preciso cuidado**

- O teste E2E escrito pela IA tinha erros na primeira versão: teste também precisa ser revisado.
- O código rodava no computador, mas **quebraria na Vercel** (imports sem extensão, aceitos pelo `tsx` e recusados pelo Node no servidor). "Funciona na minha máquina" não basta: por isso o build da Vercel foi simulado antes da publicação.
- A IA não tem acesso às contas e chaves pessoais: a parte de credenciais, deploy e teste real das integrações fica com o desenvolvedor.
- O código gerado é grande: para apresentar e manter o projeto, é preciso **entender** o que foi feito (por isso esta análise e os comentários no código).
