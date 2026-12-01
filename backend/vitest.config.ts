import { defineConfig } from 'vitest/config'

// Os testes usam um banco PostgreSQL separado (gestao_ti_test), nunca o de desenvolvimento.
const bancoDeTeste =
  process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/gestao_ti_test'

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: ['./tests/globalSetup.ts'],
    fileParallelism: false, // os arquivos compartilham o mesmo banco de teste
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: {
      DATABASE_URL: bancoDeTeste,
      JWT_KEY: 'chave-somente-para-testes',
      GEMINI_API_KEY: '',
      GEMINI_MODEL: '',
      GOOGLE_CLIENT_ID: '',
      FRONTEND_URL: 'http://localhost:5173',
    },
  },
})
