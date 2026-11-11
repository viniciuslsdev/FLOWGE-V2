-- Quadros passam a pertencer a uma obra. A coluna é opcional para preservar
-- quadros antigos de usuários que ainda não possuem nenhuma obra cadastrada.

ALTER TABLE "quadros" ADD COLUMN "obra_id" UUID;

CREATE INDEX "quadros_obra_id_idx" ON "quadros"("obra_id");

ALTER TABLE "quadros"
  ADD CONSTRAINT "quadros_obra_id_fkey"
  FOREIGN KEY ("obra_id") REFERENCES "obras"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill por nome: tenta casar o nome do quadro com o nome de uma obra do
-- mesmo dono, inclusive quando o quadro tem o prefixo "Obra ".
UPDATE "quadros" AS q
SET "obra_id" = escolhida."obra_id"
FROM (
  SELECT DISTINCT ON (q2."id") q2."id" AS quadro_id, o."id" AS obra_id
  FROM "quadros" AS q2
  JOIN "obras" AS o ON o."dono_id" = q2."dono_id"
  WHERE q2."obra_id" IS NULL
    AND (
      lower(o."nome") = lower(q2."nome")
      OR lower(o."nome") = lower(regexp_replace(q2."nome", '^obra[[:space:]]+', '', 'i'))
      OR lower(q2."nome") LIKE '%' || lower(o."nome") || '%'
      OR lower(o."nome") LIKE '%' || lower(q2."nome") || '%'
    )
  ORDER BY q2."id", o."criado_em" ASC
) AS escolhida
WHERE q."id" = escolhida."quadro_id";

-- Fallback: vincula à obra mais antiga do dono, quando existir.
UPDATE "quadros" AS q
SET "obra_id" = escolhida."obra_id"
FROM (
  SELECT
    q2."id" AS quadro_id,
    (
      SELECT o."id"
      FROM "obras" AS o
      WHERE o."dono_id" = q2."dono_id"
      ORDER BY o."criado_em" ASC
      LIMIT 1
    ) AS obra_id
  FROM "quadros" AS q2
  WHERE q2."obra_id" IS NULL
) AS escolhida
WHERE q."id" = escolhida."quadro_id"
  AND escolhida."obra_id" IS NOT NULL;
