-- Proteção contra força bruta por conta: tentativas erradas consecutivas e
-- bloqueio temporário. O bloqueio por IP continua sendo aplicado no app.
ALTER TABLE "usuarios" ADD COLUMN "tentativas_login" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "usuarios" ADD COLUMN "bloqueado_ate" TIMESTAMP(3);
ALTER TABLE "usuarios" ADD COLUMN "token_version" INTEGER NOT NULL DEFAULT 0;
