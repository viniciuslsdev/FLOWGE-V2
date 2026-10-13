-- CreateTable
CREATE TABLE "fornecedores" (
    "id" UUID NOT NULL,
    "obra_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" TEXT,
    "contato" TEXT,
    "email" TEXT,
    "telefone" TEXT,
    "cnpj" VARCHAR(18),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fornecedores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "materiais" (
    "id" UUID NOT NULL,
    "obra_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "unidade" TEXT NOT NULL,
    "quantidade_estoque" DECIMAL(14,3) NOT NULL,
    "quantidade_minima" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "preco_unitario" DECIMAL(14,2),
    "fornecedor_id" UUID,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "materiais_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "fornecedores_obra_id_idx" ON "fornecedores"("obra_id");

-- CreateIndex
CREATE INDEX "materiais_obra_id_idx" ON "materiais"("obra_id");

-- AddForeignKey
ALTER TABLE "fornecedores" ADD CONSTRAINT "fornecedores_obra_id_fkey" FOREIGN KEY ("obra_id") REFERENCES "obras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "materiais" ADD CONSTRAINT "materiais_obra_id_fkey" FOREIGN KEY ("obra_id") REFERENCES "obras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "materiais" ADD CONSTRAINT "materiais_fornecedor_id_fkey" FOREIGN KEY ("fornecedor_id") REFERENCES "fornecedores"("id") ON DELETE SET NULL ON UPDATE CASCADE;
