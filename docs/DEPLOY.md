# Deploy (publicação na internet)

Caminho recomendado: **tudo na Vercel**, com o banco **Neon** criado pela própria Vercel. São três peças, todas no plano gratuito:

| Peça | Onde fica | Pasta do repositório |
|---|---|---|
| Front-end (React) | projeto **projetati** na Vercel | `frontend` |
| API (Express) | projeto **projetati-api** na Vercel | `backend` |
| Banco PostgreSQL | **Neon**, criado na aba *Storage* da Vercel | — |

```mermaid
flowchart LR
  U[Navegador] --> F["Vercel: front-end React"]
  F -- VITE_API_URL --> A["Vercel: API Express<br/>função serverless"]
  A -- DATABASE_URL --> N[("Neon: PostgreSQL")]
  A --> G[Google Gemini]
```

No fim há duas alternativas: a **API no Render**, que é o caminho da aula de Deploy, e a **Azure**, explicada com calma.

## Antes de começar: 5 ideias para entender a Vercel

1. **Projeto**: na Vercel, cada site ou API é um *projeto* ligado a um repositório do GitHub. Vamos criar **dois projetos a partir
   do mesmo repositório**. O que muda entre eles é a **Root Directory** (pasta raiz): `backend` em um, `frontend` no outro.
2. **Deploy automático**: a cada `git push`, a Vercel baixa o código, roda o build e publica uma nova versão (um *deployment*).
   Vai para produção a **branch padrão** do repositório no GitHub. Neste repositório, hoje, é a `claude/affectionate-wright-skm34y`,
   porque é a única.
3. **Função serverless**: a API não fica ligada 24 horas num servidor. A Vercel liga a API quando chega uma requisição e a mantém
   ativa por um tempo. O primeiro acesso depois de um período parado demora um pouco mais (*cold start*, em geral 1 ou 2 segundos).
4. **Variáveis de ambiente**: são o `.env` da nuvem, cadastradas em *Settings → Environment Variables*. Uma variável nova ou
   alterada **só vale a partir do próximo deploy**. Por isso, depois de mexer nelas, faça um **Redeploy**.
5. **Domínios**: cada projeto ganha um endereço público como `https://projetati.vercel.app`, que aparece em **Domains** na página
   do projeto. Os endereços com um código aleatório no meio (ex.: `projetati-a1b2c3-seunome.vercel.app`) são de um deploy
   específico e **pedem login da Vercel** (proteção padrão, a *Deployment Protection*). Use sempre o endereço de **Domains**.

## O que já está pronto no código

Você não precisa alterar nada. A tabela explica o que foi preparado e por quê (bom material para a apresentação).

| Arquivo | O que faz |
|---|---|
| `backend/src/app.ts` | Termina com `export default app`. É assim que a Vercel reconhece o Express e transforma a API em função serverless |
| `backend/vercel.json` | Diz à Vercel que o projeto é Express e que o build é `npm run vercel-build` |
| `backend/scripts/preparar-banco.mjs` | Roda em todo deploy: aplica as migrations e executa o seed **só se o banco estiver vazio** (nunca apaga dados) |
| Imports com `.js` no back-end | A Vercel compila cada arquivo separadamente, e o Node exige a extensão nos imports. Sem ela, a API quebrava com `ERR_MODULE_NOT_FOUND`. O `npm run typecheck` agora aponta qualquer import sem extensão |
| Rota `GET /saude` | Mostra se o banco está conectado e quais configurações existem, sem mostrar nenhuma chave |
| `frontend/vercel.json` | Manda todas as rotas para o `index.html`. Sem ele, apertar F5 em `/projetos` daria erro 404 |

## Passo 1: conta na Vercel

