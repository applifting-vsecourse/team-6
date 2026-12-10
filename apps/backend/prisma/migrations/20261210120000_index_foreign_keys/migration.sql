-- Every foreign key gets an index, so cascading deletes and joins do not scan the table.

-- CreateIndex
CREATE INDEX "kvintet_poll_createdBy_idx" ON "kvintet_poll"("createdBy");

-- CreateIndex
CREATE INDEX "membership_log_snapshotId_idx" ON "membership_log"("snapshotId");

-- CreateIndex
CREATE INDEX "message_authorId_idx" ON "message"("authorId");

-- CreateIndex
CREATE INDEX "profile_cityId_idx" ON "profile"("cityId");

-- CreateIndex
CREATE INDEX "profile_tag_tagId_idx" ON "profile_tag"("tagId");

