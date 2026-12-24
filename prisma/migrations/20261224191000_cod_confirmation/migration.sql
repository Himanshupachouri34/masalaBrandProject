-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "codAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "codCodeHash" TEXT,
ADD COLUMN     "codConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "codFeePaise" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "paymentMethod" TEXT NOT NULL DEFAULT 'online',
ADD COLUMN     "shippingPaise" INTEGER NOT NULL DEFAULT 0;
