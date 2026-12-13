-- Libreta compartida, candado anti-crédito, pagos en efectivo, consentimiento y recordatorios.

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CODI', 'CASH');

-- CreateEnum
CREATE TYPE "ChargeOrigin" AS ENUM ('BUSINESS', 'CUSTOMER', 'AUTO');

-- AlterTable
ALTER TABLE "Charge" ADD COLUMN     "origin" "ChargeOrigin" NOT NULL DEFAULT 'BUSINESS';

-- AlterTable: link privado de cada cliente (/c/<token>). Se rellena para los clientes que ya existen.
ALTER TABLE "Customer" ADD COLUMN     "accessToken" TEXT,
ADD COLUMN     "consentAt" TIMESTAMP(3);

UPDATE "Customer"
SET "accessToken" = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
WHERE "accessToken" IS NULL;

ALTER TABLE "Customer" ALTER COLUMN "accessToken" SET NOT NULL;

-- AlterTable: cómo se pagó cada abono. Los que ya estaban pagados entraron por CoDi.
ALTER TABLE "Installment" ADD COLUMN     "method" "PaymentMethod";

UPDATE "Installment" SET "method" = 'CODI' WHERE "status" = 'PAID' AND "method" IS NULL;

-- AlterTable: precio de contado (sin intereses ni recargos: igual al total).
ALTER TABLE "PaymentPlan" ADD COLUMN     "cashPrice" DECIMAL(12,2);

UPDATE "PaymentPlan" SET "cashPrice" = "totalAmount" WHERE "cashPrice" IS NULL;

ALTER TABLE "PaymentPlan" ALTER COLUMN "cashPrice" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Customer_accessToken_key" ON "Customer"("accessToken");
