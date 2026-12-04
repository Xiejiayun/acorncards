-- Additive upgrade for existing databases created with prisma db push.
-- Back up the database while the app is stopped before applying this once.
-- Fresh databases should continue to use prisma db push instead.
ALTER TABLE "Project" ADD COLUMN "learningProfile" TEXT NOT NULL DEFAULT 'preschool';
