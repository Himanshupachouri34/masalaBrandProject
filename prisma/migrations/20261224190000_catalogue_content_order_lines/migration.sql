-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('HING', 'BLEND', 'SINGLE', 'COMBO');

-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "codFeePaise" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "gstPaise" INTEGER,
ADD COLUMN     "isCod" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "shippingPaise" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "subtotalPaise" INTEGER;

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
    "category" "ProductCategory" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "nameEn" TEXT NOT NULL,
    "nameHi" TEXT NOT NULL,
    "shortDescriptionEn" TEXT NOT NULL DEFAULT '',
    "shortDescriptionHi" TEXT NOT NULL DEFAULT '',
    "howToUseEn" TEXT NOT NULL DEFAULT '',
    "howToUseHi" TEXT NOT NULL DEFAULT '',
    "sourcingLineEn" TEXT NOT NULL DEFAULT '',
    "sourcingLineHi" TEXT NOT NULL DEFAULT '',
    "gstRate" INTEGER NOT NULL DEFAULT 5,
    "hsnCode" TEXT NOT NULL DEFAULT '',
    "ingredientsEn" TEXT NOT NULL DEFAULT '',
    "ingredientsHi" TEXT NOT NULL DEFAULT '',
    "nutritionEnergy" TEXT NOT NULL DEFAULT '',
    "nutritionProtein" TEXT NOT NULL DEFAULT '',
    "nutritionCarbohydrate" TEXT NOT NULL DEFAULT '',
    "nutritionSugars" TEXT NOT NULL DEFAULT '',
    "nutritionFat" TEXT NOT NULL DEFAULT '',
    "nutritionSaturatedFat" TEXT NOT NULL DEFAULT '',
    "nutritionSodium" TEXT NOT NULL DEFAULT '',
    "isVeg" BOOLEAN NOT NULL DEFAULT true,
    "manufacturerName" TEXT NOT NULL DEFAULT '',
    "manufacturerAddress" TEXT NOT NULL DEFAULT '',
    "fssaiLicence" TEXT NOT NULL DEFAULT '',
    "allergenNoteEn" TEXT NOT NULL DEFAULT '',
    "allergenNoteHi" TEXT NOT NULL DEFAULT '',
    "labelPhotoUrl" TEXT NOT NULL DEFAULT '',
    "photoUrl" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackSize" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "grams" INTEGER NOT NULL,
    "pricePaise" INTEGER NOT NULL,
    "mrpPaise" INTEGER NOT NULL,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PackSize_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComboItem" (
    "id" TEXT NOT NULL,
    "comboId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "packSizeId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "ComboItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentPage" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
    "titleEn" TEXT NOT NULL,
    "titleHi" TEXT NOT NULL,
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "bodyHi" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT,
    "packSizeId" TEXT,
    "productNameEn" TEXT NOT NULL,
    "productNameHi" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "grams" INTEGER NOT NULL,
    "hsnCode" TEXT NOT NULL DEFAULT '',
    "gstRate" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPricePaise" INTEGER NOT NULL,
    "lineTotalPaise" INTEGER NOT NULL,
    "gstPaise" INTEGER NOT NULL,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");

-- CreateIndex
CREATE INDEX "Product_status_sortOrder_idx" ON "Product"("status", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "PackSize_sku_key" ON "PackSize"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "PackSize_productId_grams_key" ON "PackSize"("productId", "grams");

-- CreateIndex
CREATE INDEX "ComboItem_productId_idx" ON "ComboItem"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "ComboItem_comboId_packSizeId_key" ON "ComboItem"("comboId", "packSizeId");

-- CreateIndex
CREATE UNIQUE INDEX "ContentPage_slug_key" ON "ContentPage"("slug");

-- CreateIndex
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- AddForeignKey
ALTER TABLE "PackSize" ADD CONSTRAINT "PackSize_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComboItem" ADD CONSTRAINT "ComboItem_comboId_fkey" FOREIGN KEY ("comboId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComboItem" ADD CONSTRAINT "ComboItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComboItem" ADD CONSTRAINT "ComboItem_packSizeId_fkey" FOREIGN KEY ("packSizeId") REFERENCES "PackSize"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_packSizeId_fkey" FOREIGN KEY ("packSizeId") REFERENCES "PackSize"("id") ON DELETE SET NULL ON UPDATE CASCADE;
