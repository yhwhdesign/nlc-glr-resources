# Connecting the free Neon database

This turns the site from "saved in your browser" into a real, shared app: real accounts, and courses, progress, notes and certificates saved in the database, the same on every device. It stays on **GitHub Pages** and stays **free**.

**How it works without a server:**
- The website talks to Neon directly through Neon's **Data API**.
- People sign in with **Neon Auth** (Managed Better Auth). Their sign-in token goes with every request.
- **Row-Level Security** rules in `db/schema.sql` decide what each person may see or change. Students only touch their own data; admins manage courses and learners.

Two databases, matching the two sites:

| Git branch | Site | Neon branch |
|---|---|---|
| `main` | Live: `https://yhwhdesign.github.io/nlc-glr-resources/` | `main` |
| `dev` | Dev: `https://yhwhdesign.github.io/nlc-glr-resources/dev/` and your Mac (`npm run dev`) | `dev` |

Each Neon branch has its **own accounts and data**, so testing never touches the live site.

---

## ✅ Already done (2026-12-31, through the Neon connector)

Steps 1–4 below are done. For reference, these are the real values:

| | Neon `main` (live site) | Neon `dev` (dev site + your Mac) |
|---|---|---|
| Project | `nlc-glr-resources` (`muddy-sky-91144279`), AWS US East 2 (Ohio), Postgres 18 | same project |
| Branch id | `br-cold-lab-bolgok8p` | `br-curly-wildflower-boe9kilf` |
| Auth URL | `https://ep-lively-sea-boa78rms.neonauth.c-11.us-east-2.aws.neon.tech/neondb/auth` | `https://ep-icy-hall-bozbrm9g.neonauth.c-11.us-east-2.aws.neon.tech/neondb/auth` |
| Data API URL | `https://ep-lively-sea-boa78rms.apirest.c-11.us-east-2.aws.neon.tech/neondb/rest/v1` | `https://ep-icy-hall-bozbrm9g.apirest.c-11.us-east-2.aws.neon.tech/neondb/rest/v1` |

- Schema + security rules run on `main` (8 tables, RLS on, 17 policies, no anonymous access). `dev` was branched from it, so it has the same tables.
- Trusted domain `https://yhwhdesign.github.io` on both; **Allow Localhost** on. Email + password sign-in on; email verification off for now.
- `.env.local` on the Mac points at `dev`.

**Still to do:** step 5 (GitHub Variables) and step 7 (make yourself an admin).

---

## 1. Create the Neon project (about 2 minutes)
1. Sign in at **console.neon.tech** (free, no card).
2. **New project**. Name: `nlc-glr-resources`; region: the US one closest to Arkansas (e.g. US East); Postgres: the default version.

## 2. Turn on sign-in + the Data API (branch `main`)
1. In the project, make sure branch **main** is selected (top of the page).
2. Open **Data API**. Tick **Use Managed Better Auth** and **Grant public schema access**, then click **Enable Data API**.
3. Copy two addresses into a note:
   - **Data API URL** (on the Data API page). It ends in `/rest/v1`.
   - **Auth URL** (**Auth** page → **Configuration** tab).
4. Still in **Auth** settings, add a **trusted domain**: `https://yhwhdesign.github.io`. Leave **Allow Localhost** on so your Mac can sign in during development.

## 3. Create the tables and security rules (branch `main`)
1. Open **SQL Editor** (branch **main**).
2. Paste the whole of `db/schema.sql` from the repo and click **Run**. It's safe to run again later.

> Run it *after* step 2: the rules use `auth.user_id()`, which appears once the Data API is on.

## 4. Make the `dev` branch
1. **Branches → New branch**. Name it `dev`, created from `main`. It copies the tables.
2. Switch to branch **dev** and repeat **step 2** there: Data API, the two addresses, trusted domain. Each branch has its own addresses.
3. Run `db/schema.sql` on **dev** too (harmless if the tables are already there).

