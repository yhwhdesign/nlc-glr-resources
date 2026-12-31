# NLC GLR Resources — Project State

> One living document. It holds the plan, what's done, what's next, and every decision we made.
> **Rule:** update this file at the end of every work session and commit it with the code (it lives in the repo root once the repo exists).

**Last updated:** 2026-12-31
**Current phase:** Phase 1B: the Neon database and real accounts are wired in (still on GitHub Pages, still free). Waiting on Neon setup.
**Next action:** Follow `docs/NEON-SETUP.md` (create the Neon project, run `db/schema.sql`, add 4 GitHub Variables), then test sign-up, admin and courses on the dev site.

---

## Status at a glance

| Area | Status |
|---|---|
| Design concept (7 screens) | ✅ Done |
| Shareable walkthrough video | ✅ Done |
| Interactive demo with sample data | ✅ Done |
| Tech stack, branch plan, data model | ✅ Done |
| Static demo app on GitHub Pages (all 7 designed screens, sample data, browser storage) | ✅ Built and tested locally |
| GitHub repo + Pages (main = live, dev = /dev/) | ✅ Repo pushed; ⬜ confirm Pages is turned on |
| Architecture doc (`docs/ARCHITECTURE.md`) | ✅ Done |
| Repo pushed (`main` + `dev`) | ✅ Done 2026-12-30 |
| Admin **Demo data** switch + course/lesson editor + export/import | ✅ Built (on `dev`) |
| Neon database + real accounts (code) | ✅ Built 2026-12-31: Data API + Neon Auth + RLS, no server needed |
| Neon project set up (`main` + `dev` branches) | ✅ Done 2026-12-31 (project `nlc-glr-resources`, values in `docs/NEON-SETUP.md`); ⬜ GitHub Variables + first admin |
| Server-only features (certificate emails, video uploads, forgot-password screen) | ⬜ Later, with hosting |
| Go-live (Phase 8) | ⬜ After build and testing |

---

## 0. Publish to GitHub (run in Terminal on the Mac)

Unzip `nlc-glr-resources.zip` into `~/Dev/NLC/` so the project is at `~/Dev/NLC/nlc-glr-resources`. Then, one time only:

1. **Install and test locally**
   ```bash
   cd ~/Dev/NLC/nlc-glr-resources
   npm install
   npm run dev          # open http://localhost:3000, then Ctrl+C to stop
   ```
2. **Create the repo and push `main`**
   ```bash
   git init -b main
   git add .
   git commit -m "feat: static demo of NLC GLR Resources for GitHub Pages"
   gh repo create yhwhdesign/nlc-glr-resources --public --source=. --push
   ```
   The repo must be **public** for GitHub Pages on a free GitHub account, so nothing secret or private (real videos, passwords, keys) ever goes in it.
   No `gh`? Create an empty public repo named `nlc-glr-resources` on github.com, then:
   `git remote add origin https://github.com/yhwhdesign/nlc-glr-resources.git && git push -u origin main`
3. **Create and push `dev`**
   ```bash
   git checkout -b dev
   git push -u origin dev
   git checkout main
   ```
4. **Turn on Pages:** repo **Settings → Pages → Build and deployment → Source: GitHub Actions**. Then **Actions → Deploy to GitHub Pages → Run workflow** (or push any change).
5. **Protect `main`:** Settings → Branches → add a rule for `main`: require a pull request and the **CI** check.
6. **Check both sites:**
   - Live: `https://yhwhdesign.github.io/nlc-glr-resources/`
   - Dev: `https://yhwhdesign.github.io/nlc-glr-resources/dev/` (amber "DEV site" strip at the top)

**Day-to-day flow:**
```bash
git checkout dev && git pull
git checkout -b feature/my-change
# …edit, then check it locally…
npm run lint && npm run typecheck && npm run build
git add . && git commit -m "feat: my change"
git push -u origin feature/my-change
# On GitHub: open a PR into dev → merge → the dev site updates
# When dev looks good: open a PR dev → main → merge → the live site updates
```

---

## 1. What we're building

A free video-course site plus an installable app (PWA) for the New Life Church GLR campus.

- Everyone lands on a **sign-in / sign-up gate**. Nothing can be seen without an account.
- Students watch video courses, pick up where they left off, take **notes timestamped to the video**, and get a **certificate emailed** when they finish a course.
- An **admin area** to:
  - upload videos and edit content
  - give or remove course access by clicking a lock icon (paywall-ready, everything free for now)
  - see who started, how far along they are, and who finished
  - send or resend certificates
- The theme spins off newlifechurch.tv (colors, fonts, vibe), with layout ideas from mynuvie.com.
- **One codebase serves both the website and the PWA.**

## 2. Guiding rules

1. **$0 until we need a domain and real hosting.** Every service starts on a free plan. Any step that would cost money gets flagged here first.
2. **GitHub is the source of truth.** Develop locally → PR → check the preview → merge to `main` (production).
3. **Mobile first, fully responsive.** The PWA isn't a separate project.
4. **Paywall-ready data model** from day one, even while everything is free.
5. **Real NLC videos only on the real site.** Stand-in demo media is never published.
6. **Collect as little personal data as possible:** name, email, progress, notes. Nothing else.
7. **Portable code.** Standard Next.js. Anything tied to one host (storage, email) sits behind a small wrapper in `lib/`, so moving to the church's hosting later means changing settings, not rewriting the app (section 17).
8. **Keep this doc current.** Decisions go in the Decision log (section 13) with the date.

