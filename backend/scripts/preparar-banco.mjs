/**
 * Prepara o banco: roda no build da Vercel ("vercel-build") e pode ser usado no
 * Render ou no seu computador com: npm run db:preparar
 *
 * 1. Aplica as migrations (prisma migrate deploy): cria ou atualiza as tabelas.
 * 2. Roda o seed com --se-vazio: preenche os dados de demonstração só no primeiro
 *    deploy. Nos deploys seguintes o banco já tem dados e o seed não apaga nada.
 *
 * As migrations usam a conexão DIRETA do Neon (DATABASE_URL_UNPOOLED, criada pela
 * integração da Vercel). A conexão com pool (DATABASE_URL, via PgBouncer) é para a
 * API; o Prisma não consegue rodar migrations por ela.
 *
 * Se o banco ainda não foi conectado ao projeto, só avisa e deixa o deploy seguir.
 */
import 'dotenv/config' // no computador, lê o backend/.env (na Vercel não existe .env)
import { execSync } from 'node:child_process'

const urlComPool = process.env.DATABASE_URL?.trim()
const urlDireta = process.env.DATABASE_URL_UNPOOLED?.trim() || urlComPool

if (!urlComPool) {
  console.warn(
    '\n[preparar-banco] AVISO: a variável DATABASE_URL não existe neste projeto.\n' +
      '  As migrations e o seed foram pulados, e a API vai subir sem banco.\n' +
      '  Conecte o banco na aba Storage do projeto na Vercel e faça um Redeploy.\n',
  )
  process.exit(0)
}

function rodar(comando) {
  console.log(`\n[preparar-banco] ${comando}`)
  execSync(comando, { stdio: 'inherit', env: { ...process.env, DATABASE_URL: urlDireta } })
}

try {
  rodar('prisma migrate deploy')
  rodar('tsx prisma/seed.ts --se-vazio')
  console.log('\n[preparar-banco] Banco pronto.\n')
} catch {
  console.error(
    '\n[preparar-banco] ERRO: não foi possível preparar o banco (veja a mensagem acima).\n' +
      '  Confira se DATABASE_URL e DATABASE_URL_UNPOOLED apontam para o banco do Neon.\n',
  )
  process.exit(1)
}
