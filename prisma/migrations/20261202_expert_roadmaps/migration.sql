-- AlterTable
ALTER TABLE "Topic" ADD COLUMN     "sectionId" TEXT;

-- AlterTable
ALTER TABLE "QMTopic" ADD COLUMN     "sectionId" TEXT;

-- AlterTable
ALTER TABLE "SpellRightSet" ADD COLUMN     "sectionId" TEXT;

-- CreateTable
CREATE TABLE "Section" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Section_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoadmapStep" (
    "subjectId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sectionId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "stage" TEXT,

    CONSTRAINT "RoadmapStep_pkey" PRIMARY KEY ("subjectId","userId","sectionId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Section_subjectId_name_key" ON "Section"("subjectId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Section_id_subjectId_key" ON "Section"("id", "subjectId");

-- CreateIndex
CREATE INDEX "RoadmapStep_sectionId_subjectId_idx" ON "RoadmapStep"("sectionId", "subjectId");

-- CreateIndex
CREATE INDEX "Topic_sectionId_idx" ON "Topic"("sectionId");

-- CreateIndex
CREATE INDEX "QMTopic_sectionId_idx" ON "QMTopic"("sectionId");

-- CreateIndex
CREATE INDEX "SpellRightSet_sectionId_idx" ON "SpellRightSet"("sectionId");

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapStep" ADD CONSTRAINT "RoadmapStep_subjectId_userId_fkey" FOREIGN KEY ("subjectId", "userId") REFERENCES "SubjectExpert"("subjectId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapStep" ADD CONSTRAINT "RoadmapStep_sectionId_subjectId_fkey" FOREIGN KEY ("sectionId", "subjectId") REFERENCES "Section"("id", "subjectId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QMTopic" ADD CONSTRAINT "QMTopic_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpellRightSet" ADD CONSTRAINT "SpellRightSet_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE SET NULL ON UPDATE CASCADE;

