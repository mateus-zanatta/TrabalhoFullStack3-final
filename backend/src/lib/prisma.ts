import { PrismaClient } from '@prisma/client'

// Uma única instância do Prisma para toda a aplicação
// (evita abrir dezenas de conexões com o banco).
export const prisma = new PrismaClient()
