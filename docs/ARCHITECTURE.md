# How NLC GLR Resources fits together

What each page does, who can see it, what data it reads and saves, and how the pages talk to each other.
**Keep this updated whenever a page or data function is added or changed.**

Last updated: 2026-12-31 (video link or upload; Neon database connected)

---

## 1. The big picture

### Two modes: Demo data ON / OFF

An admin switch in the admin sidebar, **Demo data**, decides what the whole site shows:

| | Demo data **ON** (default) | Demo data **OFF** |
|---|---|---|
| Courses | 4 sample courses | Only the courses an admin adds on **Admin → Courses & videos** (empty at first; saved in Neon when connected) |
| Learners (admin) | 5 sample people | Everyone who has created an account (database connected), or just you (browser-only) |
| Progress, notes, certificates, access | Kept separately for demo | Kept separately for live |

The site looks exactly the same either way. Switching back and forth never mixes the two: each mode has its own saved data (section 6).

### Where data lives: Neon database (connected) or this browser (not connected)

The site is still plain files on **GitHub Pages**, with no server of our own. It talks **straight from the browser to Neon**:

- **Neon Auth** (Managed Better Auth) handles real accounts: create account, sign in, sign out.
- **Neon Data API** reads and writes the database over HTTPS. Every request carries the signed-in person's token.
- **Row-Level Security** rules in `db/schema.sql` decide what each person may touch:
  - Students: their own profile, progress, notes and certificates; published courses.
  - Admins: courses, lessons, access, everyone's progress.
  - Nobody can read someone else's notes.

Whether a build is connected depends on two addresses baked in at build time (`NEXT_PUBLIC_NEON_AUTH_URL`, `NEXT_PUBLIC_NEON_DATA_API_URL`):

| Build | Addresses from | Database |
|---|---|---|
| Live site (`main`) | GitHub Variables `NEON_*_PROD` | Neon branch `main` |
| Dev site (`dev`) | GitHub Variables `NEON_*_DEV` | Neon branch `dev` |
| Your Mac (`npm run dev`) | `.env.local` | Neon branch `dev` |
| Any build without them | (none) | **Browser-only mode:** demo sign-in, data saved in that browser (the old behavior) |

Setup steps: `docs/NEON-SETUP.md`.

```mermaid
flowchart LR
  subgraph Browser["Visitor's browser"]
    P["Pages<br/>(src/app)"] --> D["Data layer<br/>(src/lib/data)"]
    D --> ST["Local store<br/>(instant screen updates + cache)"]
    D -->|demo ON| S["sample.ts"]
    D -->|"live mode"| LV["live.ts"]
  end
  GH["GitHub Pages<br/>(the files)"] -.->|loads| Browser
  LV -->|sign in| NA["Neon Auth"]
  LV -->|"read / write + token"| API["Neon Data API"]
  API --> DB[("Neon Postgres<br/>RLS rules decide access")]
  NA --> DB
```

**How a change is saved (live mode):**
1. The data layer updates the local store, so the screen changes instantly.
2. `live.ts` sends the change to Neon. Typing in admin waits ~0.7 s after you stop before saving.
3. If Neon refuses or can't be reached, a red message appears and the data is reloaded from Neon, so the screen matches what's really saved.

On page load, `AuthGate` asks Neon who's signed in, creates their profile row the first time (always as a student), and loads everything they're allowed to see (`syncAll`).

**Demo data** (switch ON) is always a sandbox in the browser: sample courses, and any progress or notes made while demo is on stay local. With the database connected, the switch itself is saved in the database, so it's the same for everyone.

### Video uploads (temporary)
The site has no server, so uploads use a tiny **Neon Function** (`functions/upload/`, one per branch):
browser → function (checks sign-in token + admin role) → returns a one-time upload form → browser uploads straight to Neon storage (public `videos` bucket) → lesson saves the video address. Its address comes from `NEXT_PUBLIC_UPLOAD_URL`. Without it, the Upload option is greyed out.

### Later: hosting with a server (when the church provides it)

The database, accounts and security rules stay exactly as they are. A server only adds what a browser can't do safely on its own:
- **Certificate emails** through Resend.
- **Video storage** off Neon (R2 or similar) before launch. Uploads work now through a temporary Neon Function (above).
- A **"forgot password"** screen (Neon Auth supports it; just not built yet).

Pointing the host at the repo is covered in `project-state.md` §17.

**The one rule that makes this work:** pages never touch storage directly. They only call functions from `@/lib/data`.

---

## 2. Page map

