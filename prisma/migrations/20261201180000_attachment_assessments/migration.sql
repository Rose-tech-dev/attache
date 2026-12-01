CREATE TABLE "AttachmentAssessment" (
  "id" TEXT NOT NULL,
  "placementId" TEXT NOT NULL,
  "assessorType" "AssessorType" NOT NULL,
  "rubricScores" JSONB NOT NULL,
  "totalScore" INTEGER NOT NULL,
  "observations" TEXT,
  "comments" TEXT NOT NULL,
  "assessedOn" TIMESTAMP(3),
  "assessorName" TEXT NOT NULL,
  "assessorEmail" TEXT NOT NULL,
  "submittedById" TEXT,
  "revision" INTEGER NOT NULL DEFAULT 0,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AttachmentAssessment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AttachmentAssessment_placementId_assessorType_key" ON "AttachmentAssessment"("placementId", "assessorType");
CREATE INDEX "AttachmentAssessment_submittedById_idx" ON "AttachmentAssessment"("submittedById");
ALTER TABLE "AttachmentAssessment" ADD CONSTRAINT "AttachmentAssessment_placementId_fkey"
  FOREIGN KEY ("placementId") REFERENCES "Placement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttachmentAssessment" ADD CONSTRAINT "AttachmentAssessment_submittedById_fkey"
  FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
