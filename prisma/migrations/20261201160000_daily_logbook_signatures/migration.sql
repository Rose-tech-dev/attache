-- Keep existing weekly notes and approvals. Daily records are added when a
-- student explicitly fills or upgrades a week.
ALTER TABLE "LogbookEntry"
  ADD COLUMN "dailyEntries" JSONB,
  ADD COLUMN "isSubmitted" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "submittedAt" TIMESTAMP(3),
  ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "signedAt" TIMESTAMP(3),
  ADD COLUMN "signatureUserId" TEXT,
  ADD COLUMN "signatureName" TEXT,
  ADD COLUMN "signatureEmail" TEXT,
  ADD COLUMN "signatureImage" TEXT,
  ADD COLUMN "behaviourRating" INTEGER,
  ADD COLUMN "behaviourComment" TEXT,
  ADD COLUMN "contentHash" TEXT,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE UNIQUE INDEX "LogbookEntry_placementId_weekNumber_key" ON "LogbookEntry"("placementId", "weekNumber");
ALTER TABLE "LogbookEntry" ADD CONSTRAINT "LogbookEntry_signatureUserId_fkey"
  FOREIGN KEY ("signatureUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
