BEGIN;

ALTER TABLE "orders"
  ADD COLUMN "checkout_fingerprint" TEXT,
  ADD COLUMN "cod_init_expires_at" TIMESTAMP(3);

CREATE UNIQUE INDEX "orders_buyer_id_idempotency_key_key"
  ON "orders"("buyer_id", "idempotency_key");
DROP INDEX "orders_idempotency_key_key";

CREATE INDEX "orders_status_cod_init_expires_at_idx"
  ON "orders"("status", "cod_init_expires_at");

COMMIT;
