-- CreateEnum
CREATE TYPE "OutboxChannel" AS ENUM ('sms', 'email', 'push');

-- CreateTable
CREATE TABLE "OutboxMessage" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "channel" "OutboxChannel" NOT NULL,
    "to" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "params" JSONB NOT NULL DEFAULT '{}',
    "text" TEXT NOT NULL,
    "subject" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OutboxMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OutboxMessage_to_createdAt_idx" ON "OutboxMessage"("to", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "OutboxMessage_createdAt_idx" ON "OutboxMessage"("createdAt" DESC);

-- Row Level Security with NO policies (DECISIONS #76): Supabase's auto-generated REST API
-- exposes nothing. Our server connects as the table owner, which RLS doesn't restrict.
ALTER TABLE "OutboxMessage" ENABLE ROW LEVEL SECURITY;

-- Prisma's own bookkeeping table lives in the public schema too. It doesn't exist yet in
-- Prisma's temporary shadow database, hence the check.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    ALTER TABLE public._prisma_migrations ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;
