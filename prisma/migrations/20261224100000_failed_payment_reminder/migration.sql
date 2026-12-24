-- CreateTable
CREATE TABLE "FailedPaymentReminder" (
    "orderId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "messageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "FailedPaymentReminder_pkey" PRIMARY KEY ("orderId")
);
