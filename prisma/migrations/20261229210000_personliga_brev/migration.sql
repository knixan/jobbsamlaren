-- CreateTable
CREATE TABLE "cover_letter" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,
    "jobId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "accentColor" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cover_letter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cover_letter_jobId_idx" ON "cover_letter"("jobId");

-- CreateIndex
CREATE UNIQUE INDEX "cover_letter_userId_slot_key" ON "cover_letter"("userId", "slot");

-- AddForeignKey
ALTER TABLE "cover_letter" ADD CONSTRAINT "cover_letter_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cover_letter" ADD CONSTRAINT "cover_letter_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;
