-- CreateEnum
CREATE TYPE "poll_status" AS ENUM ('OPEN', 'CLOSED');

-- AlterEnum
ALTER TYPE "message_kind" ADD VALUE 'POLL';

-- AlterTable
ALTER TABLE "message" ADD COLUMN     "pollId" INTEGER;

-- CreateTable
CREATE TABLE "kvintet_poll" (
    "id" SERIAL NOT NULL,
    "kvintetId" UUID NOT NULL,
    "createdBy" TEXT,
    "status" "poll_status" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "chosenStartsAt" TIMESTAMP(3),

    CONSTRAINT "kvintet_poll_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kvintet_poll_option" (
    "id" SERIAL NOT NULL,
    "pollId" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kvintet_poll_option_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kvintet_poll_vote" (
    "optionId" INTEGER NOT NULL,
    "kvintetId" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kvintet_poll_vote_pkey" PRIMARY KEY ("optionId","userId")
);

-- CreateIndex
CREATE INDEX "kvintet_poll_kvintetId_status_idx" ON "kvintet_poll"("kvintetId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "kvintet_poll_option_pollId_startsAt_key" ON "kvintet_poll_option"("pollId", "startsAt");

-- CreateIndex
CREATE INDEX "kvintet_poll_vote_kvintetId_userId_idx" ON "kvintet_poll_vote"("kvintetId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "message_pollId_key" ON "message"("pollId");

-- AddForeignKey
ALTER TABLE "message" ADD CONSTRAINT "message_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "kvintet_poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_poll" ADD CONSTRAINT "kvintet_poll_kvintetId_fkey" FOREIGN KEY ("kvintetId") REFERENCES "kvintet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_poll" ADD CONSTRAINT "kvintet_poll_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_poll_option" ADD CONSTRAINT "kvintet_poll_option_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "kvintet_poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_poll_vote" ADD CONSTRAINT "kvintet_poll_vote_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "kvintet_poll_option"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_poll_vote" ADD CONSTRAINT "kvintet_poll_vote_kvintetId_userId_fkey" FOREIGN KEY ("kvintetId", "userId") REFERENCES "kvintet_member"("kvintetId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

