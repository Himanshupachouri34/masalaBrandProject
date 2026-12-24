-- CreateEnum
CREATE TYPE "ClaimKind" AS ENUM ('ORGANIC', 'GI_HATHRAS_HING');

-- CreateTable
CREATE TABLE "ClaimApproval" (
    "id" TEXT NOT NULL,
    "kind" "ClaimKind" NOT NULL,
    "productId" TEXT,
    "reference" TEXT NOT NULL,
    "issuedBy" TEXT NOT NULL,
    "validUntil" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClaimApproval_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClaimApproval_productId_kind_idx" ON "ClaimApproval"("productId", "kind");

-- AddForeignKey
ALTER TABLE "ClaimApproval" ADD CONSTRAINT "ClaimApproval_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