| URL | File | Who can see it | What it does |
|---|---|---|---|
| `/welcome/` | `src/app/welcome/page.tsx` + `WelcomeForm.tsx` | Everyone | The gate: sign in / create account |
| `/` | `src/app/(student)/page.tsx` | Signed in | Home: hero, continue watching, all courses, how it works |
| `/course/?c=<course>` | `src/app/(student)/course/page.tsx` + `CourseDetail.tsx` | Signed in (drafts: admins only) | One course: summary, lesson list, your progress, start/continue |
| `/lesson/?c=<course>&l=<lesson>` | `src/app/(student)/lesson/page.tsx` + `LessonPlayer.tsx` | Signed in, with access to the course | Lesson player (real video or stand-in) with timestamped notes |
| `/my-learning/` | `src/app/(student)/my-learning/page.tsx` | Signed in | Student dashboard: stats, resume, my courses, recent notes, certificates |
| `/profile/` | `src/app/(student)/profile/page.tsx` | Signed in | Account details, sign out, clear all saved data |
| `/admin/` | `src/app/admin/page.tsx` | Admins | Learners: access locks, progress, certificate resend |
| `/admin/courses/` | `src/app/admin/courses/page.tsx` | Admins | Course list; add, reorder, export/import (demo off) |
| `/admin/course/?c=<course>` | `src/app/admin/course/page.tsx` + `CourseEditor.tsx` | Admins (demo off) | Edit one course and its lessons |
| any wrong URL | `src/app/not-found.tsx` | Everyone | "Page not found" + link home |

**Why `?c=` instead of `/courses/foundations/`?** GitHub Pages can only serve pages that existed when the site was built. Courses you add in admin are created later, so one page serves every course and reads which one from the `?c=` part of the address. On real hosting we can switch back to tidy URLs. Every link is built in one place (`courseHref`, `lessonHref`, `editCourseHref` in `src/lib/data/catalog.ts`), so that's a small change.

The `(student)` folder is a **route group**: the parentheses keep it out of the URL. It gives every page inside it the same layout (sign-in check + header + footer).

---

## 3. How the pages link to each other

```mermaid
flowchart TD
  W["/welcome/<br/>Sign in"] -->|student signs in| H["/ Home"]
  W -->|"admin signs in (demo checkbox)"| AL["/admin/ Learners"]
  H -->|course card| C["/course/?c="]
  H -->|"Start / Continue"| PL["/lesson/?c=&l="]
  H -->|continue watching| PL
  C -->|"Start / Continue / a lesson"| PL
  PL -->|"Next lesson / Lessons tab"| PL
  PL -->|certificate banner| ML["/my-learning/"]
  ML -->|resume / a note| PL
  ML -->|a course| C
  HD["Header (every student page)"] --> H & ML & PF["/profile/"] & AL
  PF -->|sign out / clear data| W
  AL <--> AC["/admin/courses/"]
  AC -->|"+ Add course / Edit"| AE["/admin/course/?c="]
  AE -->|back| AC
  AC & AE -->|View as student| C
  AL -->|Back to site| H
  DT["Demo data switch<br/>(admin sidebar)"] -.->|changes what every page shows| H
```

**Guards** (`src/components/RequireSignIn.tsx`):
- Not signed in, on any page except `/welcome/` → sent to `/welcome/`.
- Student on an `/admin/` page → sent to `/`.
- Members course without access → the course page shows a lock, and the player shows "Members course".
- Draft (unpublished) course → students get "Course not found"; admins can preview it.

> These screen checks are for friendly redirects. The real protection is in the database: with Neon connected, the Row-Level Security rules refuse data to anyone who isn't allowed, whatever the browser does.

---

## 4. Page by page

### `/welcome/`: the gate
- **Does:** big logo, headline, and a Sign in / Create account card. The campus photo (`public/campus.jpg`, not added yet) sits faintly behind.
- **Connected to Neon:** real accounts. `realSignIn(email, password)` / `realSignUp(name, email, password)` → Neon Auth, then profile + data load. Friendly error messages for a wrong password, an existing account, or no connection.
- **Not connected:** demo sign-in `signIn(name, email, asAdmin)` with a "Sign in as an admin (demo)" box; nothing leaves the browser.
- **Goes to:** `/` (student) or `/admin/` (admin). Already signed in? It skips straight in.

### `/`: home
- **Does:** hero with Start/Continue for the first course that has lessons; "Continue watching" for courses you've started; the course grid (or "No courses yet"); "How it works".
- **Reads:** `useCourses()` (published only), `useProgress()`, `courseStats()`.

