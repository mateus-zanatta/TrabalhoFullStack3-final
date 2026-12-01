-- CreateEnum
CREATE TYPE "Perfil" AS ENUM ('ADMIN', 'GERENTE', 'COLABORADOR');

-- CreateEnum
CREATE TYPE "StatusProjeto" AS ENUM ('PLANEJAMENTO', 'EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusTarefa" AS ENUM ('A_FAZER', 'EM_ANDAMENTO', 'EM_REVISAO', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "Prioridade" AS ENUM ('BAIXA', 'MEDIA', 'ALTA', 'CRITICA');

-- CreateEnum
CREATE TYPE "Metodologia" AS ENUM ('SCRUM', 'KANBAN', 'CASCATA', 'HIBRIDA');

-- CreateEnum
CREATE TYPE "NivelRisco" AS ENUM ('BAIXO', 'MEDIO', 'ALTO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" VARCHAR(36) NOT NULL,
    "nome" VARCHAR(60) NOT NULL,
    "email" VARCHAR(80) NOT NULL,
    "senha" VARCHAR(60),
    "googleId" VARCHAR(40),
    "foto" TEXT,
    "cargo" VARCHAR(50),
    "perfil" "Perfil" NOT NULL DEFAULT 'COLABORADOR',
    "valorHora" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(80) NOT NULL,
    "cnpj" VARCHAR(18),
    "email" VARCHAR(80),
    "telefone" VARCHAR(20),
    "segmento" VARCHAR(40),
    "cidade" VARCHAR(40),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projetos" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "descricao" TEXT NOT NULL,
    "tecnologias" VARCHAR(200),
    "metodologia" "Metodologia" NOT NULL DEFAULT 'SCRUM',
    "status" "StatusProjeto" NOT NULL DEFAULT 'PLANEJAMENTO',
    "prioridade" "Prioridade" NOT NULL DEFAULT 'MEDIA',
    "orcamento" DECIMAL(12,2) NOT NULL,
    "dataInicio" DATE NOT NULL,
    "dataPrevistaFim" DATE NOT NULL,
    "dataConclusao" DATE,
    "clienteId" INTEGER NOT NULL,
    "gerenteId" VARCHAR(36) NOT NULL,
    "riscoNivel" "NivelRisco",
    "riscoPontuacao" INTEGER,
    "riscoResumo" TEXT,
    "riscoFatores" TEXT[],
    "riscoRecomendacoes" TEXT[],
    "riscoOrigem" VARCHAR(20),
    "riscoAnalisadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projetos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tarefas" (
    "id" SERIAL NOT NULL,
    "titulo" VARCHAR(120) NOT NULL,
    "descricao" TEXT,
    "status" "StatusTarefa" NOT NULL DEFAULT 'A_FAZER',
    "prioridade" "Prioridade" NOT NULL DEFAULT 'MEDIA',
    "horasEstimadas" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "horasTrabalhadas" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dataLimite" DATE,
    "concluidaEm" TIMESTAMP(3),
    "geradaPorIA" BOOLEAN NOT NULL DEFAULT false,
    "projetoId" INTEGER NOT NULL,
    "responsavelId" VARCHAR(36),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tarefas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_googleId_key" ON "usuarios"("googleId");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_cnpj_key" ON "clientes"("cnpj");

-- CreateIndex
CREATE INDEX "projetos_status_idx" ON "projetos"("status");

-- CreateIndex
CREATE INDEX "projetos_clienteId_idx" ON "projetos"("clienteId");

-- CreateIndex
CREATE INDEX "tarefas_projetoId_idx" ON "tarefas"("projetoId");

-- CreateIndex
CREATE INDEX "tarefas_responsavelId_idx" ON "tarefas"("responsavelId");

-- CreateIndex
CREATE INDEX "tarefas_status_idx" ON "tarefas"("status");

-- AddForeignKey
ALTER TABLE "projetos" ADD CONSTRAINT "projetos_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projetos" ADD CONSTRAINT "projetos_gerenteId_fkey" FOREIGN KEY ("gerenteId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefas" ADD CONSTRAINT "tarefas_projetoId_fkey" FOREIGN KEY ("projetoId") REFERENCES "projetos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefas" ADD CONSTRAINT "tarefas_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
