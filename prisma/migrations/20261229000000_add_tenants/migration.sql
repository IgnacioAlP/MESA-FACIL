CREATE TYPE "TenantUserRole" AS ENUM ('ADMIN', 'MANAGER', 'KITCHEN');

CREATE TABLE "tenants" (
  "id" UUID PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "tenant_users" (
  "id" UUID PRIMARY KEY,
  "tenant_id" UUID NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "email" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "role" "TenantUserRole" NOT NULL DEFAULT 'ADMIN',
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("tenant_id", "email")
);

CREATE TABLE "tenant_sessions" (
  "id" UUID PRIMARY KEY,
  "user_id" UUID NOT NULL REFERENCES "tenant_users"("id") ON DELETE CASCADE,
  "token_hash" TEXT NOT NULL UNIQUE,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "tenants" ("id", "name", "slug") VALUES (
  '00000000-0000-4000-8000-000000000001', 'Mesa Fácil Demo', 'mesa-facil'
);

ALTER TABLE "tables" ADD COLUMN "tenant_id" UUID;
ALTER TABLE "categories" ADD COLUMN "tenant_id" UUID;
ALTER TABLE "menu_items" ADD COLUMN "tenant_id" UUID;
ALTER TABLE "orders" ADD COLUMN "tenant_id" UUID;
ALTER TABLE "table_alerts" ADD COLUMN "tenant_id" UUID;

UPDATE "tables" SET "tenant_id" = '00000000-0000-4000-8000-000000000001';
UPDATE "categories" SET "tenant_id" = '00000000-0000-4000-8000-000000000001';
UPDATE "menu_items" SET "tenant_id" = '00000000-0000-4000-8000-000000000001';
UPDATE "orders" SET "tenant_id" = '00000000-0000-4000-8000-000000000001';
UPDATE "table_alerts" SET "tenant_id" = '00000000-0000-4000-8000-000000000001';

ALTER TABLE "tables" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "categories" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "menu_items" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "orders" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "table_alerts" ALTER COLUMN "tenant_id" SET NOT NULL;

DROP INDEX IF EXISTS "tables_number_key";
DROP INDEX IF EXISTS "categories_name_key";
ALTER TABLE "tables" ADD CONSTRAINT "tables_tenant_id_number_key" UNIQUE ("tenant_id", "number");
ALTER TABLE "categories" ADD CONSTRAINT "categories_tenant_id_name_key" UNIQUE ("tenant_id", "name");

ALTER TABLE "tables" ADD CONSTRAINT "tables_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE;
ALTER TABLE "categories" ADD CONSTRAINT "categories_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE;
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE;
ALTER TABLE "orders" ADD CONSTRAINT "orders_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE;
ALTER TABLE "table_alerts" ADD CONSTRAINT "table_alerts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE;
