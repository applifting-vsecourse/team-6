-- CreateTable
CREATE TABLE "student_verification" (
    "userId" TEXT NOT NULL,
    "emailHash" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_verification_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "student_email_code" (
    "userId" TEXT NOT NULL,
    "emailHash" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "student_email_code_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "student_verification_emailHash_key" ON "student_verification"("emailHash");

-- AddForeignKey
ALTER TABLE "student_verification" ADD CONSTRAINT "student_verification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_email_code" ADD CONSTRAINT "student_email_code_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
