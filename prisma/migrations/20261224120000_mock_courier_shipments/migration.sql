-- CreateTable
CREATE TABLE "MockCourierShipment" (
    "awb" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "toName" TEXT NOT NULL,
    "toPhone" TEXT NOT NULL,
    "toLines" TEXT[],
    "toPincode" TEXT NOT NULL,
    "weightGrams" INTEGER NOT NULL,
    "codAmount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MockCourierShipment_pkey" PRIMARY KEY ("awb")
);

-- CreateIndex
CREATE INDEX "MockCourierShipment_orderNumber_idx" ON "MockCourierShipment"("orderNumber");
