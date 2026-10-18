/*
  Warnings:

  - You are about to drop the column `arquivado` on the `cartoes` table. All the data in the column will be lost.
  - You are about to drop the column `ordem` on the `cartoes` table. All the data in the column will be lost.
  - You are about to drop the column `prazo` on the `cartoes` table. All the data in the column will be lost.
  - You are about to drop the column `prioridade` on the `cartoes` table. All the data in the column will be lost.
  - You are about to drop the column `cor` on the `colunas` table. All the data in the column will be lost.
  - You are about to drop the column `nome` on the `colunas` table. All the data in the column will be lost.
  - You are about to drop the column `ordem` on the `colunas` table. All the data in the column will be lost.
  - You are about to drop the column `cor` on the `quadros` table. All the data in the column will be lost.
  - You are about to drop the column `descricao` on the `quadros` table. All the data in the column will be lost.
  - You are about to drop the `cartao_responsaveis` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `checklist_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `comentarios_cartao` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `criado_por_id` to the `cartoes` table without a default value. This is not possible if the table is not empty.
  - Added the required column `posicao` to the `cartoes` table without a default value. This is not possible if the table is not empty.
  - Added the required column `posicao` to the `colunas` table without a default value. This is not possible if the table is not empty.
  - Added the required column `titulo` to the `colunas` table without a default value. This is not possible if the table is not empty.
  - Added the required column `atualizado_em` to the `etiquetas` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `cor` on the `etiquetas` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "PapelQuadro" AS ENUM ('ADMIN', 'MEMBRO');

-- CreateEnum
CREATE TYPE "CorEtiqueta" AS ENUM ('VERDE', 'AMARELO', 'LARANJA', 'VERMELHO', 'ROXO', 'AZUL', 'LIMA', 'ROSA', 'CEU', 'CINZA');

-- DropForeignKey
ALTER TABLE "cartao_responsaveis" DROP CONSTRAINT "cartao_responsaveis_cartao_id_fkey";

-- DropForeignKey
ALTER TABLE "cartao_responsaveis" DROP CONSTRAINT "cartao_responsaveis_usuario_id_fkey";

-- DropForeignKey
ALTER TABLE "checklist_items" DROP CONSTRAINT "checklist_items_cartao_id_fkey";

-- DropForeignKey
ALTER TABLE "comentarios_cartao" DROP CONSTRAINT "comentarios_cartao_cartao_id_fkey";

-- DropForeignKey
ALTER TABLE "comentarios_cartao" DROP CONSTRAINT "comentarios_cartao_usuario_id_fkey";

-- DropIndex
DROP INDEX "cartoes_coluna_id_ordem_idx";

-- DropIndex
DROP INDEX "colunas_quadro_id_ordem_idx";

-- AlterTable
ALTER TABLE "cartoes" DROP COLUMN "arquivado",
DROP COLUMN "ordem",
DROP COLUMN "prazo",
DROP COLUMN "prioridade",
ADD COLUMN     "concluido" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "criado_por_id" UUID NOT NULL,
ADD COLUMN     "data_entrega" DATE,
ADD COLUMN     "posicao" DOUBLE PRECISION NOT NULL;

-- AlterTable
ALTER TABLE "colunas" DROP COLUMN "cor",
DROP COLUMN "nome",
DROP COLUMN "ordem",
ADD COLUMN     "posicao" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "titulo" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "etiquetas" ADD COLUMN     "atualizado_em" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "nome" DROP NOT NULL,
DROP COLUMN "cor",
ADD COLUMN     "cor" "CorEtiqueta" NOT NULL;

-- AlterTable
ALTER TABLE "quadros" DROP COLUMN "cor",
DROP COLUMN "descricao",
ADD COLUMN     "favorito" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "fundo" TEXT NOT NULL DEFAULT 'azul-1';

-- DropTable
DROP TABLE "cartao_responsaveis";

-- DropTable
DROP TABLE "checklist_items";

-- DropTable
DROP TABLE "comentarios_cartao";

-- CreateTable
CREATE TABLE "quadro_membros" (
    "quadro_id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "papel" "PapelQuadro" NOT NULL DEFAULT 'MEMBRO',
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quadro_membros_pkey" PRIMARY KEY ("quadro_id","usuario_id")
);

-- CreateTable
CREATE TABLE "cartao_membros" (
    "cartao_id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,

    CONSTRAINT "cartao_membros_pkey" PRIMARY KEY ("cartao_id","usuario_id")
);

-- CreateTable
CREATE TABLE "checklists" (
    "id" UUID NOT NULL,
    "cartao_id" UUID NOT NULL,
    "titulo" TEXT NOT NULL,
    "posicao" DOUBLE PRECISION NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "checklists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_itens" (
    "id" UUID NOT NULL,
    "checklist_id" UUID NOT NULL,
    "texto" TEXT NOT NULL,
    "concluido" BOOLEAN NOT NULL DEFAULT false,
    "posicao" DOUBLE PRECISION NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "checklist_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anexos_cartao" (
    "id" UUID NOT NULL,
    "cartao_id" UUID NOT NULL,
    "caminho_arquivo" TEXT NOT NULL,
    "nome_original" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "anexos_cartao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comentarios" (
    "id" UUID NOT NULL,
    "cartao_id" UUID NOT NULL,
    "autor_id" UUID NOT NULL,
    "texto" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "comentarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quadro_membros_usuario_id_idx" ON "quadro_membros"("usuario_id");

-- CreateIndex
CREATE INDEX "checklists_cartao_id_posicao_idx" ON "checklists"("cartao_id", "posicao");

-- CreateIndex
CREATE INDEX "checklist_itens_checklist_id_posicao_idx" ON "checklist_itens"("checklist_id", "posicao");

-- CreateIndex
CREATE INDEX "anexos_cartao_cartao_id_idx" ON "anexos_cartao"("cartao_id");

-- CreateIndex
CREATE INDEX "comentarios_cartao_id_criado_em_idx" ON "comentarios"("cartao_id", "criado_em");

-- CreateIndex
CREATE INDEX "cartoes_coluna_id_posicao_idx" ON "cartoes"("coluna_id", "posicao");

-- CreateIndex
CREATE INDEX "colunas_quadro_id_posicao_idx" ON "colunas"("quadro_id", "posicao");

-- CreateIndex
CREATE INDEX "etiquetas_quadro_id_idx" ON "etiquetas"("quadro_id");

-- AddForeignKey
ALTER TABLE "quadro_membros" ADD CONSTRAINT "quadro_membros_quadro_id_fkey" FOREIGN KEY ("quadro_id") REFERENCES "quadros"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quadro_membros" ADD CONSTRAINT "quadro_membros_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cartoes" ADD CONSTRAINT "cartoes_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cartao_membros" ADD CONSTRAINT "cartao_membros_cartao_id_fkey" FOREIGN KEY ("cartao_id") REFERENCES "cartoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cartao_membros" ADD CONSTRAINT "cartao_membros_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklists" ADD CONSTRAINT "checklists_cartao_id_fkey" FOREIGN KEY ("cartao_id") REFERENCES "cartoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_itens" ADD CONSTRAINT "checklist_itens_checklist_id_fkey" FOREIGN KEY ("checklist_id") REFERENCES "checklists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anexos_cartao" ADD CONSTRAINT "anexos_cartao_cartao_id_fkey" FOREIGN KEY ("cartao_id") REFERENCES "cartoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_cartao_id_fkey" FOREIGN KEY ("cartao_id") REFERENCES "cartoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