## 3. Branches, environments and conventions

**Now (owner's choice, 2026-12-30): GitHub Pages, static demo**

| Git branch | What it is | Live address | Data |
|---|---|---|---|
| `main` | **Live site** | `https://yhwhdesign.github.io/nlc-glr-resources/` | Sample courses; each visitor's progress/notes in their own browser |
| `dev` | **Dev / test site** | `https://yhwhdesign.github.io/nlc-glr-resources/dev/` | Same |
| `feature/*`, `fix/*` | One change at a time | Your Mac (`npm run dev`) | Same |

One workflow (`.github/workflows/pages.yml`) builds both branches on every push and publishes them together, because Pages allows one site per repo. **Database (2026-12-31):** each site talks straight to its own Neon branch through Neon's Data API, with real sign-in (Neon Auth) and Row-Level Security rules (`db/schema.sql`). No password is in the site: the browser only knows two public addresses, set per branch in GitHub Variables (`NEON_*_PROD`, `NEON_*_DEV`). Setup: `docs/NEON-SETUP.md`.

**Later (once there's a server): two live sites, two Neon databases.** The original plan, kept for when hosting arrives:

| Git branch | What it is | Live address (free until we have a domain) | Neon database branch |
|---|---|---|---|
| `dev` | **Dev / test site**: everything is tested here first | `dev-<worker>.<account>.workers.dev` (stable preview URL, updates on every push) | `dev` |
| `main` | **Prod / live site** | `<worker>.<account>.workers.dev` | `main` |
| `feature/*`, `fix/*` | One feature or fix at a time | Your machine (`npm run dev`); also gets its own preview URL when pushed | `dev` |

**Flow:** `feature/x` → PR into `dev` → test on the dev site → PR `dev` → `main` → the live site updates automatically.

**What GitHub Pages can and can't do (updated 2026-12-31):**
- It only serves files, but that's now enough for accounts and data: sign-in goes to Neon Auth and data to Neon's Data API, both protected by sign-in tokens + RLS. No database password is ever in the site.
- It allows one site per repo, so the dev site lives in a `/dev/` folder of the same site.
- On the free plan it requires a public repo.
- Still needs a server later: sending emails (certificates), video uploads, and anything secret. That's the church's host, or the free Cloudflare option in section 17.

**Conventions**
- Branch names: `feature/lesson-notes`, `fix/player-resume`
- Commit messages: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:` + a short description
- Every PR into `main` has:
  - CI green
  - preview checked on a phone and a desktop
  - this doc updated if anything changed
  - no secrets in the code
- Secrets only in `.env.local` (git-ignored) and in Cloudflare / GitHub secret settings. `.env.example` is committed with blank values.

## 4. Accounts and services

| Service | Used for | Plan | Account owner | Status |
|---|---|---|---|---|
| GitHub | Code, PRs, CI | Free | `yhwhdesign` (add church account as owner later) | ✅ Have |
| Cloudflare | Hosting, previews, R2 video storage | Workers Free + R2 free tier | Church email recommended | ⬜ |
| Neon | Postgres database + accounts (Neon Auth) + Data API | Free | Church email recommended | ⬜ Set up per `docs/NEON-SETUP.md` |
| Resend | Certificate and password emails | Free | Church email recommended | ⬜ |
| Domain registrar | Domain (Phase 8 only) | ~$10–15/yr | Church | ⬜ Later |

## 5. Tech stack (free tiers checked 2026-12-12; check again before launch)

| Need | Choice | Free-tier limits | Notes |
|---|---|---|---|
| Framework | **Next.js** (App Router, TypeScript) | Open source | Same framework as Split My Bills |
| Hosting + previews | **Cloudflare Workers** via `@opennextjs/cloudflare` | 100,000 requests/day, 10 ms CPU per request, 3,000 build minutes/month | Cloudflare's newer `vinext` path is in beta; staying on OpenNext |
| Database | **Neon Postgres** | 1 GB storage per project, 100 compute-hours/month, 10 branches, scale-to-zero | Two branches: `main` (prod) and `dev` |
| ORM | **Drizzle ORM** + Neon serverless driver | Open source | Prisma is the fallback |
| Auth | **Better Auth** (email + password; magic link later) | Open source, data in our DB | No per-user fees |
| Video + files | **Cloudflare R2** | 10 GB storage/month, no bandwidth fees | Browser uploads straight to R2 with signed URLs (Workers caps request bodies at 100 MB) |
| Email | **Resend** | 3,000/month, 100/day | Test sender until the domain is verified |
| Certificates | **pdf-lib** | Open source | Emailed and downloadable |
| PWA | Manifest + service worker (**Serwist**) | Open source | Installable on iOS and Android |
| Styling | **Tailwind CSS** | Open source | Tokens in section 8 |
| Testing | **Vitest** (logic) + **Playwright** (click-through tests) | Open source | See section 11 |
| CI | **GitHub Actions** | Free for public repos; monthly minutes for private | Lint, type-check, test |

**Only paid items later:** a domain (~$10–15/year) and maybe Workers Paid ($5/month) if we outgrow the free limits.

## 6. Environment variables (`.env.example`)

```
# Database (Neon) — dev branch URL locally and on the dev site; main branch URL on prod
DATABASE_URL=

# Auth (Better Auth)
BETTER_AUTH_SECRET=          # long random string
BETTER_AUTH_URL=             # e.g. http://localhost:3000 or the workers.dev URL

# Video storage (Cloudflare R2) — S3-style keys are needed to make signed upload URLs
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=nlc-glr-media

# Email (Resend)
RESEND_API_KEY=
EMAIL_FROM=                  # Resend test sender until the domain is verified

# First admins (comma-separated); used by the seed script only
ADMIN_EMAILS=
```

## 7. Folder layout (actual)

```
.github/workflows/  pages.yml (publishes main + dev to Pages), ci.yml (checks PRs)
docs/ARCHITECTURE.md  what each page does and how it talks to the others
src/app/
  welcome/                    the gate (sign in / create account)
  (student)/                  home, course (?c=), lesson (?c=&l=), my-learning, profile
  admin/                      learners (access locks), courses (list/add/export), course (?c= editor), Demo data switch
  layout.tsx, globals.css     fonts, design tokens, environment banner
src/components/               Logo, SiteHeader, SiteFooter, RequireSignIn, ui (cards, progress bar…)
src/lib/data/                 THE data layer: types, sample data, catalog, browser store, functions
public/                       campus.jpg goes here (not added yet)
project-state.md              this doc
```

## 8. Design

- **Design canvas (7 screens):** https://claude.ai/artifact/Tzkp1qTP91pH5RcHSjaRh9
- **Interactive demo (sample data):** https://claude.ai/artifact/U2rwrx4N4jbCN4WnKAhaHr
- **Walkthrough video:** `NLC GLR Resources - design walkthrough.mp4`

**Tokens**
- Colors:
  - charcoal `#23201F`
  - off-white `#F7F7F7`
  - teal `#61A9BC`
  - navy `#0D2E49`
  - light gray `#D1D1D1`
  - dark teal `#2F6F82` (text on light backgrounds)
  - player background `#1B1918`, card `#2D2928`
- Fonts:
  - **Antonio** for headlines: uppercase, tight (stands in for NLC's licensed Knockout 47)
  - **Outfit** for body text (stands in for Brandon Grotesque)
  - **Crimson Text italic**, uppercase, letter-spaced, for small accent lines (NLC's actual accent font)
- Buttons: 6 px radius, uppercase, letter-spaced; **charcoal text on teal** (white on teal fails contrast)
- Cards: 14–18 px radius. Touch targets: at least 44 px.

| Screen | Status |
|---|---|
| Welcome / sign-in gate (campus photo faded behind) | ✅ Designed (needs the real campus photo) |
| Home page | ✅ Designed |
| Mobile / PWA home + full-screen menu | ✅ Designed |
| Student dashboard (My Learning) | ✅ Designed |
| Lesson player + timestamped notes (desktop) | ✅ Designed |
| Lesson player + notes (phone) | ✅ Designed |
| Admin: Learners (locks, progress, certificates) | ✅ Designed |
| Admin: Courses list + course/lesson editor (video by link) | ✅ Built 2026-12-30 (upload to R2 comes in Phase 3) |
| Admin: Site content editor | ⬜ Design during Phase 5 |
| Course detail page | ⬜ Design during Phase 3 |
| Certificate PDF layout | 🟡 Mocked; finalize in Phase 6 |
| Profile / account settings | ⬜ Design during Phase 2 |

## 9. Data model

- **users**: id, name, email (unique), role (`student` | `admin`), created_at
- **courses**: id, slug (unique), title, summary, cover_key, is_published, access_type (`free` | `members`), sort_order, created_at
- **lessons**: id, course_id, title, summary, video_key (R2), duration_sec, sort_order, resources (JSON: name + R2 key)
- **course_access**: user_id + course_id (unique together), granted_by, granted_at. *The admin lock icons toggle this; it becomes the paywall later.*
- **course_enrollments**: user_id + course_id (unique), started_at, completed_at
- **lesson_progress**: user_id + lesson_id (unique), position_sec, watched_pct, completed_at, updated_at
- **notes**: id, user_id, lesson_id, timestamp_sec, body, created_at, updated_at
- **certificates**: id, user_id + course_id (unique), code (unique, short, printed on the PDF so it can be checked), issued_at, pdf_key (R2), last_emailed_at, email_count
- **email_log**: id, user_id, type (`certificate` | `reset` | …), sent_at, status
- **site_content**: key, value (JSON), updated_by, updated_at
- Better Auth adds its own tables: sessions, accounts, verification

**Rules**
- A lesson counts as complete at **90% watched** or when "Mark complete" is pressed.
- A course is complete when all its lessons are complete. That issues the certificate and emails it once; admins can resend.
- Free courses: everyone signed in has access. Members courses: need a `course_access` row.

## 10. Video plan

**Right now (temporary, 2026-12-31):** each lesson's video is either a **link** or an **upload** (switch in the admin lesson form).
- **Links:** `.mp4` and Dropbox share links play in our own player (progress and note times tracked). YouTube, Vimeo and Google Drive links play in that site's player inside the page; students tap "Mark complete" and note times aren't tracked. Drive files must be shared as "Anyone with the link".
- **Uploads:** go to Neon storage, in the public `videos` bucket on each branch (dev and main). The `upload` Neon Function (`functions/upload/`) checks the caller is an admin and returns a one-time upload form (MP4/WebM/MOV, up to 2 GB). Replacing or deleting a lesson's video deletes the old file.
- **Limit:** Neon free plan = 5 GB storage and **5 GB of data out per month for the whole project (shared with the database)**. Heavy watching can use it up and pause the site until next month. The owner agreed this is temporary and will tell the client. **Before launch:** move videos to real hosting (R2/Bunny/Mux, see below) and drop or repoint the upload helper.

Original plan (for launch):

- **Format:** MP4, H.264, AAC audio, 1080p (or 720p for talking-head videos), "fast start" so playback begins before the whole file loads.
- Compress before uploading:
  `ffmpeg -i in.mov -c:v libx264 -crf 23 -preset slow -vf "scale=-2:1080" -c:a aac -b:a 128k -movflags +faststart out.mp4`
- **Size guide:** roughly 0.5–2 GB per hour at those settings (talking-head videos sit at the low end). R2's 10 GB free holds about 5–20 hours of video.
- **Storage keys:** `videos/<course-slug>/<lesson-id>.mp4`, `covers/<course-slug>.jpg`, `certificates/<code>.pdf`
- Admin shows total storage used, with a warning at 8 GB.
- **If we outgrow 10 GB:** R2 costs $0.015 per GB-month beyond that (about $1.50/month for 100 GB extra), or lower the resolution, or use unlisted YouTube for some courses.

## 11. Testing plan

- **Vitest:** progress and completion rules, access checks, certificate creation.
- **Playwright** (runs in CI on PRs): sign up → open a course → play a lesson → add a note → mark complete → certificate shows.
- **Manual device check before each merge to `main`:** iPhone Safari, Android Chrome, desktop Chrome/Edge; installed PWA on one phone.
- **Accessibility:** keyboard navigation, focus rings, captions available, color contrast (tokens already pass).

## 12. Roadmap

Estimates are in evening work sessions. **Total: about 8–12 sessions.**

### Phase 0 — Design and planning ✅
- [x] Design concept (7 screens)
- [x] Walkthrough video
- [x] Interactive demo with sample data
- [x] Stack, branch plan, data model, runbook (this doc)

### Phase 1A — Static demo on GitHub Pages ✅ (built 2026-12-30)
- [x] Next.js 16 static export, Tailwind tokens, self-hosted fonts, header with split menu + hamburger
- [x] Welcome gate (demo sign-in), home, course detail, lesson player with timestamped notes, My Learning, profile, admin learners (working locks), admin courses
- [x] Data layer with sample data + browser storage, made to swap for Neon later
- [x] Pages workflow (main + dev), CI workflow, README, `docs/ARCHITECTURE.md`
- [x] Pushed to GitHub (`main` + `dev`)
- [ ] Pages turned on, both sites checked on a phone and a desktop
- [x] Admin **Demo data** switch: ON = sample content, OFF = empty site filled only from admin (each mode keeps its own saved data)
- [x] Admin course editor: add/edit/reorder/publish courses; add/edit/reorder/delete lessons; lessons can play a pasted .mp4 link
- [x] Export / Import backup of entered courses (the bridge into Neon later)
- [x] Course and lesson pages moved to `/course/?c=` and `/lesson/?c=&l=` so admin-added courses work on Pages

### Phase 1B — Neon database + real accounts, no server (built 2026-12-31)
- [x] `db/schema.sql`: 8 tables, Row-Level Security rules, `is_admin()`; `db/make-admin.sql`
- [x] Neon Auth: create account, sign in, sign out; profile row created on first sign-in (always as student)
- [x] Data layer saves to Neon in live mode (courses, lessons, progress, notes, certificates, access, Demo switch); instant screen updates; red message + reload if a save fails
- [x] Admin Learners shows everyone with an account and their progress
- [x] Pages workflow reads per-branch Neon addresses from GitHub Variables; `.env.local` for the Mac; browser-only fallback when unset
- [x] `docs/NEON-SETUP.md` step-by-step
- [x] Neon project `nlc-glr-resources` created; Data API + Neon Auth on `main`; schema + RLS run; `dev` branched (own auth + Data API); trusted domain added; `.env.local` written on the Mac
- [ ] Owner: add the 4 GitHub Variables, push, make the first admin (`db/make-admin.sql`)
- [ ] Test on the dev site: sign up, make admin, demo off, add a course, student account watches + notes; **sign-in survives a reload on iPhone Safari**
- **Done when:** the dev and live sites each read and write their own Neon branch with real accounts

### Phase 2 — Accounts and the gate (mostly done in 1B)
- [x] Sign up, sign in, sign out (Neon Auth)
- [x] Welcome page built from the design; every other route requires sign-in
- [x] Roles (student/admin) enforced by the database; admins set with `db/make-admin.sql`
- [ ] Forgot password screen (Neon Auth reset codes)
- [ ] Turn on email verification before a public launch
- [ ] Profile page: change name / password
- **Done when:** a new person can sign up on a phone, sign out, reset their password; students can't open `/admin`

### Phase 3 — Courses and video (2 sessions)
- [ ] Admin: create/edit/reorder courses and lessons; publish toggle
- [ ] Video + cover upload straight to R2 (signed URLs), with progress bar
- [ ] Home page + course grid + course detail page
- [ ] Lesson player: plays from R2, resume, next lesson
- **Done when:** an admin uploads a real NLC video, and a student watches it on a phone

### Phase 4 — Progress and notes (1–2 sessions)
- [ ] Save watch position every ~10 seconds and on pause/close
- [ ] Notes: save, edit, delete, jump to the moment; marks on the progress bar
- [ ] Student dashboard (My Learning)
- [ ] Download notes as PDF
- **Done when:** progress and notes are still there after switching from phone to laptop

### Phase 5 — Admin tracking and access (1–2 sessions)
- [ ] Learners table with clickable access locks
- [ ] Progress views by course and by person (started / in progress / completed)
- [ ] Site content editor (headlines and copy)
- **Done when:** an admin can see who is where and lock/unlock a course with one click

### Phase 6 — Certificates (1 session)
- [ ] PDF generated on completion (design from the concept, unique code), stored in R2
- [ ] Emailed via Resend; every send logged
- [ ] Admin send/resend; student download
- **Done when:** finishing a course emails a certificate within a minute; resend works

### Phase 7 — PWA and polish (1–2 sessions)
- [ ] Manifest, icons, service worker, install prompt
- [ ] Empty, loading and error states; 404 page
- [ ] Accessibility and performance pass
- [ ] Pilot: 3–5 real GLR users test it and report problems
- **Done when:** the pilot group finishes a course with no blocking problems

### Phase 8 — Go-live (first spending)
See the launch checklist in section 15.

## 13. Decision log

| Date | Decision | Why |
|---|---|---|
| 2026-12-31 | Cover pictures come from the repo's `assets/` folder (picked in admin); upload-to-Neon kept as a backup | Owner wants covers kept in the repo; the browser can't commit to GitHub safely |
| 2026-12-31 | Course cover pictures uploadable (replace the color tile; color stays as fallback) | Owner has cover art for some courses |
| 2026-12-31 | Lesson video = link **or** upload. Uploads go to Neon storage (public bucket) via a small Neon Function that checks for an admin | Owner wants uploads now; Neon needs no new account. Temporary: 5 GB/month data-out limit, move before launch |
| 2026-12-12 | Theme from newlifechurch.tv; layout ideas from mynuvie.com | Matches the church's brand |
| 2026-12-12 | Centered logo, menu split left/right; hamburger on small screens; no search box; no ticker for now | Owner's direction |
| 2026-12-12 | Sign-in gate in front of everything; campus photo heavily faded behind it | Owner's direction |
| 2026-12-12 | Notes are timestamped and sit beside the video (desktop) or under it in tabs (phone) | Students take notes without leaving the lesson |
| 2026-12-12 | One Next.js codebase for website + PWA | Build both at the same time |
| 2026-12-12 | GitHub flow: feature → `dev` (staging) → `main` (production) | Develop locally, test previews, merge to prod |
| 2026-12-12 | Stack: Next.js on Cloudflare Workers, Neon, Drizzle, Better Auth, R2, Resend | $0 to start; all have free tiers |
| 2026-12-12 | Antonio / Outfit / Crimson Text fonts | Free look-alikes for NLC's licensed fonts |
| ~2026-12-15 | Interactive demo built with sample data; stand-in video is never published | To show people before the real build |
| 2026-12-27 | Lesson complete at 90% watched or "Mark complete"; course complete when all lessons are | Simple, fair rule; easy to change later |
| 2026-12-27 | Videos self-hosted on R2 (YouTube only as an overflow option) | No branding, full control, progress tracking |
| 2026-12-27 | Two live sites until hosting arrives: `dev` branch → dev site + Neon `dev`; `main` → prod site + Neon `main` | Owner wants to test, then push to live, for free |
| 2026-12-27 | Cloudflare Workers (connected to the GitHub repo) instead of GitHub Pages *(superseded on 2026-12-30: Pages for now; Cloudflare stays an option for Phase 1B)* | Pages is static only; can't run sign-in or keep the database password secret; one site per repo |
| 2026-12-27 | Keep the code portable so the repo can be pointed at the church's host later | Owner wants to just point the repo at the host |
| 2026-12-30 | **GitHub Pages for now** (owner's choice): static export, `main` at the root, `dev` under `/dev/` | Free; good for showing the site while hosting is sorted out |
| 2026-12-30 | Demo sign-in + browser storage on Pages; every page goes through `src/lib/data` | Keeps the backend swap to one folder |
| 2026-12-30 | Fonts self-hosted from npm (@fontsource) instead of Google | No outside requests; works on any host |
| 2026-12-30 | Next.js 16, Tailwind 4, Node 24 in CI | Current versions at build time |
| 2026-12-30 | Admin "Demo data" switch; demo and live data kept separately | Owner wants the same site with no demo content, filled in from admin |
| 2026-12-30 | Content entered in admin is saved in the browser until a database exists; Export/Import backup added | No server on Pages; backups protect the work and feed the Neon import |
| 2026-12-30 | Query-string URLs (`/course/?c=`, `/lesson/?c=&l=`) | Pages can't serve pages created after the build; tidy URLs can return on real hosting |
| 2026-12-30 | Lessons accept a direct .mp4 link for now | Real videos without uploads; R2 uploads come with the backend |
| 2026-12-31 | **Neon connected from the browser** (Data API + Managed Better Auth + Row-Level Security), staying on GitHub Pages | Owner wants a working app for the client now, free; no server needed for accounts and data |
| 2026-12-31 | Two Neon branches (`main` → live, `dev` → dev + local), each with its own accounts; addresses in GitHub Variables | Test without touching live data |
| 2026-12-31 | New accounts are always students; admins promoted with SQL (`db/make-admin.sql`) | Nobody can make themselves an admin |
| 2026-12-31 | Notes are private even from admins | Personal reflections stay personal |
| 2026-12-31 | Browser-only mode kept as a fallback when Neon addresses aren't set | Local work without setup; nothing breaks if Variables are missing |

## 14. Open questions

**Settled 2026-12-30**
- Repo: `yhwhdesign/nlc-glr-resources`, public (GitHub Pages on a free account requires it)

**Needed now (Neon setup)**
- Which email owns the Neon account (church-controlled recommended; you can be added as a member)
- Where the real lesson videos will live for now (lessons need a direct .mp4 link until uploads exist)

**Needed by Phase 2–3**
- Who are the admins besides you?
- Will anyone under 13 use it? (This affects sign-up rules and what we can collect.)
- The real campus photo for the welcome page
- First course list: titles, order, lessons, and rough video lengths

**Ask before anyone buys hosting**
- What kind of hosting will the church provide? It must be able to run a **Node.js / Next.js app**. Basic shared "cPanel / PHP" web hosting can't, and we may not need paid hosting at all (section 17).

**Needed by Phase 6–8**
- Certificate wording, who signs it, and a signature image
- What does "GLR" stand for? (useful in the copy)
- Privacy / terms text, and the support contact people should email
- Domain name ideas

## 15. Go-live checklist (Phase 8)

**Before**
- [ ] Pilot finished; no open blocking problems
- [ ] Real content uploaded: courses, videos, covers, campus photo
- [ ] Admin accounts set up for every admin
- [ ] Database backup taken (`pg_dump` of the Neon `main` branch)
- [ ] Free-tier usage checked (Workers requests, R2 storage, Resend sends)

**Domain** (first spending)
- [ ] Buy the domain and add it to Cloudflare
- [ ] Point it at the Worker (custom domain); HTTPS is automatic
- [ ] Update `BETTER_AUTH_URL` to the domain
- [ ] Verify the domain in Resend; set `EMAIL_FROM` to an address on it

**Launch**
- [ ] Merge `dev` → `main`; confirm the production deploy
- [ ] Smoke test on production: sign up, watch, note, complete, certificate email
- [ ] Announce to GLR (QR code to the site + "Add to Home Screen" steps)

**If something breaks**
- Roll back to the previous version in Cloudflare (Workers → Deployments, or `wrangler rollback`)
- Restore data from the backup if needed
- Note what happened in the session log

## 16. Free-tier watch-outs

- **Neon video uploads (temporary):** 5 GB storage and 5 GB data out per month per project, shared with the database. If video watching uses it up, the whole site (database too) pauses until the next month. Check usage on the Neon project page. Move videos off Neon before launch.
- **Workers 10 ms CPU per request (free):** page rendering and PDF generation could hit it. Options: cache more pages, generate PDFs in a background step, or move to Workers Paid ($5/month).
- **R2 holds 10 GB free:** compress videos (section 10); the admin page shows usage.
- **Resend sends 100 emails a day free:** fine for certificates; queue them if a big group finishes at once.
- **Neon 1 GB + scale-to-zero:** the first request after being idle is slightly slower. Fine for now.
- **No domain yet:** the site runs at `*.workers.dev`, and email comes from Resend's test sender (which may land in spam) until the domain is verified. Fine for pilot users who are told to expect it.

## 17. Moving to permanent hosting ("point the repo at the host")

**Updated 2026-12-31 for how the site is actually built now.** The site is a **static export**: `npm run build` makes plain HTML/CSS/JS files in `out/`. Accounts, data, videos and pictures live on Neon, which the browser talks to directly. So **any host that serves files works**: Netlify, Cloudflare Pages, Vercel, Render static sites, GitHub Pages with a custom domain, or even basic shared hosting (upload `out/`). No Node server is needed.

**What to give the host** (production = branch `main`):

| Setting | Value |
|---|---|
| Build command | `npm ci && npm run build` |
| Output folder | `out` |
| Node version | 24 |
| `NEXT_PUBLIC_NEON_AUTH_URL` | `https://ep-lively-sea-boa78rms.neonauth.c-11.us-east-2.aws.neon.tech/neondb/auth` |
| `NEXT_PUBLIC_NEON_DATA_API_URL` | `https://ep-lively-sea-boa78rms.apirest.c-11.us-east-2.aws.neon.tech/neondb/rest/v1` |
| `NEXT_PUBLIC_UPLOAD_URL` | `https://br-cold-lab-bolgok8p-upload.compute.c-11.us-east-2.aws.neon.tech/` |
| `SITE_ENV` | `prod` |
| `BASE_PATH` | leave **empty** (site at the domain root; only GitHub Pages needs `/nlc-glr-resources`) |

None of these are secrets (they end up in the browser anyway). For a staging copy, build `dev` with the dev values from section 6 and `SITE_ENV=dev`.

**Steps:**
1. Connect the GitHub repo to the host (or, for plain shared hosting, run the build on the Mac with the values above and upload `out/`).
2. Point the domain's DNS at the host and turn on HTTPS.
3. **Tell Neon about the domain** (Claude can do 3a and 3b through the Neon connection):
   - a. Neon Auth trusted domain on branch `main`: add `https://<domain>` (sign-in is refused from unknown sites).
   - b. Upload helper on `main`: add `https://<domain>` to `ALLOWED_ORIGINS` (a settings-only redeploy).
4. Smoke test: create an account, make it admin (`db/make-admin.sql`), add a course with a cover and a lesson video, watch as a student, check progress saves after reload.
5. Optional: keep GitHub Pages as the staging site, or turn it off (repo Settings → Pages).

**Before real launch (not needed to move hosts):**
- **Video storage:** Neon's free plan allows 5 GB of data out per month for the whole project, shared with the database. Real use will need either Neon's paid plan or videos moved to a video/file host (Cloudflare R2, Bunny, Mux). Only `src/lib/upload.ts` and `functions/upload/` change.
- **Certificate emails** and **forgot password** need a small server function (can also be a Neon Function).
- Tidy URLs (`/courses/foundations/` instead of `?c=`) are possible on hosts that support rewrites; optional.

**Content:** the live database starts empty. Courses typed on the dev site can be copied with Admin → Courses → **Export backup** (dev site) → **Import backup** (live site). Videos/covers uploaded on dev keep working (they live in the dev branch's storage) but should be re-uploaded on the live site before launch so the live site doesn't depend on dev.

## 18. Session log

### 2026-12-12 — Session 1: design concept
- Pulled NLC's real colors and fonts from newlifechurch.tv; layout ideas from mynuvie.com.
- Designed 7 screens: welcome gate, home, mobile home + menu, student dashboard, lesson player with notes (desktop + phone), admin learners.
- Made a 74-second walkthrough video to share.
- Chose the stack and the branch/environment plan; started this doc.

### ~2026-12-15 — Interactive demo
- Built a clickable demo with sample data to show people as if it were live (link in section 8).

### 2026-12-27 — Planning wrap-up
- Design approved ("perfect"). Doc finalized for the build kickoff: runbook, accounts, env vars, folder layout, completion rules, video plan, testing plan, go-live checklist.
- Owner asked for a dev branch and a prod branch on GitHub Pages + Neon until hosting is ready. GitHub Pages can't run the app's server side, so it's set up as two free Cloudflare sites from the same repo (`dev` and `main`), each with its own Neon branch, plus a plan for pointing the repo at real hosting later (section 17).
- **Next:** Build Session 1 on 2026-12-28 evening.

### 2026-12-30 — Build Session 1: static demo for GitHub Pages
- Owner chose GitHub Pages for now. Built the app as a static export: every designed screen works with sample data, and progress, notes, access and certificates are saved in the browser.
- Tested in a browser at desktop and phone sizes: the gate redirect, sign-in, resume, notes with marks on the progress bar, mark complete, the dashboard, admin locks, admin blocked for students. Fixed the phone menu not covering the screen.
- Added the Pages workflow (`main` at the root, `dev` at `/dev/`), the CI workflow, README, `.env.example`, and `docs/ARCHITECTURE.md` (page-by-page map).
- Delivered as `nlc-glr-resources.zip` (for `~/Dev/NLC/`); owner pushes it from Terminal (section 0).
- **Next:** push, turn on Pages, check both sites. Then decide on hosting so Phase 1B (Neon + real sign-in) can start.

### 2026-12-30 — Session 2: Demo data switch + course editor
- Repo pushed by owner (`main` + `dev`).
- Added a **Demo data** switch to the admin sidebar. Off = the same site with no sample content; courses come only from admin.
- Built **Admin → Courses & videos** (add, reorder, publish badge, export/import backup) and **Edit course** (details, cover color, publish, lessons with optional .mp4 link).
- Lesson player plays real video when a link is set; stand-in player otherwise. Note marks moved to a timeline under the video (click to jump).
- Course/lesson URLs changed to `?c=` / `?c=&l=` so admin-added courses work on GitHub Pages.
- Empty states for home, course, lesson and admin learners. "Reset demo data" is now "Clear all saved data" (two clicks, warns about entered courses).
- Tested in a browser: switch on/off, create course + lessons, publish, student view, real video playback with notes and saved progress, export, switching back to demo.
- `docs/ARCHITECTURE.md` updated for all of the above.
- **Reminder:** with demo off, entered courses live only in the browser they were typed in until Neon is connected. Export a backup regularly.

### 2026-12-31 — Session 3: Neon database + real accounts
- Owner wants the client to use a real, working site, free, and later just point hosting at the repo.
- Found that Neon now supports browser-only apps (Data API + Managed Better Auth + RLS), so the site **stays on GitHub Pages** and gets a real database and accounts with no server.
- Added `db/schema.sql` (tables + security rules), `db/make-admin.sql`, `src/lib/neon.ts`, `src/lib/data/live.ts`, `AuthGate`, the real sign-in form, a database-backed Demo switch, and admin learners from the database.
- Pages workflow passes per-branch Neon addresses from GitHub Variables; `.env.example` updated; `docs/NEON-SETUP.md` written; `docs/ARCHITECTURE.md` updated.
- Tested: lint, types, build; browser-only mode unchanged; with Neon addresses set, the real sign-in form appears and errors are handled. Not yet tested against a real Neon project (owner creates it).
- **Next:** owner follows `docs/NEON-SETUP.md`; then test together on the dev site (including iPhone Safari sign-in after reload).
- Later the same day: owner connected the Neon connector. Created project `nlc-glr-resources` (AWS US East 2, Postgres 18) with branch `main`; turned on Neon Auth (Better Auth) and the Data API; ran `db/schema.sql` (verified: 8 tables, RLS on all, 17 policies, no anonymous access); added trusted domain `https://yhwhdesign.github.io`; created branch `dev` (it got its own Auth + Data API URLs and the same tables). Wrote `.env.local` (dev URLs) on the Mac. Couldn't test sign-in from the cloud workspace (its network blocks Neon), so testing happens in the browser.

### 2026-12-31 — Session 4: course page fix + video uploads
- Fixed: on the student course page a long summary made the cover stretch and overlap the Lessons list (columns now stay at their own height; summary wraps, keeps line breaks). The header menu also stays on one line at mid widths.
- Admin courses page now says "Saved in the database" when connected.
- Checked course/lesson/publish saving against the dev database: works (test course "DB Test Course" is on dev; delete it when done).
- **Video link or upload:** new switch in the admin lesson form (add and edit). Links handle .mp4, Dropbox, YouTube, Vimeo, Google Drive. Uploads go to Neon storage through the `upload` Neon Function (deployed on **dev**; deploy to **main** before merging). Minutes fill in from the uploaded file. Deleting a lesson/course or replacing a video deletes the uploaded file.
- New: `src/lib/upload.ts`, `src/lib/video.ts`, `src/app/admin/course/VideoSource.tsx`, `functions/upload/`. Workflow passes `NEXT_PUBLIC_UPLOAD_URL` per branch (not a secret, so it's written in the workflow).
- **Next:** owner pushes to `dev`, tests an upload on the dev site; then deploy the function to main and merge.
- **Cover pictures (same session):** admins can upload a course cover picture (JPG/PNG/WebP, up to 10 MB, best 1600 × 1200) under Cover on the course editor; Remove goes back to the color tile. Stored in Neon storage (`videos/covers/…`) through the same `upload` function (redeployed on dev with image support). New `courses.cover_image` column added on **both** Neon branches (and in `db/schema.sql`). The picture shows on course cards, the course page, Continue watching, My Learning, and the admin list.
- **`assets/` folder (owner added):** pictures for the site live in the repo's `assets/` folder (first one: `foundations-cover.png`). `scripts/sync-assets.mjs` runs before every `npm run dev` / `npm run build`, copies `assets/` to `public/assets/` (git-ignored) and writes `manifest.json`. The course editor's Cover section shows these as thumbnails to pick from; the course saves the path (`/assets/…`) and `assetUrl()` adds the site's base path, so it works on dev, live, and future hosting. Uploading from the computer still works (Neon storage) for when a push isn't handy. A browser can't write files into the GitHub repo, so **new assets arrive by committing them and pushing**.
- **Fix (13:45):** first real upload (152 MB MP4) failed with "refused". Neon storage logs showed the browser form upload (POST) arrived but was rejected without being read. Switched uploads to a **presigned PUT** (signature checked against AWS's own signer), and errors now show storage's real message. `upload` function redeployed on dev (v3).
- **Polish (15:00):**
  - **Cover pictures never crop.** Any shape works. Course page and editor preview show the picture at its own shape; fixed-shape holders (cards, featured box) show the whole picture centered with a soft blurred copy filling the leftover space; small thumbnails use `contain` on the course color. (`CourseCover` `natural` prop, `coverStyle` in `ui.tsx`.)
  - **Notes:** typing a note still pauses the video; **Save note** now plays it again (only if typing was what paused it). Ctrl/⌘+Enter also saves.
  - **Logo:** equal spacing NLC → GLR → bar → RESOURCES (each line trimmed to its capitals with `text-box: trim-both cap alphabetic`, one `gap` per size), and every line truly centered (letter-spacing balanced with matching left padding). Measured: gaps within ~1 px, centers within ~1 px at all three sizes.

- **Confirmed (15:15):** owner uploaded the 152 MB MP4 on the dev site after the PUT fix: works. Next for uploads: deploy the `upload` function to the **main** branch before merging dev → main.
- **Release to main (16:05):** `upload` function deployed on Neon **main** (same version as dev, URL matches the workflow). Live database checked: tables + `cover_image` column present, empty, demo on. §17 rewritten for the static-export setup (any static host; env values; Neon trusted domain + upload ALLOWED_ORIGINS per new domain). Owner merges `dev` → `main`; after deploy: owner signs up on the live site, Claude makes that account admin on the main database.