1. Acesse [vercel.com](https://vercel.com) → **Sign Up** → plano **Hobby** (gratuito) → **Continue with GitHub**.
2. Quando o GitHub perguntar, autorize a Vercel a ver o repositório do trabalho (dá para escolher *Only select repositories*
   e marcar só ele).

## Passo 2: projeto da API

1. No painel: **Add New… → Project** → no repositório do trabalho, clique em **Import**.
2. Preencha:

| Campo | Valor |
|---|---|
| Project Name | `projetati-api` |
| **Root Directory** | clique em **Edit** e escolha `backend` |
| Framework Preset | **Express** (aparece sozinho, e o `vercel.json` garante) |
| Build and Output Settings | não mexa (o `vercel.json` já define) |

3. Abra **Environment Variables** e cadastre:

| Variável | Valor | Obrigatória? |
|---|---|---|
| `JWT_KEY` | um texto longo e aleatório, diferente do usado no seu computador (veja a dica abaixo) | Sim |
| `GEMINI_API_KEY` | sua chave do [Google AI Studio](https://aistudio.google.com/api-keys) | Não: sem ela, a IA usa as regras locais |
| `GOOGLE_CLIENT_ID` | o Client ID do Google Cloud | Não: sem ele, o login com Google fica desligado |

   Não cadastre `DATABASE_URL` nem `FRONTEND_URL` agora: o banco é criado no passo 3, e o `FRONTEND_URL` entra no passo 6.

   > **Dica para o `JWT_KEY`:** serve qualquer sequência longa (40 caracteres ou mais) de letras e números misturados.
   > Se tiver o Node instalado, este comando gera uma: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

4. Clique em **Deploy**. No log do build vai aparecer um **AVISO** de que a `DATABASE_URL` não existe. Neste momento isso é normal.
5. Abra o endereço da API que aparece em **Domains** (ex.: `https://projetati-api.vercel.app/`). Deve aparecer `"status": "online"`.

## Passo 3: banco de dados (Neon) pela Vercel

1. Dentro do projeto **projetati-api**, abra a aba **Storage** → **Create Database** → escolha **Neon** (*Serverless Postgres*)
   → **Continue**.
2. **Região**: escolha **Washington, D.C. (iad1)**, no leste dos EUA. É onde a Vercel roda as funções por padrão, então a API fica
   perto do banco. Plano: **Free**. Dê um nome (ex.: `projetati-db`) e crie.
3. Na janela de conexão (**Connect Project**): escolha o projeto `projetati-api` e deixe marcados os ambientes que já vêm
   (*Production* e *Preview*). Se aparecer o campo **Custom Prefix**, deixe **vazio**. Clique em **Connect**.

O que aconteceu: a Vercel criou o banco no Neon e cadastrou sozinha as variáveis de conexão no projeto da API. As duas que importam:

| Variável | O que é | Quem usa |
|---|---|---|
| `DATABASE_URL` | Conexão **com pool**: passa pelo PgBouncer, que reaproveita conexões. É a ideal para funções serverless, que abrem muitas conexões curtas | A API, em cada requisição |
| `DATABASE_URL_UNPOOLED` | Conexão **direta** com o banco | As migrations, no build (o Prisma não consegue rodar migrations pela conexão com pool) |

## Passo 4: Redeploy da API, agora com banco

1. Aba **Deployments** → no deploy mais recente, clique nos **três pontinhos (⋯)** → **Redeploy** → confirme.
2. No log do build devem aparecer, nesta ordem:
   - `prisma migrate deploy` e depois *All migrations have been successfully applied* (as tabelas foram criadas);
   - `Seed concluído: 10 usuários, 8 clientes, 14 projetos e 87 tarefas.`;
   - `[preparar-banco] Banco pronto.`
3. Abra `https://ENDERECO-DA-API/saude`. O esperado é algo assim:

```json
{ "status": "ok", "banco": "conectado", "usuarios": 10, "jwt": "configurado", "ia": "...", "loginGoogle": "...", "frontEndsLiberados": "..." }
```

Nos deploys seguintes, o log mostra *Seed ignorado: o banco já tem dados*. O que for cadastrado no sistema não é apagado.

## Passo 5: projeto do front-end

1. **Add New… → Project** → importe **o mesmo repositório** de novo.
2. Preencha:

| Campo | Valor |
|---|---|
| Project Name | `projetati` |
| **Root Directory** | **Edit** → `frontend` |
| Framework Preset | **Vite** (aparece sozinho) |

3. **Environment Variables**:

| Variável | Valor |
|---|---|
| `VITE_API_URL` | o endereço da API do passo 2 (ex.: `https://projetati-api.vercel.app`) |
| `VITE_GOOGLE_CLIENT_ID` | o mesmo Client ID do `GOOGLE_CLIENT_ID` (opcional) |
| `VITE_MODO_DEMO` | `true` (mostra as contas de demonstração na tela de login; `false` esconde) |

4. Clique em **Deploy**. Abra o endereço do front-end (em **Domains**) e entre com `admin@projetati.dev` / `Admin@123`.

> As variáveis `VITE_*` são gravadas dentro do JavaScript **na hora do build**. Mudou alguma? Faça um **Redeploy** do front-end.

## Passo 6: ligar o front-end à API (CORS)

**CORS** é uma regra do navegador: um site só pode chamar uma API de outro endereço se a API autorizar.
A nossa API autoriza os endereços que estiverem na variável `FRONTEND_URL`.

1. No projeto **projetati-api** → **Settings → Environment Variables** → adicione `FRONTEND_URL` com o endereço do front-end
   (ex.: `https://projetati.vercel.app`). Para liberar mais de um endereço, separe por vírgula.
2. Faça um **Redeploy** da API (como no passo 4).
3. Confira no `/saude`: o campo `frontEndsLiberados` deve mostrar o endereço do front-end.

> Enquanto `FRONTEND_URL` estiver vazia, a API aceita qualquer origem. Isso ajuda no primeiro teste, mas não deixe assim.

## Passo 7 (opcional): Gemini e login com Google

- **Gemini**: se não cadastrou a `GEMINI_API_KEY` no passo 2, cadastre agora no projeto da API e faça Redeploy.
  O `/saude` passa a mostrar `"ia": "gemini"`, e o selo das análises muda para "Gerado pelo Gemini".
- **Login com Google**: no [Google Cloud](https://console.cloud.google.com) → *Google Auth Platform* → *Clientes* → seu cliente Web
  → **Origens JavaScript autorizadas** → adicione o endereço do front-end (mantenha `http://localhost:5173` para desenvolvimento).
  A alteração pode levar alguns minutos para valer. Enquanto o app estiver em modo **Teste** no Google (*Público-alvo*), só os
  **usuários de teste** cadastrados lá conseguem entrar com o Google.

## Checklist final

- [ ] `https://ENDERECO-DA-API/saude` mostra `"status": "ok"` e `"usuarios": 10`
- [ ] O front-end abre e o login com `admin@projetati.dev` funciona
- [ ] O dashboard mostra os gráficos com os dados do seed
- [ ] Apertar F5 em `/projetos` não dá erro 404
- [ ] (opcional) "Analisar risco" mostra o selo "Gerado pelo Gemini"
- [ ] (opcional) O botão "Entrar com Google" funciona

## Depois de publicado

- **Atualizar**: faça `git push` na branch de produção. Os dois projetos fazem um novo deploy sozinhos. Se houver migration nova,
  ela é aplicada no build da API.
- **Ver erros da API**: projeto da API → aba **Logs**. Ali aparecem as mensagens do `console.log` e os erros, por exemplo
  `Falha ao consultar o Gemini: ...`.
- **Recriar os dados de demonstração**: o deploy nunca apaga dados. Para voltar ao seed original, copie a conexão direta do banco
  (aba **Storage** → abrir o banco no Neon → *Connection string*, sem *pooling*), coloque-a no `DATABASE_URL` do `backend/.env` e
  rode `npm run db:seed` no seu computador. Depois volte o `.env` para o banco local.

## Erros comuns na Vercel

| Sintoma | Causa provável | Solução |
|---|---|---|
| Log do build: "AVISO: a variável DATABASE_URL não existe" | Banco ainda não conectado ao projeto da API | Faça o passo 3 e depois um Redeploy |
| `/saude` diz "falta a variável DATABASE_URL" | O banco ainda não foi criado e conectado ao projeto da API, foi conectado depois do último deploy ou ganhou um *Custom Prefix* | Em *Settings → Environment Variables* deve existir `DATABASE_URL`. Se não existir, faça o passo 3 (sem prefixo). Depois, Redeploy |
| `/saude` diz que o servidor não respondeu, que recusou a senha ou que o banco não existe | A `DATABASE_URL` aponta para um banco errado ou apagado | Reconecte o banco na aba Storage e faça Redeploy. O erro completo aparece na aba **Logs** do projeto da API |
| `/saude` diz "sem tabelas" | As migrations não rodaram | Veja o log do build e faça um Redeploy |
| Build falha com "ERRO: não foi possível preparar o banco" | O banco recusou a conexão | Confira as variáveis do Neon; a causa aparece logo acima no log |
| Front-end mostra "Não foi possível conectar à API (endereço)" | O endereço entre parênteses é o que o site está chamando. Se for `http://localhost:3000`, a `VITE_API_URL` não existia no build. Se for outro, ele está errado ou é protegido, ou o site não está em `FRONTEND_URL` | Aperte F12 → Console para ver o erro. Corrija `VITE_API_URL` (projeto do front-end) ou `FRONTEND_URL` (projeto da API) e faça Redeploy do projeto em que a variável está |
| A API pede login da Vercel (teste o endereço numa janela anônima) | Foi usado o endereço de um deploy específico (com código aleatório), que é protegido. Logado na Vercel, você abre normalmente, mas o site não consegue chamar | Use o endereço que aparece em **Domains** |
| Erro 404 ao recarregar uma página do front-end | Root Directory errada | Confirme `frontend` em *Settings → Build and Deployment* |
| Logs da API mostram `ERR_MODULE_NOT_FOUND` | Import sem `.js` em código novo | Rode `npm run typecheck` no back-end: ele mostra o arquivo e a linha |
| Tela diz "Análise feita por regras locais" | `GEMINI_API_KEY` ausente, inválida ou no limite de uso | O aviso na tela diz o motivo; confira a chave no projeto da API |
| Botão do Google não aparece | `VITE_GOOGLE_CLIENT_ID` vazio no build | Preencha no projeto do front-end e faça Redeploy |

---

## Alternativa (caminho da aula): API no Render

A aula de Deploy publicou a API no **Render**. Também funciona com este projeto:

1. Crie o banco em [neon.tech](https://neon.tech) e copie a conexão **direta** (desmarque *Connection pooling*: o host
   **não** deve ter `-pooler`). Formato: `postgresql://usuario:senha@ep-xxxx.sa-east-1.aws.neon.tech/neondb?sslmode=require`
2. No [Render](https://dashboard.render.com): **New → Web Service** → escolha o repositório do trabalho.

| Campo | Valor |
|---|---|
| Name | `projetati-api` (vira parte da URL) |
| Language | Node |
| Branch | a branch com o código |
| **Root Directory** | `backend` |
| **Build Command** | `npm install && npm run db:preparar` (aplica as migrations e, no primeiro deploy, cria os dados de exemplo) |
| **Start Command** | `npm start` |
| Instance Type | Free |

3. **Environment Variables**: `DATABASE_URL` (a conexão do Neon), `JWT_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID` e
   `FRONTEND_URL` (o endereço do front-end).
4. O front-end continua na Vercel (passo 5), com `VITE_API_URL` apontando para `https://SEU-APP.onrender.com`.

A diferença que mais se nota: no plano gratuito do Render, a API "dorme" depois de um tempo sem uso, e o primeiro acesso pode
levar uns 50 segundos. Na Vercel, a espera costuma ser de um ou dois segundos.

---

## Alternativa: publicar na Azure (explicado com calma)

A Azure é a nuvem da Microsoft. Ela faz o mesmo que a Vercel e o Neon, mas com mais opções e, por isso, **mais conceitos**.
Antes de clicar em qualquer coisa, vale entender o vocabulário.

### Conceitos

| Termo | O que é | Comparando com o caminho acima |
|---|---|---|
| **Assinatura** (*Subscription*) | A "conta de cobrança". Todo recurso pertence a uma assinatura | — |
| **Grupo de recursos** (*Resource Group*) | Uma "pasta" que junta os recursos de um projeto. Apagar o grupo apaga tudo dentro dele (útil para não pagar por esquecimento) | — |
| **Região** | Onde ficam os servidores. Para o Brasil: *Brazil South* (São Paulo) | Região do banco no Neon e das funções da Vercel |
| **Plano do App Service** (*App Service Plan*) | A "máquina" que você aluga (CPU/memória). Define o preço | O plano da conta na Vercel (Hobby, Pro) |
| **App Service / Aplicativo Web** | Onde a API Node roda | O projeto da API na Vercel |
| **Static Web Apps** | Hospedagem de sites estáticos (o build do React), publicada via GitHub Actions | O projeto do front-end na Vercel |
| **Azure Database for PostgreSQL – Servidor flexível** | PostgreSQL gerenciado pela Azure | O Neon |
| **Configurações do aplicativo** (*App settings* / *Environment variables*) | As variáveis de ambiente da API | As Environment Variables da Vercel |
| **GitHub Actions** | Automação do GitHub que faz o build e a publicação a cada `git push` | O deploy automático da Vercel a cada `git push` |

Você também pode **misturar**: por exemplo, API na Azure e banco no Neon. Cada parte só precisa da URL da outra.

### Custos (confira sempre as condições atuais nos sites da Microsoft)

- **Azure for Students**: para estudantes com e-mail da instituição, a Microsoft costuma oferecer crédito anual sem exigir cartão de crédito.
- **PostgreSQL – Servidor flexível**: na conta gratuita (contas novas), 12 meses grátis com até 750 horas/mês da instância
  *Burstable B1MS*, 32 GB de armazenamento e 32 GB de backup
  ([documentação](https://learn.microsoft.com/azure/postgresql/flexible-server/how-to-deploy-on-azure-free-account)).
  A tela de criação mostra um "custo estimado" mesmo assim: dentro desses limites ele não é cobrado.
- **App Service**: existe o plano gratuito **F1**, com limite diário de uso de CPU e sem "Always On" (a API também "dorme").
  O plano B1 é pago.
- **Static Web Apps**: existe o plano **Free** para projetos pessoais.
- Dica de segurança financeira: em *Gerenciamento de Custos* (*Cost Management*) → **Orçamentos** (*Budgets*), crie um alerta
  de gasto. Quando terminar o trabalho, apague o **grupo de recursos** inteiro.

### Passo 1: grupo de recursos

Portal da Azure → **Grupos de recursos** → **Criar** → nome `rg-projetati`, região *Brazil South*.

### Passo 2: banco PostgreSQL (servidor flexível)

1. **Criar um recurso** → *Azure Database for PostgreSQL* → **Servidor flexível**.
2. Grupo de recursos `rg-projetati`; tipo de carga de trabalho **Desenvolvimento**; computação **Burstable, B1ms** (a da oferta gratuita).
3. Autenticação: **PostgreSQL** → defina usuário e senha do administrador.
4. Rede: **acesso público** e marque **"Permitir acesso público de qualquer serviço do Azure..."** (para a API, que também está na
   Azure, conseguir conectar). Clique em **adicionar o endereço IP do cliente atual** para o seu computador poder rodar as migrations.
5. Depois de criado, a URL de conexão fica assim (a Azure **exige SSL**, por isso o `sslmode=require`):

```text
postgresql://USUARIO:SENHA@NOME-DO-SERVIDOR.postgres.database.azure.com:5432/postgres?sslmode=require
```

6. Com essa URL no `DATABASE_URL` do `backend/.env`, rode `npm run db:preparar` no seu computador: ele aplica as migrations e
   cria os dados de exemplo (só se o banco estiver vazio). Depois volte o `.env` para o banco local.

### Passo 3: API no App Service

1. **Criar um recurso** → **Aplicativo Web** (*Web App*).
2. Publicar: **Código**; pilha de runtime: **Node 22 LTS**; sistema operacional: **Linux**; região *Brazil South*;
   plano de preços **F1 (gratuito)** ou B1.
3. Depois de criado, abra o aplicativo → **Variáveis de ambiente** (ou *Configuração → Configurações do aplicativo*) e cadastre:
   `DATABASE_URL`, `JWT_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `FRONTEND_URL` e também
   `SCM_DO_BUILD_DURING_DEPLOYMENT` = `true` (faz a Azure rodar o `npm install` durante o deploy, o que dispara o `prisma generate`).
4. **Comando de inicialização** (*Configuração → Configurações gerais → Startup Command*): `npm start`.
   A porta é definida pela própria Azure na variável `PORT`, que o `server.ts` já lê.
5. **Publicar o código**: o jeito mais simples para começar é a extensão **Azure App Service** do VS Code. Clique com o botão direito
   na pasta `backend` → *Deploy to Web App...* → escolha o aplicativo criado.
   Para deploy automático a cada `git push`, use o **Centro de Implantação** (*Deployment Center*) → GitHub. A Azure cria um
   arquivo em `.github/workflows/`. Como a API está na subpasta `backend`, é preciso editar esse arquivo para rodar os comandos
   dentro dela (`working-directory: backend`) e publicar só essa pasta.
6. Teste `https://SEU-APP.azurewebsites.net/`. Se der erro, abra **Fluxo de log** (*Log stream*) no portal para ver a mensagem.

### Passo 4: front-end no Static Web Apps

1. **Criar um recurso** → **Static Web App** → plano **Free** → origem **GitHub** → repositório e branch.
2. Detalhes do build: predefinição **React** (ou *Custom*), **App location** `/frontend`, **Api location** vazio,
   **Output location** `dist`.
3. A Azure grava um workflow do GitHub Actions no seu repositório. **Atenção, o ponto que mais confunde:** as variáveis `VITE_*`
   precisam existir **durante o build no GitHub Actions**. Configurá-las só no portal da Azure não basta. Faça assim:
   - no GitHub: *Settings → Secrets and variables → Actions* → crie os secrets `VITE_API_URL` e `VITE_GOOGLE_CLIENT_ID`;
   - no arquivo do workflow (`.github/workflows/azure-static-web-apps-....yml`), acrescente um bloco `env:` no passo de build:

```yaml
      - name: Build And Deploy
        uses: Azure/static-web-apps-deploy@v1
        with:
          # ...linhas geradas pela Azure...
          app_location: "/frontend"
          output_location: "dist"
        env:
          VITE_API_URL: ${{ secrets.VITE_API_URL }}
          VITE_GOOGLE_CLIENT_ID: ${{ secrets.VITE_GOOGLE_CLIENT_ID }}
```

4. O arquivo `frontend/public/staticwebapp.config.json` já está pronto: faz o F5 nas rotas do React funcionar e **não** redireciona
   os arquivos de `/assets`. Sem essa exclusão, aparece um erro comum: o JavaScript chega como `text/html` e a tela fica em branco.

### Passo 5: ligar tudo

1. No App Service, ajuste `FRONTEND_URL` para a URL do Static Web Apps (ex.: `https://nome-aleatorio.azurestaticapps.net`).
2. No Google Cloud, adicione essa URL nas **Origens JavaScript autorizadas**.

### Erros comuns na Azure

| Sintoma | Causa provável | Solução |
|---|---|---|
| API não conecta no banco | Firewall do PostgreSQL ou falta de `sslmode=require` | Marque "permitir serviços do Azure" e confira a URL |
| "Application Error" ao abrir a API | Falhou ao iniciar | Veja o **Fluxo de log**; confira o comando `npm start` e a versão do Node |
| Front-end chama `localhost:3000` | `VITE_API_URL` não existia no build | Secrets + bloco `env:` no workflow e novo build |
| Tela branca e erro de "MIME type" | Falta o `staticwebapp.config.json` | Confirme que ele está em `frontend/public` |
| API lenta no primeiro acesso | Plano F1 "dorme" | Normal no plano gratuito |
