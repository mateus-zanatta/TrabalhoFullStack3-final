/**
 * Teste E2E (ponta a ponta) do ProjetaTI com Playwright: abre o navegador de verdade,
 * percorre os fluxos principais, registra o que passou/falhou e salva capturas de tela
 * em docs/screenshots (usadas na apresentação).
 *
 * Pré-requisitos: API rodando (porta 3000, banco com o seed) e front-end servido
 * (ex.: `npm run build && npx vite preview --port 4173`).
 * Executar: node e2e/fluxo-completo.cjs   (BASE_URL=http://localhost:4173 por padrão)
 */
const path = require('node:path')
const fs = require('node:fs')
const { chromium, devices } = require('playwright')

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const PASTA = path.join(__dirname, '..', 'docs', 'screenshots')
fs.mkdirSync(PASTA, { recursive: true })

const resultados = []
const errosConsole = []

async function etapa(nome, fn) {
  const inicio = Date.now()
  try {
    await fn()
    resultados.push({ etapa: nome, resultado: 'OK', tempo: `${Date.now() - inicio} ms` })
  } catch (erro) {
    resultados.push({ etapa: nome, resultado: 'FALHOU', tempo: `${Date.now() - inicio} ms`, detalhe: String(erro.message).split('\n')[0] })
  }
}

const foto = (pagina, nome, opcoes = {}) =>
  pagina.screenshot({ path: path.join(PASTA, `${nome}.${opcoes.type === 'jpeg' ? 'jpg' : 'png'}`), ...opcoes })

/** Espera as notificações (toasts) sumirem, para não cobrirem as capturas de tela. */
const esperarToasts = (pagina) =>
  pagina
    .waitForFunction(() => document.querySelectorAll('[data-sonner-toast]').length === 0, null, { timeout: 10000 })
    .catch(() => {})

function monitorar(pagina, rotulo) {
  pagina.on('console', (msg) => msg.type() === 'error' && errosConsole.push(`[${rotulo}] ${msg.text()}`))
  pagina.on('pageerror', (erro) => errosConsole.push(`[${rotulo}] pageerror: ${erro.message}`))
}

async function entrarComo(pagina, botaoDemo) {
  await pagina.goto(`${BASE}/login`)
  await pagina.getByRole('button', { name: botaoDemo, exact: true }).click()
  await pagina.getByRole('button', { name: 'Entrar', exact: true }).click()
}

