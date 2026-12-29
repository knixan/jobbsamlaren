-- CreateTable
CREATE TABLE "cv_photo" (
    "userId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cv_photo_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "cv_photo" ADD CONSTRAINT "cv_photo_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
