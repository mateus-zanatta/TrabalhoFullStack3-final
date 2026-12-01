import { execSync } from 'node:child_process'

// Aplica as migrations no banco de teste antes de rodar os testes.
// (migrate deploy não apaga nada: cada arquivo de teste limpa as tabelas que usa)
export default function setup() {
  const url =
    process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/gestao_ti_test'
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  })
}