;(async () => {
  const navegador = await chromium.launch()
  // reducedMotion: simula a preferência "reduzir movimento" (gráficos sem animação). Sem isso,
  // a captura de página inteira redimensiona a tela e pega o Recharts no meio da animação.
  const contexto = await navegador.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    locale: 'pt-BR',
    reducedMotion: 'reduce',
  })
  const pagina = await contexto.newPage()
  monitorar(pagina, 'desktop')

  // ------------------------------------------------------------------ login e dashboard
  await etapa('Tela de login abre com contas de demonstração', async () => {
    await pagina.goto(`${BASE}/login`)
    await pagina.getByRole('heading', { name: 'Entrar' }).waitFor()
    await pagina.waitForTimeout(500)
    await foto(pagina, '01-login', { type: 'jpeg', quality: 85 }) // o degradê fica pesado em PNG
  })

  await etapa('Login inválido mostra mensagem de erro', async () => {
    await pagina.getByLabel('E-mail').fill('admin@projetati.dev')
    await pagina.getByLabel('Senha', { exact: true }).fill('senha-errada')
    await pagina.getByRole('button', { name: 'Entrar', exact: true }).click()
    await pagina.getByText('E-mail ou senha incorretos').first().waitFor()
  })

  await etapa('Login do administrador leva ao dashboard', async () => {
    await entrarComo(pagina, 'Administrador')
    await pagina.getByRole('heading', { name: 'Dashboard gerencial' }).waitFor()
    await pagina.locator('.recharts-surface').first().waitFor()
  })

  await etapa('Dashboard exibe KPIs e gráficos (Recharts)', async () => {
    await pagina.getByText('Entregas por mês').waitFor()
    const graficos = await pagina.locator('.recharts-surface').count()
    if (graficos < 3) throw new Error(`esperava 3 gráficos Recharts, encontrou ${graficos}`)
    await esperarToasts(pagina)
    await pagina.waitForTimeout(2000) // animações dos gráficos (Recharts)
    await foto(pagina, '02-dashboard', { fullPage: true })
  })

  await etapa('Botão "Ver tabela" mostra os dados do gráfico em tabela', async () => {
    await pagina.getByRole('button', { name: 'Ver tabela' }).first().click()
    await pagina.getByRole('columnheader', { name: 'Tarefas concluídas' }).waitFor()
    await pagina.getByRole('button', { name: 'Ver gráfico' }).first().click()
  })

  await etapa('Relatório executivo com IA é gerado', async () => {
    await pagina.getByRole('button', { name: 'Relatório executivo com IA' }).click()
    await pagina.getByText('Relatório executivo da carteira').waitFor()
    await pagina.waitForTimeout(500)
    await foto(pagina, '03-relatorio-ia')
  })

  // ------------------------------------------------------------------ projetos
  await etapa('Lista de projetos com busca', async () => {
    await pagina.getByRole('link', { name: 'Projetos' }).click()
    await pagina.getByRole('heading', { name: 'Projetos', exact: true }).waitFor()
    await pagina.getByText('Implantação de ERP Agrícola').waitFor()
    await foto(pagina, '04-projetos')
    await pagina.getByLabel('Buscar projetos').fill('Agro Sul')
    await pagina.waitForTimeout(1200)
    // conta só os cartões de projeto (o link "Novo projeto" também começa com /projetos/)
    const cartoes = await pagina.locator('main a[href^="/projetos/"]:not([href="/projetos/novo"])').count()
    await pagina.getByLabel('Buscar projetos').fill('') // limpa antes de verificar, para não afetar a próxima etapa
    await pagina.getByText('Sistema de Gestão de Licitações').waitFor()
    if (cartoes !== 2) throw new Error(`busca "Agro Sul" deveria achar 2 projetos, achou ${cartoes}`)
  })

  await etapa('Análise de risco com IA salva o resultado no projeto', async () => {
    await pagina.getByText('Sistema de Gestão de Licitações').click()
    await pagina.getByRole('heading', { name: 'Sistema de Gestão de Licitações' }).waitFor()
    await pagina.getByRole('button', { name: 'Analisar risco' }).click()
    await pagina.getByText('Fatores de risco').waitFor()
    await pagina.waitForTimeout(400)
    await foto(pagina, '05-analise-risco')
  })

  await etapa('IA sugere tarefas e o gerente adiciona as escolhidas', async () => {
    await pagina.getByRole('button', { name: 'Sugerir tarefas com IA' }).click()
    const dialogo = pagina.getByRole('dialog', { name: 'Tarefas sugeridas pela IA' })
    await dialogo.getByRole('checkbox').first().waitFor()
    await dialogo.getByRole('combobox').first().selectOption({ label: 'João Pereira' })
    await dialogo.getByRole('checkbox').last().uncheck()
    await dialogo.locator('.overflow-y-auto').first().evaluate((el) => el.scrollTo(0, 0))
    await esperarToasts(pagina)
    await foto(pagina, '06-sugestoes-ia')
    await dialogo.getByRole('button', { name: /Adicionar \d+ tarefa/ }).click()
    await pagina.getByText(/tarefa\(s\) adicionada\(s\)/).waitFor()
    await esperarToasts(pagina)
    await pagina.getByRole('heading', { name: 'Tarefas', exact: true }).evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await pagina.waitForTimeout(400)
    await foto(pagina, '07-kanban')
  })

  await etapa('Mover tarefa no quadro Kanban atualiza o status', async () => {
    const botao = pagina.getByRole('button', { name: /^Mover ".*" para Em andamento$/ }).first()
    await botao.click()
    await pagina.waitForTimeout(1200)
    const coluna = pagina.locator('h3', { hasText: 'Em andamento' }).first()
    const contador = await coluna.locator('span').last().innerText()
    if (contador.trim() !== '1') throw new Error(`coluna "Em andamento" deveria ter 1 tarefa, tem ${contador}`)
  })

  await etapa('Formulário de projeto valida campos obrigatórios', async () => {
    await pagina.goto(`${BASE}/projetos/novo`)
    await pagina.getByRole('button', { name: 'Cadastrar projeto' }).click()
    await pagina.getByText('Informe o nome').waitFor()
    await pagina.getByText('Selecione o cliente').waitFor()
  })

  await etapa('Cadastro de novo projeto', async () => {
    await pagina.getByLabel('Nome do projeto').fill('Portal de Transparência E2E')
    await pagina.getByLabel('Cliente').selectOption({ label: 'Consórcio Intermunicipal Sul' })
    await pagina.getByLabel('Descrição e escopo').fill('Portal web para publicação de dados de transparência pública do consórcio.')
    await pagina.getByLabel('Tecnologias (separadas por vírgula)').fill('React, Node.js, PostgreSQL')
    await pagina.getByLabel('Orçamento (R$)').fill('65000')
    await pagina.getByLabel('Início').fill('2026-12-01')
    await pagina.getByLabel('Término previsto').fill('2027-04-30')
    await pagina.getByRole('button', { name: 'Cadastrar projeto' }).click()
    await pagina.getByRole('heading', { name: 'Portal de Transparência E2E' }).waitFor()
  })

  // ------------------------------------------------------------------ clientes e equipe
  await etapa('Cadastro de cliente com validação de CNPJ', async () => {
    await pagina.getByRole('link', { name: 'Clientes' }).click()
    await pagina.getByRole('heading', { name: 'Clientes', exact: true }).waitFor()
    await foto(pagina, '08-clientes')
    await pagina.getByRole('button', { name: 'Novo cliente' }).click()
    const dialogo = pagina.getByRole('dialog', { name: 'Novo cliente' })
    await dialogo.getByLabel('Nome / razão social').fill('Empresa Teste E2E')
    await dialogo.getByLabel('CNPJ').fill('123')
    await dialogo.getByRole('button', { name: 'Salvar' }).click()
    await dialogo.getByText('Use o formato 00.000.000/0000-00').waitFor()
    await dialogo.getByLabel('CNPJ').fill('')
    await dialogo.getByRole('button', { name: 'Salvar' }).click()
    await pagina.getByText('Empresa Teste E2E', { exact: true }).waitFor()
  })

  await etapa('Admin altera valor/hora na tela de equipe', async () => {
    await pagina.getByRole('link', { name: 'Equipe' }).click()
    await pagina.getByRole('heading', { name: 'Equipe', exact: true }).waitFor()
    await foto(pagina, '09-equipe')
    await pagina.getByRole('button', { name: 'Editar João Pereira' }).click()
    await pagina.getByLabel('Valor/hora (R$)').fill('100')
    await pagina.getByRole('button', { name: 'Salvar' }).click()
    await pagina.getByText('Usuário atualizado').waitFor()
  })

  await etapa('Tema escuro (Context API) é aplicado e mantido', async () => {
    await pagina.getByRole('button', { name: 'Ativar tema escuro' }).click()
    await pagina.getByRole('link', { name: 'Dashboard' }).click()
    await pagina.locator('.recharts-surface').first().waitFor()
    await esperarToasts(pagina)
    await pagina.waitForTimeout(2000)
    const escuro = await pagina.evaluate(() => document.documentElement.classList.contains('dark'))
    if (!escuro) throw new Error('a classe "dark" não foi aplicada')
    await foto(pagina, '10-dashboard-escuro', { fullPage: true })
    await pagina.reload()
    await pagina.locator('.recharts-surface').first().waitFor()
    const continuaEscuro = await pagina.evaluate(() => document.documentElement.classList.contains('dark'))
    if (!continuaEscuro) throw new Error('o tema não foi mantido após recarregar a página')
    await pagina.getByRole('button', { name: 'Ativar tema claro' }).click()
  })

  // ------------------------------------------------------------------ colaborador
  await etapa('Colaborador entra e vê "Minhas tarefas" (sem dashboard)', async () => {
    await pagina.getByRole('button', { name: 'Sair' }).click()
    await entrarComo(pagina, 'Colaborador')
    await pagina.getByRole('heading', { name: 'Minhas tarefas' }).waitFor()
    await foto(pagina, '11-minhas-tarefas')
    await pagina.goto(`${BASE}/`)
    await pagina.getByRole('heading', { name: 'Minhas tarefas' }).waitFor()
    await pagina.goto(`${BASE}/equipe`)
    await pagina.getByRole('heading', { name: 'Minhas tarefas' }).waitFor()
  })

  await etapa('Colaborador lança horas na própria tarefa', async () => {
    await pagina.locator('main ul li button').first().click()
    await pagina.getByLabel(/Horas trabalhadas/).fill('42')
    await pagina.getByRole('button', { name: 'Salvar' }).click()
    await pagina.getByText('Andamento atualizado').waitFor()
  })

  // ------------------------------------------------------------------ cadastro
  await etapa('Cadastro de usuário valida senha forte e permite login', async () => {
    await pagina.getByRole('button', { name: 'Sair' }).click()
    await pagina.goto(`${BASE}/cadastro`)
    await pagina.getByLabel('Nome completo').fill('Pessoa Teste E2E')
    await pagina.getByLabel('E-mail').fill('pessoa.e2e@projetati.dev')
    await pagina.getByLabel('Senha', { exact: true }).fill('fraca')
    await pagina.getByLabel('Confirme a senha').fill('fraca')
    await pagina.getByRole('button', { name: 'Cadastrar' }).click()
    await pagina.getByText('A senha não atende às regras abaixo').waitFor()
    await pagina.getByLabel('Senha', { exact: true }).fill('Forte@2026')
    await pagina.getByLabel('Confirme a senha').fill('Forte@2026')
    await pagina.getByRole('button', { name: 'Cadastrar' }).click()
    await pagina.getByRole('heading', { name: 'Entrar' }).waitFor()
    await pagina.getByLabel('E-mail').fill('pessoa.e2e@projetati.dev')
    await pagina.getByLabel('Senha', { exact: true }).fill('Forte@2026')
    await pagina.getByRole('button', { name: 'Entrar', exact: true }).click()
    await pagina.getByRole('heading', { name: 'Minhas tarefas' }).waitFor()
  })

  // ------------------------------------------------------------------ sessão expirada
  await etapa('Token expirado no navegador força novo login', async () => {
    await pagina.evaluate(() => {
      const chave = 'projetati-auth'
      const salvo = JSON.parse(localStorage.getItem(chave) ?? sessionStorage.getItem(chave))
      const cabecalho = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
      const corpo = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 60 }))
      salvo.state.usuario.token = `${cabecalho}.${corpo}.assinatura`
      localStorage.setItem(chave, JSON.stringify(salvo))
    })
    await pagina.goto(`${BASE}/projetos`)
    await pagina.getByRole('heading', { name: 'Entrar' }).waitFor()
  })

  // ------------------------------------------------------------------ celular
  await etapa('Layout responsivo no celular', async () => {
    const celular = await navegador.newContext({ ...devices['iPhone 13'], locale: 'pt-BR' })
    const p2 = await celular.newPage()
    monitorar(p2, 'celular')
    await entrarComo(p2, 'Gerente')
    await p2.getByRole('heading', { name: 'Dashboard gerencial' }).waitFor()
    await p2.goto(`${BASE}/projetos`)
    await p2.getByText('Implantação de ERP Agrícola').waitFor()
    const larguraExtra = await p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (larguraExtra > 1) throw new Error(`rolagem horizontal de ${larguraExtra}px no celular`)
    await foto(p2, '12-celular')
    await celular.close()
  })

  await navegador.close()

  console.table(resultados)
  const falhas = resultados.filter((r) => r.resultado !== 'OK')
  console.log(`\n${resultados.length - falhas.length}/${resultados.length} etapas OK`)
  if (falhas.length) console.log('Falhas:', falhas)
  console.log(errosConsole.length ? `Erros no console do navegador:\n${errosConsole.join('\n')}` : 'Nenhum erro no console do navegador.')
  fs.writeFileSync(path.join(__dirname, 'ultimo-resultado.json'), JSON.stringify({ data: new Date().toISOString(), resultados, errosConsole }, null, 2))
  process.exit(falhas.length ? 1 : 0)
})()
