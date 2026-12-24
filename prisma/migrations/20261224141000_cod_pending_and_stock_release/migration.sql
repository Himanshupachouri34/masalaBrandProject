-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'cod_pending';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "stockReleasedAt" TIMESTAMP(3);
