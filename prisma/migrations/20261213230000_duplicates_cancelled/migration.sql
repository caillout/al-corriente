-- AlterEnum
ALTER TYPE "ChargeStatus" ADD VALUE 'CANCELLED';

-- AlterTable
ALTER TABLE "Charge" ADD COLUMN     "duplicate" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "refundedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Charge_duplicate_refundedAt_idx" ON "Charge"("duplicate", "refundedAt");
