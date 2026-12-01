# Testes, o que funcionou e problemas encontrados

Ambiente de teste: Linux, Node.js 22, PostgreSQL 16, Chromium (Playwright). Data: 26/11/2026.

## 1. Testes automatizados da API (Vitest + Supertest)

Rodam contra um banco PostgreSQL **separado** (`gestao_ti_test`). O Gemini e o Google são **simulados** (mock): nenhum teste chama serviços externos.

```bash
cd backend && npm test
```

**Resultado: 4 arquivos, 51 testes, todos passando.**

| Arquivo | Testes | O que verifica |
|---|---|---|
| `tests/api.test.ts` | 31 | cadastro e login, senha forte, e-mail duplicado, token obrigatório/inválido, perfis de acesso (403), usuário desativado perde o acesso na hora, CNPJ, datas do projeto, gerente com perfil correto, exclusão bloqueada de cliente com projetos, cálculo de progresso/custo/atraso, colaborador só altera e só vê o que é dele, valor/hora escondido do colaborador, IA sem chave (regras locais), tarefas em lote, relatório executivo, dashboard e a rota de diagnóstico do deploy (`/saude`) |
| `tests/iaService.test.ts` | 8 | integração com o Gemini (SDK simulado): pedido em JSON com schema e sem `temperature`, normalização da resposta, troca de modelo quando o modelo não existe (404), modelo configurado em `GEMINI_MODEL`, limite de uso (429), chave inválida (400), JSON inválido e ausência de chave |
| `tests/authGoogle.test.ts` | 6 | login social: cria usuário no 1º acesso (sem senha, como colaborador), reconhece no 2º acesso, vincula a conta Google a um cadastro existente, recusa token inválido e e-mail não verificado |
| `tests/utils.test.ts` | 6 | fuso horário de Brasília, datas sem "voltar um dia", cálculo dos indicadores do projeto |

## 2. Teste ponta a ponta no navegador (Playwright)

O script [`e2e/fluxo-completo.cjs`](../e2e/fluxo-completo.cjs) abre o Chromium, usa o sistema como uma pessoa usaria e salva as capturas em `docs/screenshots`.

```bash
node e2e/fluxo-completo.cjs
```

**Resultado: 20 de 20 etapas OK** (registro em [`e2e/ultimo-resultado.json`](../e2e/ultimo-resultado.json)).

| # | Etapa | Resultado |
|---|---|---|
| 1 | Tela de login abre com contas de demonstração | OK |
| 2 | Login inválido mostra mensagem de erro | OK |
| 3 | Login do administrador leva ao dashboard | OK |
| 4 | Dashboard exibe KPIs e gráficos (Recharts) | OK |
| 5 | Botão "Ver tabela" mostra os dados do gráfico em tabela | OK |
| 6 | Relatório executivo com IA é gerado | OK |
| 7 | Lista de projetos com busca | OK |
| 8 | Análise de risco com IA salva o resultado no projeto | OK |
| 9 | IA sugere tarefas e o gerente adiciona as escolhidas | OK |
| 10 | Mover tarefa no quadro Kanban atualiza o status | OK |
| 11 | Formulário de projeto valida campos obrigatórios | OK |
| 12 | Cadastro de novo projeto | OK |
| 13 | Cadastro de cliente com validação de CNPJ | OK |
| 14 | Admin altera valor/hora na tela de equipe | OK |
| 15 | Tema escuro (Context API) é aplicado e mantido após recarregar | OK |
| 16 | Colaborador entra e vê "Minhas tarefas" (sem acesso ao dashboard) | OK |
| 17 | Colaborador lança horas na própria tarefa | OK |
| 18 | Cadastro de usuário valida senha forte e permite login | OK |
| 19 | Token expirado no navegador força novo login | OK |
| 20 | Layout responsivo no celular (sem rolagem horizontal) | OK |

O único erro no console do navegador é um **HTTP 401 esperado**: vem da etapa 2, que testa de propósito o login com senha errada.

## 3. Outras verificações

- **Build de produção** do front-end (`npm run build`): sem erros de TypeScript.
- **Paleta dos gráficos validada para daltonismo** com o script do padrão *dataviz* (simulação de protanopia e deuteranopia),
  nos temas claro e escuro, contra as cores reais de fundo do sistema: todas as verificações passaram.
- **Revisão visual** das 12 capturas de tela (desktop claro/escuro e celular).

### Build da Vercel simulado no computador

Antes de publicar, o build foi executado aqui com a própria ferramenta da Vercel (`vercel build`), num banco PostgreSQL vazio,
como seria o primeiro deploy. Depois, a função gerada foi iniciada com o Node puro, igual ao servidor da Vercel.

| Verificação | Resultado |
|---|---|
| Build do back-end (preset Express) | OK: a Vercel usou o `src/app.ts` (o `export default app`) como função |
| Migrations e seed no primeiro deploy | OK: tabelas criadas e 10 usuários, 8 clientes, 14 projetos e 87 tarefas |
| Segundo deploy (banco já com dados) | OK: "No pending migrations" e "Seed ignorado", nada foi apagado |
| Deploy sem banco conectado | OK: aviso no log e o deploy continua |
| Banco com senha errada | OK: o build para com a mensagem "não foi possível preparar o banco" |
| Função gerada: `/saude`, login (bcrypt + JWT), dashboard, análise de risco, CORS e rota inexistente (404) | OK |
| Prisma e bcrypt (partes nativas) dentro da função | OK: os dois arquivos binários foram incluídos |
| Build do front-end (preset Vite) | OK: rotas do React redirecionadas ao `index.html` e `VITE_API_URL` gravada no build |