### `/course/?c=`: course detail
- **Does:** cover, summary, total length, your progress, lesson list with checkmarks and % watched, Start / Continue / Watch again. Shows a draft notice to admins.
- **Reads:** `useAllCourses()`, `useSession()`, `useAccess()`, `useProgress()`, `canWatch()`, `courseStats()`.

### `/lesson/?c=&l=`: lesson player + notes
- **Video:**
  - **Uploaded videos, .mp4 links and Dropbox links** play in our own player with normal controls. Length comes from the video itself.
  - **YouTube, Vimeo and Google Drive links** play in that site's player inside the page. The timeline is hidden; students use **Mark complete**.
  - `resolveVideo()` in `src/lib/video.ts` decides which.
  - If not, a **stand-in player** runs a clock (speed 1×/2×/10×), so everything else behaves the same.
- **Timeline** under the video: progress plus a white mark for every note. Click a mark to jump there.
- **Resume:** opens where you left off.
- **Saving progress:** every 10 seconds of watching, on pause, after seeking, and when you leave.
- **Completion:** a lesson completes at 90% watched or with **Mark complete**. When every lesson in a course is done, a certificate is issued.
- **Notes tab:** "New note at mm:ss" (the video pauses when you start typing and plays again on Save note; Ctrl/⌘+Enter saves), notes sorted by time, tap a time to jump, ✕ to delete.
- **Lessons tab:** the outline with checkmarks; the current lesson is highlighted.
- **Reads:** `useAllCourses()`, `useSession()`, `useAccess()`, `useProgress()`, `useNotes()`, `useCertificates()`.
- **Saves:** `saveProgress()`, `markComplete()`, `addNote()`, `deleteNote()`.
- **Later:** videos stream from R2; certificates are also turned into a PDF and emailed.

### `/my-learning/`: student dashboard
- **Does:**
  - Four counts: courses in progress, lessons finished, certificates, notes.
  - "Pick up where you left off".
  - My courses.
  - The 4 most recent notes.
  - Certificates with codes.
- **Reads:** `useSession()`, `useProgress()`, `useNotes()`, `useCertificates()`, `useAllCourses()`, `courseStats()`.

### `/profile/`
- **Does:** name, email, role; Sign out; **Clear all saved data** (two clicks).
- **Clear all saved data** erases what's kept in this browser: demo progress and notes, and courses entered while the site isn't connected to the database. Nothing in the Neon database is touched; with Neon connected, signing back in reloads everything.

### `/admin/`: learners (admins only)
- **Does:**
  - Stat tiles.
  - A table with one **lock button per members course** (click to give or remove access).
  - Progress in the first course.
  - Certificate **Resend**.
- **Demo on:** 5 sample people. **Demo off:** everyone with an account (database connected) or just you (browser-only). With no courses yet, it shows an "Add a course" prompt. Resend logs a count; the email itself needs a server (later).
- **Reads:** `useLearners()`, `useLearnerProgress()`, `useAllCourses()`, `useAccess()`, `useCertificateSends()`.
- **Saves:** `toggleAccess()`, `sendCertificate()`.

