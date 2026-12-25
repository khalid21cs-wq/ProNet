-- ProNet · check a Supabase project AFTER the migrations ran (DECISIONS #76).
-- Supabase dashboard → SQL Editor → paste → Run. Read-only: the last block rolls back.
-- Expected results are next to each query.

-- 1. Tables without RLS. Expected: no rows.
SELECT relname AS table_without_rls
FROM pg_class
WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p') AND NOT relrowsecurity;

-- 2. Who owns the tables. Expected: one row, owner = prisma.
SELECT tableowner, count(*) AS tables FROM pg_tables WHERE schemaname = 'public' GROUP BY tableowner;

-- 3. RLS policies. Expected: no rows (RLS on, no policies = nobody but the owner/BYPASSRLS gets rows).
SELECT schemaname, tablename, policyname FROM pg_policies WHERE schemaname = 'public';

-- 4. What Supabase's public API role sees. Expected: 0 (or "permission denied", also fine),
--    even though the table has rows after seeding.
BEGIN;
SET LOCAL ROLE anon;
SELECT count(*) AS users_visible_to_anon FROM "User";
ROLLBACK;
