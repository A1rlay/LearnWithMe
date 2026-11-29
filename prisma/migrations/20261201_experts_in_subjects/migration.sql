-- AlterTable
ALTER TABLE "BuddyConnection" ADD COLUMN     "note" TEXT,
ADD COLUMN     "subjectId" TEXT;

-- AlterTable
ALTER TABLE "QMTopic" ADD COLUMN     "createdById" TEXT;

-- AlterTable
ALTER TABLE "SpellRightSet" ADD COLUMN     "createdById" TEXT;

-- AlterTable
ALTER TABLE "SubjectExpert" ADD COLUMN     "about" TEXT,
ADD COLUMN     "acceptingLearners" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "headline" TEXT,
ADD COLUMN     "qualifications" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Topic" ADD COLUMN     "createdById" TEXT;

-- CreateIndex
CREATE INDEX "QMTopic_createdById_idx" ON "QMTopic"("createdById");

-- CreateIndex
CREATE INDEX "SpellRightSet_createdById_idx" ON "SpellRightSet"("createdById");

-- CreateIndex
CREATE INDEX "Topic_createdById_idx" ON "Topic"("createdById");

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QMTopic" ADD CONSTRAINT "QMTopic_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpellRightSet" ADD CONSTRAINT "SpellRightSet_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuddyConnection" ADD CONSTRAINT "BuddyConnection_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Length limits, enforced by the database as well as the forms.
ALTER TABLE "BuddyConnection" ADD CONSTRAINT "BuddyConnection_note_len" CHECK (char_length("note") <= 500);
ALTER TABLE "SubjectExpert" ADD CONSTRAINT "SubjectExpert_headline_len" CHECK (char_length("headline") <= 80);
ALTER TABLE "SubjectExpert" ADD CONSTRAINT "SubjectExpert_about_len" CHECK (char_length("about") <= 1000);

-- Backfill authorship: a subject with exactly one expert credits that expert with its activities.
WITH solo AS (
  SELECT "subjectId", min("userId") AS "userId" FROM "SubjectExpert" GROUP BY "subjectId" HAVING count(*) = 1
)
UPDATE "Topic" t SET "createdById" = solo."userId" FROM solo WHERE t."subjectId" = solo."subjectId" AND t."createdById" IS NULL;
WITH solo AS (
  SELECT "subjectId", min("userId") AS "userId" FROM "SubjectExpert" GROUP BY "subjectId" HAVING count(*) = 1
)
UPDATE "QMTopic" t SET "createdById" = solo."userId" FROM solo WHERE t."subjectId" = solo."subjectId" AND t."createdById" IS NULL;
WITH solo AS (
  SELECT "subjectId", min("userId") AS "userId" FROM "SubjectExpert" GROUP BY "subjectId" HAVING count(*) = 1
)
UPDATE "SpellRightSet" t SET "createdById" = solo."userId" FROM solo WHERE t."subjectId" = solo."subjectId" AND t."createdById" IS NULL;
