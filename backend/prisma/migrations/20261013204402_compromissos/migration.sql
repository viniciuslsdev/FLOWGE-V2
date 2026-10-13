-- CreateTable
CREATE TABLE "compromissos" (
    "id" UUID NOT NULL,
    "obra_id" UUID NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "data" DATE NOT NULL,
    "hora_inicio" TEXT,
    "hora_fim" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "compromissos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "compromissos_obra_id_data_idx" ON "compromissos"("obra_id", "data");

-- AddForeignKey
ALTER TABLE "compromissos" ADD CONSTRAINT "compromissos_obra_id_fkey" FOREIGN KEY ("obra_id") REFERENCES "obras"("id") ON DELETE CASCADE ON UPDATE CASCADE;
