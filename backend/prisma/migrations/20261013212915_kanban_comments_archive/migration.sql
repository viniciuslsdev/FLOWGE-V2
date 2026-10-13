-- AlterTable
ALTER TABLE "cartoes" ADD COLUMN     "arquivado" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "comentarios_cartao" (
    "id" UUID NOT NULL,
    "cartao_id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "texto" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comentarios_cartao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "comentarios_cartao_cartao_id_criado_em_idx" ON "comentarios_cartao"("cartao_id", "criado_em");

-- AddForeignKey
ALTER TABLE "comentarios_cartao" ADD CONSTRAINT "comentarios_cartao_cartao_id_fkey" FOREIGN KEY ("cartao_id") REFERENCES "cartoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios_cartao" ADD CONSTRAINT "comentarios_cartao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
