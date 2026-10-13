-- CreateTable
CREATE TABLE "documentos" (
    "id" UUID NOT NULL,
    "obra_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" TEXT,
    "caminho_arquivo" TEXT NOT NULL,
    "nome_original" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "tamanho_bytes" INTEGER NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "documentos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "documentos_obra_id_idx" ON "documentos"("obra_id");

-- AddForeignKey
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_obra_id_fkey" FOREIGN KEY ("obra_id") REFERENCES "obras"("id") ON DELETE CASCADE ON UPDATE CASCADE;
