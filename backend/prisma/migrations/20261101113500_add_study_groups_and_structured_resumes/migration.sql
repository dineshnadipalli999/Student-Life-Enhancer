CREATE TYPE "GroupVisibility" AS ENUM ('PUBLIC', 'PRIVATE');
CREATE TYPE "GroupMembershipRole" AS ENUM ('OWNER', 'MEMBER');
CREATE TYPE "ResourceType" AS ENUM ('VIDEO', 'LESSON', 'QUIZ', 'NOTE', 'DOCUMENT');

ALTER TABLE "Resume"
  ADD COLUMN "name" TEXT NOT NULL DEFAULT 'My Resume',
  ADD COLUMN "template" TEXT NOT NULL DEFAULT 'ats',
  ADD COLUMN "data" JSONB,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TYPE "AssessmentKind" AS ENUM ('EXAM', 'QUIZ', 'ASSIGNMENT', 'ACTIVITY');

CREATE TABLE "StudyGroup" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "subject" TEXT,
  "category" TEXT,
  "objectives" TEXT,
  "imageUrl" TEXT,
  "visibility" "GroupVisibility" NOT NULL DEFAULT 'PUBLIC',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StudyGroup_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "GroupMembership" (
  "id" TEXT NOT NULL,
  "groupId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "role" "GroupMembershipRole" NOT NULL DEFAULT 'MEMBER',
  "approved" BOOLEAN NOT NULL DEFAULT true,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GroupMembership_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "GroupResource" (
  "id" TEXT NOT NULL,
  "groupId" TEXT NOT NULL,
  "creatorId" TEXT NOT NULL,
  "type" "ResourceType" NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "subject" TEXT,
  "content" TEXT,
  "url" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "GroupResource_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "GroupMembership_groupId_userId_key" ON "GroupMembership"("groupId", "userId");
CREATE INDEX "StudyGroup_visibility_subject_idx" ON "StudyGroup"("visibility", "subject");
CREATE INDEX "StudyGroup_ownerId_idx" ON "StudyGroup"("ownerId");
CREATE INDEX "GroupMembership_userId_idx" ON "GroupMembership"("userId");
CREATE INDEX "GroupResource_groupId_type_idx" ON "GroupResource"("groupId", "type");
CREATE INDEX "GroupResource_creatorId_idx" ON "GroupResource"("creatorId");
ALTER TABLE "StudyGroup" ADD CONSTRAINT "StudyGroup_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupMembership" ADD CONSTRAINT "GroupMembership_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "StudyGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupMembership" ADD CONSTRAINT "GroupMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupResource" ADD CONSTRAINT "GroupResource_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "StudyGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupResource" ADD CONSTRAINT "GroupResource_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AcademicRecord" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "topic" TEXT,
  "kind" "AssessmentKind" NOT NULL,
  "score" DOUBLE PRECISION NOT NULL,
  "maxScore" DOUBLE PRECISION NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 1,
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AcademicRecord_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "EducationalVideo" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "subject" TEXT,
  "topic" TEXT,
  "url" TEXT NOT NULL,
  "thumbnailUrl" TEXT,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EducationalVideo_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "VideoProgress" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "videoId" TEXT NOT NULL,
  "completed" BOOLEAN NOT NULL DEFAULT false,
  "completedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VideoProgress_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Quiz" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "subject" TEXT,
  "topic" TEXT,
  "durationMin" INTEGER,
  "instructions" TEXT,
  "questions" JSONB NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "isGlobal" BOOLEAN NOT NULL DEFAULT true,
  "groupId" TEXT,
  "creatorId" TEXT NOT NULL,
  "attemptLimit" INTEGER NOT NULL DEFAULT 1,
  "releaseResults" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Quiz_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "QuizAttempt" (
  "id" TEXT NOT NULL,
  "quizId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "answers" JSONB NOT NULL,
  "score" DOUBLE PRECISION NOT NULL,
  "maxScore" DOUBLE PRECISION NOT NULL,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AcademicRecord_userId_subject_topic_idx" ON "AcademicRecord"("userId","subject","topic");
CREATE INDEX "AcademicRecord_occurredAt_idx" ON "AcademicRecord"("occurredAt");
CREATE INDEX "EducationalVideo_published_subject_topic_idx" ON "EducationalVideo"("published","subject","topic");
CREATE INDEX "EducationalVideo_createdById_idx" ON "EducationalVideo"("createdById");
CREATE UNIQUE INDEX "VideoProgress_userId_videoId_key" ON "VideoProgress"("userId","videoId");
CREATE INDEX "Quiz_published_isGlobal_idx" ON "Quiz"("published","isGlobal");
CREATE INDEX "Quiz_groupId_idx" ON "Quiz"("groupId");
CREATE INDEX "Quiz_creatorId_idx" ON "Quiz"("creatorId");
CREATE UNIQUE INDEX "QuizAttempt_quizId_userId_submittedAt_key" ON "QuizAttempt"("quizId","userId","submittedAt");
CREATE INDEX "QuizAttempt_userId_submittedAt_idx" ON "QuizAttempt"("userId","submittedAt");
ALTER TABLE "AcademicRecord" ADD CONSTRAINT "AcademicRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EducationalVideo" ADD CONSTRAINT "EducationalVideo_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VideoProgress" ADD CONSTRAINT "VideoProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VideoProgress" ADD CONSTRAINT "VideoProgress_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "EducationalVideo"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "StudyGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "Quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