## 4. O que funcionou corretamente

| Recurso | Situação |
|---|---|
| Cadastro, login (JWT) e logout | Funcionando |
| Perfis de acesso (admin, gerente, colaborador) | Funcionando, testado na API e no navegador |
| CRUD de clientes, projetos e tarefas, com validação | Funcionando |
| Indicadores (progresso, custo, prazo, atraso) | Funcionando, com testes de cálculo |
| Quadro Kanban e "Minhas tarefas" | Funcionando |
| Dashboard com gráficos e tabelas equivalentes | Funcionando |
| IA: análise de risco, sugestão de tarefas e relatório | Funcionando com as **regras locais**; a integração com o Gemini foi testada com o SDK simulado e com uma chamada real usando chave inválida (problema 4). A resposta real do Gemini depende da sua chave (seção 6) |
| Login com Google | Back-end testado com o Google simulado; botão no front-end aparece quando o Client ID é configurado |
| Tema claro/escuro e sessão salva (Zustand + LocalStorage) | Funcionando |
| Layout responsivo | Funcionando |

## 5. Problemas encontrados (e como foram resolvidos)

| # | Problema | Como apareceu | Solução |
|---|---|---|---|
| 1 | No **Express 5**, quando a rota tem middlewares, o TypeScript trata `req.params.id` como `string \| string[]` | Erro de compilação | Funções `idNumerico()` e `textoParam()` que aceitam os dois tipos |
| 2 | O modelo do Gemini usado nos slides (`gemini-3.6-flash`) já tem **data de aposentadoria**: os nomes dos modelos mudam rápido | Pesquisa na documentação do Google | Modelo configurável (`GEMINI_MODEL`) e lista de alternativas: se um modelo não existe (404), tenta o próximo |
| 3 | Os modelos novos do Gemini **recusam** `temperature`, `top_p` e `top_k` | Pesquisa na documentação | Esses parâmetros não são enviados (há um teste garantindo isso) |
| 4 | Com chave inválida, o Gemini responde **HTTP 400** (e não 401), e a mensagem ao usuário saía genérica | Chamada real à API do Google com chave falsa | Detecção de `API_KEY_INVALID` e mensagem clara: "chave do Gemini inválida" |
| 5 | Na versão 0.13 do `@react-oauth/google`, a propriedade `locale` saiu do botão | Erro de compilação | Idioma configurado no `GoogleOAuthProvider` |
| 6 | O build gerou um arquivo JavaScript de **900 kB** (aviso do Vite), por causa do Recharts | Aviso no build | Dashboard carregado sob demanda (`React.lazy`): 424 kB iniciais e o gráfico só quando necessário |
| 7 | Nas capturas de tela, os gráficos apareciam **vazios** | Revisão das capturas | A captura de página inteira redimensiona a tela e reinicia a animação do Recharts. Solução: respeitar a opção de acessibilidade "reduzir movimento" (gráficos sem animação) e ativá-la no teste |
| 8 | O próprio **teste E2E** tinha erros (contava o link "Novo projeto" como projeto; seletor ambíguo), e uma falha derrubava as etapas seguintes | 15 de 20 etapas na 1ª execução | Seletores corrigidos. Lição: teste escrito por IA também precisa ser revisado |
| 9 | Os dados do seed ficaram **irreais** (20 de 41 tarefas atrasadas e nenhuma entrega no mês atual) | Análise dos números do dashboard | Seed recalibrado |
| 10 | As regras locais (sem IA) criaram a tarefa "Desenvolvimento do back-end (Java, **Angular**, Oracle)", mas Angular é front-end | Revisão da captura | Títulos neutros no modelo padrão. Mostra bem a diferença entre um modelo fixo e uma IA que entende o contexto |
| 11 | A lista de projetos começava por um projeto **cancelado** | Revisão da captura no celular | Ordenação por situação: em andamento primeiro |
| 12 | Na Vercel, a API **quebraria ao iniciar**: os imports não tinham extensão (`./routes/login`). O `tsx` aceita isso no computador, mas o Node no servidor exige `./routes/login.js` | Documentação da Vercel (ela compila arquivo por arquivo, sem empacotar) e build simulado: com um import sem extensão, a função falha com `ERR_MODULE_NOT_FOUND` | Extensão `.js` em todos os imports e `tsconfig` com `NodeNext`, para o próprio typecheck acusar um import esquecido |

Ajustes visuais menores feitos depois de olhar as capturas: barras da lista de orçamento desalinhadas (cada linha tinha
a própria grade), datas quebrando linha no card "Prazo" e nomes de clientes quebrando no eixo do gráfico.

## 6. O que **não** foi testado (limitações)

| Item | Motivo | Como testar |
|---|---|---|
| Resposta real do Gemini (com chave válida) | Depende da sua chave pessoal do Google AI Studio | Coloque `GEMINI_API_KEY` no `backend/.env`, reinicie a API e clique em "Analisar risco": o selo deve mostrar "Gerado pelo Gemini" |
| Login com Google de ponta a ponta | Depende do seu Client ID no Google Cloud | Configure `GOOGLE_CLIENT_ID` e `VITE_GOOGLE_CLIENT_ID` e inclua `http://localhost:5173` nas "Origens JavaScript autorizadas" |
| Publicação real na Vercel e no Neon | Depende da sua conta na Vercel | O build foi simulado no computador (seção 3). Para publicar, siga o [DEPLOY.md](DEPLOY.md) e confira o endereço `/saude` da API |
| Recuperação de senha por e-mail (Mailtrap) | Não foi implementada | Sugestão de evolução |
| Carga (muitos usuários ao mesmo tempo) | Fora do escopo | — |
