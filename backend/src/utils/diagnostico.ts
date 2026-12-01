import { Prisma } from '@prisma/client'

/**
 * Explica em português por que a consulta ao banco falhou, para a rota /saude.
 * Não mostra senha nem endereço do banco: o erro completo vai para os logs
 * (na Vercel, aba Logs do projeto da API).
 *
 * Nas consultas, o Prisma 6 costuma lançar PrismaClientInitializationError sem o
 * código (errorCode), então a causa também é reconhecida pelo texto da mensagem.
 */
export function motivoFalhaBanco(erro: unknown): string {
  if (!process.env.DATABASE_URL?.trim()) {
    return 'falta a variável DATABASE_URL (conecte o banco na aba Storage da Vercel e faça Redeploy)'
  }
  if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2021') {
    return 'conectado, mas sem tabelas (as migrations não rodaram: veja o log do build)'
  }

  const codigo = erro instanceof Prisma.PrismaClientInitializationError ? erro.errorCode : undefined
  const texto = erro instanceof Error ? erro.message : String(erro)
  const eh = (codigos: string[], padrao: RegExp) => (codigo !== undefined && codigos.includes(codigo)) || padrao.test(texto)

  if (eh(['P1000'], /authentication failed/i)) {
    return 'o banco recusou o usuário ou a senha da DATABASE_URL'
  }
  if (eh(['P1001', 'P1002'], /can't reach database server|timed out/i)) {
    return 'o servidor do banco não respondeu (confira o endereço na DATABASE_URL)'
  }
  if (eh(['P1003'], /database `[^`]*` does not exist/i)) {
    return 'o banco indicado na DATABASE_URL não existe'
  }
  if (eh(['P1012', 'P1013'], /validation error|must start with the protocol|invalid database string/i)) {
    return 'a DATABASE_URL está num formato inválido'
  }
  return 'sem conexão com o banco (veja o erro completo nos logs da API)'
}
