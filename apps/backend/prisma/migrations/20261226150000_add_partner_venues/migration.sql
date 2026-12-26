-- CreateEnum
CREATE TYPE "venue_type" AS ENUM ('CAFE', 'COWORKING', 'RESTAURANT', 'OTHER');

-- CreateEnum
CREATE TYPE "venue_event_kind" AS ENUM ('SUGGESTED', 'CHOSEN', 'DISCOUNT_SHOWN');

-- CreateEnum
CREATE TYPE "place_status" AS ENUM ('VOTING', 'AGREED', 'DECLINED', 'REPLACED');

-- AlterEnum
ALTER TYPE "message_kind" ADD VALUE 'PLACE';

-- AlterTable
ALTER TABLE "message" ADD COLUMN     "placeId" INTEGER;

-- CreateTable
CREATE TABLE "partner_venue" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "venue_type" NOT NULL,
    "features" TEXT,
    "openingHours" TEXT,
    "website" TEXT,
    "address" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "nearestStop" TEXT,
    "offer" TEXT NOT NULL,
    "conditions" TEXT,
    "monthlyFee" INTEGER,
    "partnerFrom" DATE,
    "partnerUntil" DATE,
    "contactName" TEXT,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "note" TEXT,
    "paused" BOOLEAN NOT NULL DEFAULT false,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partner_venue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_venue_photo" (
    "venueId" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partner_venue_photo_pkey" PRIMARY KEY ("venueId")
);

-- CreateTable
CREATE TABLE "venue_event" (
    "key" TEXT NOT NULL,
    "venueId" TEXT NOT NULL,
    "kind" "venue_event_kind" NOT NULL,
    "kvintetId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "venue_event_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "kvintet_place" (
    "id" SERIAL NOT NULL,
    "kvintetId" UUID NOT NULL,
    "pollId" INTEGER NOT NULL,
    "venueId" TEXT NOT NULL,
    "suggestedBy" TEXT,
    "status" "place_status" NOT NULL DEFAULT 'VOTING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kvintet_place_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kvintet_place_vote" (
    "placeId" INTEGER NOT NULL,
    "kvintetId" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "works" BOOLEAN NOT NULL,

    CONSTRAINT "kvintet_place_vote_pkey" PRIMARY KEY ("placeId","userId")
);

-- CreateTable
CREATE TABLE "venue_tip_hidden" (
    "pollId" INTEGER NOT NULL,
    "hiddenBy" TEXT,

    CONSTRAINT "venue_tip_hidden_pkey" PRIMARY KEY ("pollId")
);

-- CreateIndex
CREATE INDEX "venue_event_venueId_kind_createdAt_idx" ON "venue_event"("venueId", "kind", "createdAt");

-- CreateIndex
CREATE INDEX "kvintet_place_kvintetId_idx" ON "kvintet_place"("kvintetId");

-- CreateIndex
CREATE INDEX "kvintet_place_pollId_idx" ON "kvintet_place"("pollId");

-- CreateIndex
CREATE INDEX "kvintet_place_venueId_idx" ON "kvintet_place"("venueId");

-- CreateIndex
CREATE INDEX "kvintet_place_suggestedBy_idx" ON "kvintet_place"("suggestedBy");

-- CreateIndex
CREATE INDEX "kvintet_place_vote_kvintetId_userId_idx" ON "kvintet_place_vote"("kvintetId", "userId");

-- CreateIndex
CREATE INDEX "venue_tip_hidden_hiddenBy_idx" ON "venue_tip_hidden"("hiddenBy");

-- CreateIndex
CREATE UNIQUE INDEX "message_placeId_key" ON "message"("placeId");

-- AddForeignKey
ALTER TABLE "message" ADD CONSTRAINT "message_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "kvintet_place"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_venue_photo" ADD CONSTRAINT "partner_venue_photo_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "partner_venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_event" ADD CONSTRAINT "venue_event_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "partner_venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_place" ADD CONSTRAINT "kvintet_place_kvintetId_fkey" FOREIGN KEY ("kvintetId") REFERENCES "kvintet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_place" ADD CONSTRAINT "kvintet_place_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "kvintet_poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_place" ADD CONSTRAINT "kvintet_place_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "partner_venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_place" ADD CONSTRAINT "kvintet_place_suggestedBy_fkey" FOREIGN KEY ("suggestedBy") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_place_vote" ADD CONSTRAINT "kvintet_place_vote_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "kvintet_place"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kvintet_place_vote" ADD CONSTRAINT "kvintet_place_vote_kvintetId_userId_fkey" FOREIGN KEY ("kvintetId", "userId") REFERENCES "kvintet_member"("kvintetId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_tip_hidden" ADD CONSTRAINT "venue_tip_hidden_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "kvintet_poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_tip_hidden" ADD CONSTRAINT "venue_tip_hidden_hiddenBy_fkey" FOREIGN KEY ("hiddenBy") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