You now have 4 addresses: Auth + Data API for **main**, and Auth + Data API for **dev**.

## 5. Give the addresses to GitHub (so the sites connect)
1. GitHub repo → **Settings → Secrets and variables → Actions → Variables** tab → **New repository variable**, four times:

   | Name | Value |
   |---|---|
   | `NEON_AUTH_URL_PROD` | Auth URL of Neon **main** |
   | `NEON_DATA_API_URL_PROD` | Data API URL of Neon **main** |
   | `NEON_AUTH_URL_DEV` | Auth URL of Neon **dev** |
   | `NEON_DATA_API_URL_DEV` | Data API URL of Neon **dev** |

   They're **Variables, not Secrets**, because these addresses are meant to be public: the browser needs them. Security comes from sign-in + the rules.
2. **Actions → Deploy to GitHub Pages → Run workflow** to rebuild both sites with the database turned on.

## 6. Connect your Mac (dev database)
In the project folder:
```bash
cp .env.example .env.local
```
Open `.env.local` and paste the **dev** Auth URL and Data API URL. Then:
```bash
npm run dev
```
The welcome page now asks for a real password. `.env.local` is never committed.

## 7. Make yourself an admin
New accounts always start as students (so nobody can make themselves an admin). For each database:
1. Create your account on that site: dev at localhost:3000 or the `/dev/` site; live at the live site.
2. Neon Console → that branch → **SQL Editor** → paste `db/make-admin.sql`, put your email in, **Run**.
3. Reload the site. You'll land in **Admin**.

## 8. Fill it with real content
1. **Admin** → sidebar → turn **Demo data off**. (With the database connected, this switch is saved for everyone.)
2. **Courses & videos** → add courses and lessons, or **Import backup** from a file you exported earlier.
3. Publish each course when it's ready.

## 9. Hand it to the client
- Send them the **live** link. They click **Create account**.
- Make them an admin with `db/make-admin.sql` on the **main** branch.
- Anyone else they invite creates an account and shows up under **Admin → Learners**.

---

## What works now, and what still needs a server later

**Works now (free, on GitHub Pages):**
- Real accounts: create account, sign in, sign out.
- Courses and lessons managed in admin; drafts hidden from students.
- Progress, resume, notes, and certificates saved per person.
- Admin: everyone's progress and the access locks.
- The Demo data switch, shared for everyone.

**Later (needs hosting with a server, or another free service):**
- **Certificate emails:** certificates are issued and shown on the site now; emailing them needs a server to send through Resend.
- **Video uploads:** for now, lessons use a link to an `.mp4` file hosted somewhere. Uploading straight into the site (R2) comes later.
- **"Forgot password" screen:** Neon Auth supports reset codes; the screen isn't built yet. An admin can help in the meantime.
- **Email verification:** off for now; turn it on in Neon Auth before a big public launch.

**Things to check while testing:**
- **Sign in on an iPhone (Safari) and reload.** If you get signed out on every reload, tell me: Safari can block sign-in cookies between `github.io` and Neon. The fix then is a custom domain (Phase 8) or a small setting change.
- **Neon's free plan:** 1 GB of storage per project, and the database sleeps after 5 minutes idle. The first click after a quiet spell takes a second longer, which is normal.

## If something goes wrong

| What you see | Likely cause | Fix |
|---|---|---|
| "This website address isn't allowed to sign in yet" | Trusted domain missing | Step 2.4 for that branch |
| "Couldn't reach the database" | Wrong address in GitHub Variables or `.env.local` | Re-copy the addresses (step 2.3) and rebuild (step 5.2) |
| Signed in, but no Admin link | Account is still a student | Step 7 on that branch |
| Admin can't save courses ("Couldn't save…") | `db/schema.sql` not run on that branch, or you're not an admin there | Step 3 / step 7 on that branch |
| Live and dev show different courses | That's expected | Each branch has its own data. Export from dev → Import on live to copy courses over |
