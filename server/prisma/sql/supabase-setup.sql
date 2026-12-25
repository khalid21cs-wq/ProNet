-- ProNet · Supabase setup for the Prisma database role (DECISIONS #76, correction a)
--
-- Run ONCE per project (pronet-test, then pronet-preview), BEFORE the first migration:
--   Supabase dashboard → SQL Editor → New query → paste this file → set the password → Run.
--
-- What it does:
--   Creates a "prisma" login role with BYPASSRLS. Migrations run as this role, so it also OWNS
--   every table. Either one alone is enough for RLS-with-no-policies not to block our server;
--   having both is deliberate.
--   Supabase's own API roles (anon, authenticated) have neither, so they see no rows.
--
-- The password:
--   Type it ONLY in the SQL editor, never in this file, and don't save the query as a snippet.
--   Use 32+ random characters, letters and digits only (no @ : / ? #, they break URLs).
--   Put it in the connection strings in Vercel (and your local server/.env if you ever point it
--   at Supabase). The pooler user name is  prisma.<project-ref>  (e.g. prisma.abcd1234...).
--
-- Safe to re-run: an existing role only gets its password and settings updated.

DO $$
DECLARE
  pw text := 'SET_A_PASSWORD_HERE';   -- ← replace in the SQL editor only
BEGIN
  IF pw = 'SET_A_PASSWORD_HERE' OR length(pw) < 32 OR pw !~ '^[A-Za-z0-9]+$' THEN
    RAISE EXCEPTION 'Set a password of 32+ letters/digits on the "pw" line first.';
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'prisma') THEN
    EXECUTE format('ALTER ROLE prisma WITH LOGIN BYPASSRLS PASSWORD %L', pw);
  ELSE
    EXECUTE format('CREATE ROLE prisma WITH LOGIN BYPASSRLS PASSWORD %L', pw);
  END IF;
END $$;

-- Lets the dashboard (postgres) manage objects the prisma role creates.
GRANT prisma TO postgres;

-- Migrations create tables, types and extensions in public.
GRANT USAGE, CREATE ON SCHEMA public TO prisma;
GRANT CREATE ON DATABASE postgres TO prisma;

-- Extensions our migrations use, created up front by postgres.
CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

-- Anything that already exists in public (normally nothing on a new project).
GRANT ALL ON ALL TABLES IN SCHEMA public TO prisma;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO prisma;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO prisma;

-- Check: one row, prisma, rolbypassrls = true, rolsuper = false.
SELECT rolname, rolcanlogin, rolbypassrls, rolsuper FROM pg_roles WHERE rolname = 'prisma';
