-- Controle administrativo: permite desativar contas sem excluir o histórico.
ALTER TABLE "usuarios" ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true;
