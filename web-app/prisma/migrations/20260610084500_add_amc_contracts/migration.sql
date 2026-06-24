-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "amcContractId" TEXT;

-- CreateTable
CREATE TABLE "AMCContract" (
    "id" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "vendorName" TEXT NOT NULL,
    "vendorPhone" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "totalServices" INTEGER NOT NULL,
    "usedServices" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AMCContract_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AMCContract_outletId_idx" ON "AMCContract"("outletId");

-- CreateIndex
CREATE INDEX "AMCContract_active_idx" ON "AMCContract"("active");

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_amcContractId_fkey" FOREIGN KEY ("amcContractId") REFERENCES "AMCContract"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AMCContract" ADD CONSTRAINT "AMCContract_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
