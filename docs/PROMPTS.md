# IAs utilizadas, prompts e resultados

## 1. Quais IAs foram usadas

| IA | Papel no trabalho | Como foi usada |
|---|---|---|
| **Claude** (Anthropic), pelo **Claude Code** | Construiu a aplicação inteira: back-end, front-end, banco, seed, testes e documentação | Agente de programação: lê arquivos, roda comandos no terminal, executa testes e corrige os próprios erros |
| **Google Gemini** (`@google/genai`) | IA **dentro** da aplicação | Analisa o risco dos projetos, sugere tarefas e escreve o relatório executivo (respostas em JSON com `responseSchema`, como na aula "Consulta com IA") |

A diferença entre as duas é importante para a apresentação:

- O **Claude Code** foi usado como **ferramenta de desenvolvimento**. Ele não é um chat que devolve trechos de código para copiar: ele trabalha no projeto de verdade. Cria os arquivos, instala os pacotes, sobe o PostgreSQL, roda as migrations, executa os testes e, quando algo falha, investiga e corrige.
- O **Gemini** é um **recurso do produto**: o usuário final do ProjetaTI usa a IA sem saber programar.

## 2. Prompts informados ao Claude Code

### Prompt 1 (texto exato)

> enviei os pdfs das aulas, preciso que faça esse trabalho, o tema é gestão empresarial de projetos de TI

**Anexos enviados junto:**

- imagem com o enunciado do trabalho ("Explorar uma (ou duas) Inteligências Artificiais para a construção de Aplicações Full Stack...");
- 5 PDFs das aulas: *Contextos no React*, *Deploy de Projetos*, *Integrando uma API Node.js com IA*, *Dashboards* e *Login Social e OAuth 2.0*.

### Prompt 2 (texto exato)

> continue!

(enviado depois de uma interrupção, para a IA retomar o trabalho de onde parou)

### Observação sobre os prompts

Para construir a aplicação, foram **dois prompts curtos**. O "segredo" não estava no texto do prompt, e sim no **contexto**: os PDFs das aulas
disseram à IA quais tecnologias usar (Express, Prisma, React, Zustand, Recharts, Gemini, Google OAuth, Render, Vercel)
e até os padrões de código do professor (ex.: `responseSchema` no Gemini, rota `auth/google`, `postinstall: prisma generate`).

Se você continuar evoluindo o projeto com a IA, registre aqui os novos prompts:

| Nº | Prompt | Resultado |
|---|---|---|
| 3 | "preciso subir para o vercel" | A IA leu a documentação da Vercel e do Neon e adaptou o back-end para rodar como função serverless (`export default app`, imports com `.js`, build que aplica as migrations e só faz o seed no banco vazio, rota `/saude`). Depois simulou o build da Vercel no computador, rodou a função gerada e escreveu o passo a passo do [DEPLOY.md](DEPLOY.md) |
| 4 | | |

## 3. Como a IA organizou o trabalho

Com base no enunciado e nos PDFs, o Claude Code montou um plano de 9 etapas e foi executando uma a uma:

1. Preparar o ambiente (PostgreSQL local, bancos de desenvolvimento e de teste)
2. Construir o back-end (Express + Prisma + JWT + Google + Gemini)
3. Criar os seeds com dados gerados por IA
4. Escrever os testes automatizados do back-end
5. Construir o front-end (React + Vite + Tailwind + Zustand + Recharts)
6. Testar no navegador (Playwright) e tirar as capturas de tela
7. Escrever a documentação
8. Criar a apresentação
9. Enviar para o GitHub

Decisões que a IA tomou sozinha (e justificou):

- **Tema → domínio**: "gestão empresarial de projetos de TI" virou clientes, projetos, tarefas, equipe, horas, custos e prazos.
- **Versões das bibliotecas**: conferiu no npm as versões atuais e leu os arquivos de tipos das bibliotecas mais novas que os slides
  (`@google/genai` 3.x, `google-auth-library` 11.x) antes de usá-las.
- **Modelo do Gemini**: pesquisou na web e descobriu que o modelo do slide (`gemini-3.6-flash`) tem data de aposentadoria
  e que os modelos novos recusam o parâmetro `temperature`. Por isso deixou o modelo configurável e com alternativas.
