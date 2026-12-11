-- AlterTable
ALTER TABLE "user" ADD COLUMN     "trialEndsAt" TIMESTAMP(3),
ADD COLUMN     "trialInviteId" TEXT;

-- CreateTable
CREATE TABLE "trial_invite" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trial_invite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "trial_invite_code_key" ON "trial_invite"("code");

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_trialInviteId_fkey" FOREIGN KEY ("trialInviteId") REFERENCES "trial_invite"("id") ON DELETE SET NULL ON UPDATE CASCADE;
