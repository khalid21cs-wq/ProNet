# Demo setup: what Khalid does by hand

The demo is on **Saturday 26 Dec 2026, evening**. Everything below needs your accounts or passwords, so only you can do it. Do the steps in order. Commands are for **PowerShell**, run from the repo folder unless a step says otherwise.

Never paste a password into a chat, a commit or a file other than the places named here.

> ⚠️ The GitHub repo `khalid21cs-wq/ProNet` is **public**. Our plan assumed private. Nothing secret is committed, but anyone can read the code and the seed data. You can change it in GitHub → Settings → General → Danger Zone → Change visibility. I did not change it.

## Your steps, in order

1. Supabase: run the setup SQL, turn off the Data API, run migrations + seed, check RLS (section 1). About 15 minutes.
2. Vercel: import the repo, add 4 environment variables, deploy, check `syd1`, turn on Deployment Protection (section 2). About 15 minutes.
3. Set the demo password on the three accounts (section 3). About 5 minutes.
4. Rehearse with `docs/DEMO_SCRIPT.md`, then `npm run demo:reset` (section 4).
5. Optional: make the GitHub repo private (see the warning above).

## 1. Supabase: prepare the database (project "ProNet", ref `uklaqmmajenzknlbzzfm`, Sydney)

This project acts as **pronet-test** for the demo (DECISIONS #108). It holds test data only.

1. Make a strong password for the `prisma` database role (32+ letters and digits). Run this in PowerShell and keep the result in your password manager:

   ```powershell
   -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 40 | ForEach-Object {[char]$_})
   ```

2. Supabase dashboard → project **ProNet** → **SQL Editor** → New query.
   - Paste the whole of `server/prisma/sql/supabase-setup.sql`.
   - Replace `SET_A_PASSWORD_HERE` with the password from step 1, **in the editor only**. Don't save it in the file.
   - Click **Run**. It creates the `prisma` role (with BYPASSRLS) and the `citext` and `pg_trgm` extensions.
3. **Turn off the Data API**: Project Settings → **Data API** → switch off "Enable Data API" → Save. Then RLS and the API both keep Supabase's auto-generated REST API closed (#76).
4. Get the two connection strings: the **Connect** button (top of the dashboard) → **Connection string** → Type: URI.
   - **Session pooler** (port **5432**): used for migrations and the seed, from your laptop.
   - **Transaction pooler** (port **6543**): used by Vercel.

   In both strings:
   - Replace the user `postgres.uklaqmmajenzknlbzzfm` with `prisma.uklaqmmajenzknlbzzfm`.
   - Put the password from step 1 in place of `[YOUR-PASSWORD]`.
5. Run the migrations and the seed against Supabase. Use a **new** PowerShell window, so nothing from another session leaks in:

   ```powershell
   cd "C:\Users\Asus\OneDrive\Desktop\Social media Application\ProNet_Design_System\ProNet_Design_System\ProNet\server"
   git pull
   npm ci
   # Session pooler, port 5432:
   $env:DIRECT_URL   = "postgresql://prisma.uklaqmmajenzknlbzzfm:<PASSWORD>@<HOST>.pooler.supabase.com:5432/postgres?sslmode=require"
   $env:DATABASE_URL = "postgresql://prisma.uklaqmmajenzknlbzzfm:<PASSWORD>@<HOST>.pooler.supabase.com:5432/postgres?sslmode=no-verify"
   npx prisma migrate deploy
   npm run db:seed
   ```

   - Variables set in the window win over `server/.env`.
   - The seed prints `Seeding <host>...` first. **Check that it says `pooler.supabase.com`.** If it says `127.0.0.1`, stop (Ctrl+C).
   - Expected: "All migrations have been successfully applied" and "Seed: 1230 rows inserted" (about that; it includes the backup student shatha.balushi).
   - Re-running is safe: it only inserts missing rows.
6. Check the security setup:
   - SQL Editor → paste `server/prisma/sql/supabase-verify.sql` → Run.
   - Expected: no tables without RLS, and 0 policies.
7. Close the PowerShell window, so the password is gone from it.

## 2. Vercel: deploy (Pro plan)

1. vercel.com → **Add New… → Project** → Import Git Repository → `khalid21cs-wq/ProNet`.
   - Framework: **Vite**. It is set in `vercel.json`, so leave Build / Output / Install as they are.
   - Root Directory: `./`.
2. Before you click Deploy, open **Environment Variables** and add these. Tick **Production only**, so preview deployments can't reach this database:

   | Name | Value |
   |---|---|
   | `APP_MODE` | `test` |
   | `DATABASE_URL` | transaction pooler (port **6543**), user `prisma.uklaqmmajenzknlbzzfm`, ending in `?sslmode=no-verify` |
   | `SMS_DRIVER` | `outbox` |
   | `EMAIL_DRIVER` | `outbox` |

   - **Don't add `DIRECT_URL`.** Only the migration tool needs it, and the build doesn't connect to the database (#109).
   - (More variables come with sign-in; see section 3.)
3. Click **Deploy**.
4. Check that the functions really run in Sydney. Replace `<your-domain>` with the deployment's domain:

   ```powershell
   curl.exe -sI https://<your-domain>/api/health | Select-String "x-vercel-id|x-robots-tag"
   curl.exe -s  https://<your-domain>/api/health
   ```

   - `x-vercel-id` looks like `<edge>::syd1::…`. The part just before the id (`syd1`) is where the function ran.
   - The second command should print `"ok":true` and `"db":true`.
   - Also: Project → Settings → Functions → Function Region shows **Sydney (syd1)**.
5. **Deployment Protection**: Project → Settings → Deployment Protection → **Vercel Authentication**: on.
   - To let management in without a Vercel account, open the production deployment → **Share** → create a **Shareable Link** and send them that link.
   - Check in a private browser window that the bare domain asks for a login or needs the link.

## 3. Sign-in for the demo accounts

The three demo accounts are **khalsa.said** (student), **shatha.balushi** (backup student) and **noor.kindi** (recruiter, Northstar). The seed gives them no password. You choose one, and it never goes into git.

1. Pick a demo password: 8+ characters, with a number and an uppercase letter. Keep it in your password manager.
2. In a **new** PowerShell window (same Supabase strings as step 1.5):

   ```powershell
   cd "C:\Users\Asus\OneDrive\Desktop\Social media Application\ProNet_Design_System\ProNet_Design_System\ProNet\server"
   $env:DATABASE_URL  = "postgresql://prisma.uklaqmmajenzknlbzzfm:<PASSWORD>@<HOST>.pooler.supabase.com:5432/postgres?sslmode=no-verify"
   $env:DEMO_PASSWORD = "<the demo password>"
   npm run demo:passwords
   ```

   - It prints the database and the three accounts. Check that it says `pooler.supabase.com` and `REMOTE`, then type `yes`.
   - Expected: "Done: 3 accounts can sign in with DEMO_PASSWORD."
3. Close the window.
4. On the deployed site: sign in as `khalsa.said` with that password. You should land on Home. Settings → Sign out works.

## 4. Rehearse, then reset

1. Rehearse the journey once on the deployed site, following `docs/DEMO_SCRIPT.md`.
2. Put the demo back to its start. In a **new** PowerShell window:

   ```powershell
   cd "C:\Users\Asus\OneDrive\Desktop\Social media Application\ProNet_Design_System\ProNet_Design_System\ProNet\server"
   $env:DATABASE_URL = "postgresql://prisma.uklaqmmajenzknlbzzfm:<PASSWORD>@<HOST>.pooler.supabase.com:5432/postgres?sslmode=no-verify"
   npm run demo:reset
   ```

   - It shows the database (check: `pooler.supabase.com`, `REMOTE`) and each application it will remove.
   - Type `yes`.
   - It removes **only** khalsa.said's and shatha.balushi's applications to "Junior Front-end Developer" (with their answers and history), and recounts that job's applicants. Nothing else changes.
   - Running it again says "Nothing to reset … The demo is ready."
3. Close the window.

If something goes wrong during the demo itself, sign in as **shatha.balushi** instead of khalsa.said: same journey, and she has applied to nothing.