- **IA com plano B**: sem chave do Gemini (ou com erro/limite de uso), o sistema não quebra: usa regras locais e avisa o usuário.
- **Salvar ou não a resposta da IA** (pergunta do exercício da aula): a análise de risco é **salva no banco** (não precisa
  consultar a IA a cada exibição, e o gerente pode "Reanalisar"); as sugestões de tarefas **não** são salvas até o gerente aprovar;
  o relatório executivo é gerado **sob demanda** porque os números da carteira mudam o tempo todo.

## 4. Resultados obtidos

| Item | Resultado |
|---|---|
| Back-end | ~2.000 linhas de TypeScript, 26 rotas, 4 tabelas, 3 perfis de acesso |
| Front-end | ~3.800 linhas, 8 telas, dashboard com 6 visualizações e KPIs |
| Dados de exemplo (gerados por IA) | 10 usuários, 8 clientes, 14 projetos, 87 tarefas, com cenários realistas (projetos atrasados, orçamento estourado, entregas por mês) |
| Testes da API | 51 testes automatizados, todos passando |
| Teste no navegador (E2E) | 20 etapas, todas passando, com 12 capturas de tela |
| Problemas encontrados | 12 problemas reais, todos resolvidos (ver [TESTES.md](TESTES.md)) |

O que a IA **não** conseguiu fazer sozinha (precisa de uma pessoa):

- criar as contas e chaves pessoais (Google AI Studio, Google Cloud e Vercel, que cria o banco no Neon);
- testar o Gemini de verdade e o login com Google de ponta a ponta, que dependem dessas chaves;
- clicar em "Deploy" na conta da Vercel: o código está pronto e o build foi simulado, mas a publicação acontece na conta do desenvolvedor (passo a passo no [DEPLOY.md](DEPLOY.md)).

## 5. Prompts que a aplicação envia ao Gemini

Os prompts ficam em [`backend/src/services/prompts.ts`](../backend/src/services/prompts.ts), separados do código de integração
([`iaService.ts`](../backend/src/services/iaService.ts)). Exemplo do prompt de **análise de risco** (os valores entre `${}`
são preenchidos com os dados do projeto):

```text
Você é um gerente de projetos de TI sênior, com experiência em PMBOK e métodos ágeis.
Avalie o RISCO do projeto abaixo considerando prazo, orçamento, andamento das tarefas,
complexidade técnica e prioridade para o cliente.

PROJETO: ${nome}
DESCRIÇÃO: ${descricao}
TECNOLOGIAS: ${tecnologias}
STATUS ATUAL: ${status} | PRIORIDADE: ${prioridade}
PERÍODO: ${inicio} a ${fim} | prazo decorrido: ${percentualPrazo}% | dias restantes: ${diasRestantes}
ORÇAMENTO: ${orcamento} | custo realizado: ${custo} (${percentualOrcamento}% consumido)
TAREFAS: ${total} no total, ${concluidas} concluídas, ${atrasadas} com data limite vencida
...
Regras:
- "pontuacao" vai de 0 (sem risco) a 100 (risco máximo) e deve ser coerente com o "nivel".
- Liste de 3 a 5 fatores de risco concretos, citando os números acima quando fizer sentido.
- Liste de 3 a 5 recomendações práticas para o gerente do projeto.
- Responda em português do Brasil, de forma objetiva.
```

A resposta vem em JSON no formato definido por um `responseSchema` (nível, pontuação, resumo, fatores e recomendações),
como no exemplo da aula. Mesmo assim o código **valida e normaliza** a resposta (limita a pontuação entre 0 e 100,
descarta itens vazios e corrige o nível), porque a resposta de uma IA nunca deve ser usada "às cegas".

## 6. Dados gerados por IA (seed)

Atendendo ao exercício da aula de Dashboards ("utilizando os seeds e uma IA para geração de dados, insira diversos registros"),
o Claude gerou o arquivo [`backend/prisma/seed.ts`](../backend/prisma/seed.ts) com empresas, pessoas e projetos **fictícios**
da região de Pelotas, Rio Grande e Porto Alegre. A IA também **calibrou** os dados. Na primeira versão, metade das tarefas abertas
estava atrasada e nenhuma entrega caía no mês atual, o que deixava o dashboard irreal. A IA percebeu isso olhando os
números e ajustou o seed.