### `/admin/courses/`: courses & videos (admins only)
- **Demo on:** lists the sample courses (read-only) with a **Turn demo off** button.
- **Demo off:**
  - **New course title + Add course** creates a draft and opens the editor.
  - Each course has **↑ ↓** to set its order on the site, **Edit**, and **View as student**. A Published/Draft badge shows its status.
  - **Export backup** downloads a `.json` of all entered courses; **Import backup** loads one (it replaces what's there).
- **Reads:** `useSettings()`, `useAllCourses()`.
- **Saves:** `createCourse()`, `moveCourse()`, `setDemoMode()`, `exportContent()`, `importContent()`.

### `/admin/course/?c=`: edit a course (admins, demo off)
- **Course details:**
  - title, short cover title, summary
  - who can watch (Everyone / Members only)
  - cover color (5 brand colors), or a **cover picture**: picked from the repo's `assets/` folder (thumbnails from `/assets/manifest.json`) or uploaded from the computer (`CoverImage.tsx`; replaces the color everywhere via `CourseCover` / `coverStyle` in `ui.tsx`; Remove returns to the color)
  - **Publish** switch (drafts are hidden from students)
- **Lessons:** add (title, minutes, video), edit (title, minutes, video, summary), ↑ ↓ reorder, delete.
- **Video switch (`VideoSource.tsx`):** "Paste a link" or "Upload a file".
  - Link → saved as-is; `src/lib/video.ts` decides how it plays (own player for .mp4/Dropbox/uploads; embedded player for YouTube, Vimeo, Google Drive).
  - Upload → `src/lib/upload.ts` asks the `upload` Neon Function (with the admin's sign-in token) for a one-time upload form, sends the file straight to the `videos` bucket with a progress bar, then saves the file's address as the lesson's video. Minutes fill in from the file.
  - Replacing a video, deleting a lesson, or deleting a course also deletes uploaded files (`deleteUploadedVideo`).
- **Delete course** (two clicks).
- Every change saves as you type.
- **Saves:** `updateCourse()`, `deleteCourse()`, `addLesson()`, `updateLesson()`, `moveLesson()`, `deleteLesson()`.

---

## 4b. The `assets/` folder

Site pictures (course covers for now) live in `assets/` at the repo root. Before every dev run or build, `scripts/sync-assets.mjs` copies them into `public/assets/` (not committed) and writes `public/assets/manifest.json`. Pages refer to them as `/assets/<file>` and pass the path through `assetUrl()` (`catalog.ts`), which adds the base path (`/nlc-glr-resources` or `/nlc-glr-resources/dev` on GitHub Pages; nothing on a real domain). To add a picture: drop it in `assets/`, commit, push.

## 5. Shared pieces

| File | Used by | Job |
|---|---|---|
| `src/app/layout.tsx` | Every page | `<html>`, fonts, global styles, environment banner |
| `src/app/(student)/layout.tsx` | Student pages | Sign-in check + header + footer |
| `src/app/admin/layout.tsx` + `AdminNav.tsx` + `DemoToggle.tsx` | Admin pages | Admin-only check, sidebar menu, **Demo data switch** |
| `src/components/RequireSignIn.tsx` | Both layouts | The gate logic (section 3) |
| `src/components/SiteHeader.tsx` | Student layout | Centered logo, split menu, hamburger + full-screen menu under 860 px |
| `src/components/SiteFooter.tsx` | Student layout | Small logo, links, © line |
| `src/components/EnvBanner.tsx` | Root layout | Top strip: Live / DEV / Local, and demo data vs real content (database or browser) |
| `src/components/AuthGate.tsx` | Root layout | On load: asks Neon who's signed in and loads their data; shows a red message if a save fails |
| `src/components/EmptyState.tsx` | Home, course, lesson | "Nothing here yet" box (shows "Add a course" to admins) |
| `src/components/Logo.tsx` | Header, footer, welcome, admin | Text logo in 3 sizes |
| `src/components/ui.tsx` | Many pages | `ProgressBar`, `PlayIcon`, `CourseCover`, `CourseCard` |
| `src/app/globals.css` | Everything | Design tokens + helpers `kicker`, `display`, `btn` |

---

## 6. The data layer (`src/lib/data/`)

| File | What's in it |
|---|---|
| `types.ts` | Shapes: Course, Lesson, User, LessonProgress, Note, Certificate, SiteSettings |
| `sample.ts` | Demo courses, learners, progress, access (**no real NLC content**) |
| `catalog.ts` | Find helpers (`findCourse`, `findLesson`, `findNextLesson`), `slugify`, link builders (`courseHref`, `lessonHref`, `editCourseHref`), time formatting |
| `store.ts` | Local store: browser storage + re-rendering when data changes (`useStored`, `useHydrated`, `clearKeys`) |
| `live.ts` | **Neon:** `bootstrapAuth`, `syncAll`, `realSignIn/Up/Out`, and one `db…` write per kind of change |
| `index.ts` | **The functions pages call** (re-exports `catalog.ts`). Updates the local store, then calls `live.ts` when the change belongs in the database |
| `../neon.ts` | Creates the Neon client from the two build-time addresses; `neonEnabled` |

**Functions and where they're used**

| Function | Purpose | Used on |
|---|---|---|
| `useSettings` / `setDemoMode` | Demo data on/off | Admin sidebar, admin courses, banner, (all data functions) |
| `useCourses` | Published courses for students | Home |
| `useAllCourses` | All courses incl. drafts | Course, lesson, My Learning, admin |
| `createCourse` / `updateCourse` / `deleteCourse` / `moveCourse` | Course editing (demo off) | Admin courses, editor |
| `addLesson` / `updateLesson` / `deleteLesson` / `moveLesson` | Lesson editing (demo off) | Editor |
| `exportContent` / `importContent` | Backup file of entered courses | Admin courses |
| `useSession` / `signIn` / `signOut` | Who's signed in | Welcome, header, guards, profile |
| `useAccess` / `toggleAccess` / `canWatch` | Members access (the paywall later) | Course, lesson, admin learners |
| `useProgress` / `saveProgress` / `markComplete` / `courseStats` | Position, completion, resume | Home, course, lesson, My Learning |
| `useCertificates` | Your certificates | Lesson, My Learning |
| `useCertificateSends` / `sendCertificate` | Admin resend | Admin learners |
| `useNotes` / `addNote` / `deleteNote` | Timestamped notes | Lesson, My Learning |
| `useLearners` / `useLearnerProgress` | Admin learner views | Admin learners |
| `resetDemo` | Clear everything in this browser (not the database) | Profile |
| `useAuthReady` / `useSyncError` | Sign-in check finished? / last failed save | Guards, AuthGate |
| `realSignIn` / `realSignUp` / `bootstrapAuth` / `syncAll` | Neon accounts + loading | Welcome, AuthGate |

**Rules built in**
- A lesson is complete at **90% watched** (`COMPLETE_AT_PCT`) or Mark complete.
- A course is complete when all its lessons are. That issues one certificate with a code like `GLR-FOU-7K2QX`.
- Free courses: every signed-in person. Members courses: need access (admins always can).
- Drafts are only visible to admins.

### What's kept in the browser (localStorage, all prefixed `nlcglr:`)

With Neon connected, the `live:` keys are only a **cache** of the database (cleared on sign-out). Without Neon, they *are* the data.

| Key | Holds |
|---|---|
| `settings` | `{ demo: true/false }` (copy of `site_settings` when connected) |
| `session` | Who's signed in: id, name, email, role |
| `live:courses` | Courses with their lessons |
| `demo:progress` / `live:progress` | Lesson id → position, % watched, completed time |
| `demo:notes` / `live:notes` | Notes (lesson, time in video, text) |
| `demo:certificates` / `live:certificates` | Your certificates |
| `demo:access` / `live:access` | User id → members courses they can watch |
| `demo:cert-sends` / `live:cert-sends` | Resend counts |
| `live:learners`, `live:all-progress` | Admin only: everyone's profiles and completed lessons |
| `auth-ready`, `sync-error` | In memory only (not saved): sign-in check done; last save error |

## 7. Database tables (Neon) and who can do what

All in `db/schema.sql`. Admins are people whose `profiles.role` is `admin` (set with `db/make-admin.sql`).

| Table | Holds | Students | Admins |
|---|---|---|---|
| `profiles` | id, email, name, role | Read own; create own (as student) | Read all; change roles |
| `site_settings` | the Demo data switch (one row) | Read | Read + change |
| `courses` | course details, order, published, cover picture address (`cover_image`) | Read published | Everything |
| `lessons` | lesson details, video link, order | Read lessons of published courses | Everything |
| `course_access` | the lock icons (members courses) | Read own | Everything |
| `lesson_progress` | position, % watched, completed | Read + write own | Read all |
| `notes` | timestamped notes | Read + write own | **No access** (private) |
| `certificates` | code, issued date, resend count | Read + create own | Read all; update resend count |

**Data function → table**

| Function | Table(s) |
|---|---|
| `useSettings` / `setDemoMode` | `site_settings` |
| `useAllCourses` / `useCourses` / course + lesson editing / `importContent` | `courses`, `lessons` |
| `signIn…` / `useSession` | Neon Auth (`neon_auth` schema) + `profiles` |
| `useProgress` / `saveProgress` / `markComplete` | `lesson_progress` |
| certificate issue / `useCertificates` / `sendCertificate` | `certificates` |
| `useNotes` / `addNote` / `deleteNote` | `notes` |
| `useAccess` / `toggleAccess` | `course_access` |
| `useLearners` / `useLearnerProgress` | `profiles`, `lesson_progress` (admin) |

**Still needs a server later:** certificate **emails** (Resend), moving videos off Neon's free storage, "forgot password" screen. **Moving to the church's host:** connect the repo; keep the same two Neon addresses as environment variables; optionally remove `output: "export"` once server features are added.

## 8. Adding a new page: checklist

1. Create the folder and `page.tsx` under `src/app/(student)/` (student) or `src/app/admin/` (admin). The layout adds the sign-in check.
2. Get and save data **only** through `@/lib/data`. Add a function there if needed (and its row in section 7).
3. While we're on GitHub Pages, put changing parts in the query string (`?c=…`) and read them with `useSearchParams()` inside `<Suspense>`. Pages can't build new URLs after the site is built.
4. Use the link builders in `catalog.ts`; use trailing slashes for plain pages (`/my-page/`).
5. Add the page to sections 2–4 here and to `project-state.md`.
