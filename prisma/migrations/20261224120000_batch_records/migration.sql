-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('DRAFT', 'READY_TO_SELL');

-- CreateEnum
CREATE TYPE "PesticideResult" AS ENUM ('NOT_TESTED', 'WITHIN_LIMITS', 'ABOVE_LIMITS');

-- CreateEnum
CREATE TYPE "EthyleneOxideResult" AS ENUM ('NOT_TESTED', 'NOT_DETECTED', 'DETECTED');

-- CreateTable
CREATE TABLE "Batch" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "productSlug" TEXT NOT NULL,
    "productNameEn" TEXT NOT NULL,
    "productNameHi" TEXT NOT NULL,
    "rawLot" TEXT NOT NULL,
    "supplier" TEXT NOT NULL,
    "originEn" TEXT NOT NULL,
    "originHi" TEXT NOT NULL,
    "grindDate" DATE NOT NULL,
    "packDate" DATE NOT NULL,
    "bestBefore" DATE NOT NULL,
    "pesticideResult" "PesticideResult" NOT NULL DEFAULT 'NOT_TESTED',
    "ethyleneOxideResult" "EthyleneOxideResult" NOT NULL DEFAULT 'NOT_TESTED',
    "reportPdf" BYTEA,
    "reportFileName" TEXT,
    "reportUploadedAt" TIMESTAMP(3),
    "status" "BatchStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Batch_code_key" ON "Batch"("code");

-- CreateIndex
CREATE INDEX "Batch_productSlug_packDate_idx" ON "Batch"("productSlug", "packDate");

-- Hand-written (Prisma doesn't model CHECK constraints): a batch can only be
-- ready to sell once its lab report PDF is stored.
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_ready_needs_report"
    CHECK ("status" <> 'READY_TO_SELL' OR "reportPdf" IS NOT NULL);
