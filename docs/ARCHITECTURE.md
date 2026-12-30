# How NLC GLR Resources fits together

What each page does, who can see it, what data it reads and saves, and how the pages talk to each other.
**Keep this updated whenever a page or data function is added or changed.**

Last updated: 2026-12-30

---

## 1. The big picture

### Today: GitHub Pages (static demo)

GitHub Pages only serves files (HTML, CSS, JavaScript). There's no server and no database, so:

- **Courses and lessons** are sample data built into the site (`src/lib/data/sample.ts`).
- **Everything a visitor does** (sign-in, progress, notes, access changes, certificates) is saved **in that visitor's own browser** (localStorage). It's private to that browser and doesn't sync between devices.
- **Sign-in is a demo:** no password is checked or sent anywhere.

```mermaid
flowchart LR
  Browser["Visitor's browser"] -->|loads pages| Pages["GitHub Pages<br/>(HTML/CSS/JS files)"]
  subgraph Browser
    P["Pages<br/>(src/app)"] --> D["Data layer<br/>(src/lib/data)"]
    D --> S["sample.ts<br/>(courses)"]
    D --> L["localStorage<br/>(progress, notes, access…)"]
  end
```

### Later: real hosting (when the church provides it)

The pages stay the same. Only the inside of the data layer changes: instead of localStorage it calls the server, and the server talks to Neon (database), R2 (videos) and Resend (email).

```mermaid
flowchart LR
  P["Pages"] --> D["Data layer<br/>(same function names)"]
  D -->|HTTPS| API["Server / API<br/>(Next.js on the host)"]
  API --> N[("Neon Postgres<br/>dev + main branches")]
  API --> R[("R2<br/>videos, certificates")]
  API --> E["Resend<br/>(emails)"]
  API --> A["Better Auth<br/>(real sign-in)"]
```

**The one rule that makes this work:** pages never touch storage directly. They only call functions from `@/lib/data`.

---

## 2. Page map

| URL | File | Who can see it | What it does |
|---|---|---|---|
| `/welcome/` | `src/app/welcome/page.tsx` + `WelcomeForm.tsx` | Everyone | The gate: sign in / create account |
| `/` | `src/app/(student)/page.tsx` | Signed in | Home: hero, continue watching, all courses, how it works |
| `/courses/[slug]/` | `src/app/(student)/courses/[slug]/page.tsx` + `CourseDetail.tsx` | Signed in | One course: summary, lesson list, your progress, start/continue |
| `/learn/[slug]/[lesson]/` | `src/app/(student)/learn/[slug]/[lesson]/page.tsx` + `LessonPlayer.tsx` | Signed in, with access to the course | Lesson player with timestamped notes and the lesson list |
| `/my-learning/` | `src/app/(student)/my-learning/page.tsx` | Signed in | Student dashboard: stats, resume, my courses, recent notes, certificates |
| `/profile/` | `src/app/(student)/profile/page.tsx` | Signed in | Account details, sign out, reset demo data |
| `/admin/` | `src/app/admin/page.tsx` | Admins | Learners: access locks, progress, certificate send/resend |
| `/admin/courses/` | `src/app/admin/courses/page.tsx` | Admins | Courses & lessons list (editing/uploading arrives in Phase 3) |
| any wrong URL | `src/app/not-found.tsx` | Everyone | "Page not found" + link home |

The `(student)` folder is a **route group**: the parentheses keep it out of the URL. It gives every page inside it the same layout (sign-in check + header + footer).

---

## 3. How the pages link to each other

```mermaid
flowchart TD
  W["/welcome/<br/>Sign in"] -->|student signs in| H["/ Home"]
  W -->|"admin signs in (demo checkbox)"| AL["/admin/ Learners"]
  H -->|course card| C["/courses/[slug]/"]
  H -->|"Start / Continue"| PL["/learn/[slug]/[lesson]/"]
  H -->|continue watching| PL
  C -->|"Start / Continue / a lesson"| PL
  PL -->|"Next lesson / Lessons tab"| PL
  PL -->|certificate banner| ML["/my-learning/"]
  ML -->|resume| PL
  ML -->|a course| C
  ML -->|a note| PL
  HD["Header (every student page)"] --> H & ML & PF["/profile/"] & AL
  PF -->|sign out / reset| W
  AL <--> AC["/admin/courses/"]
  AC -->|View as student| C
  AL -->|Back to site| H
```

**Guards** (`src/components/RequireSignIn.tsx`):
- Not signed in, on any page except `/welcome/` → sent to `/welcome/`.
- Student on an `/admin/` page → sent to `/`.
- Members course without access → the course page shows a lock, and the player shows "Members course".

> On GitHub Pages these checks run in the browser, so they're for the demo only. On real hosting they move to the server so they can't be bypassed.

---

## 4. Page by page

### `/welcome/`: the gate
- **Does:** shows the big logo, headline and a Sign in / Create account card. The campus photo (`public/campus.jpg`, not added yet) sits faintly behind.
- **Reads:** nothing.
- **Saves:** `signIn(name, email, asAdmin)` → session.
- **Goes to:** `/` (student) or `/admin/` (demo admin checkbox).
- **Later:** posts to Better Auth (real passwords, password reset email through Resend).

### `/`: home
- **Does:**
  - Hero with a Start/Continue button for the featured course.
  - A "Continue watching" row for courses you've started but not finished.
  - The course grid and the "How it works" section.
- **Reads:** `getCourses()`, `useProgress()`, `courseStats()`.
- **Saves:** nothing.
- **Goes to:** course pages, lesson player, My Learning.

### `/courses/[slug]/`: course detail
- **Does:** cover, summary, total length, your progress bar, the lesson list with checkmarks and % watched, and a Start / Continue / Watch again button.
- **Reads:** `getCourse()`, `useSession()`, `useAccess()`, `useProgress()`, `canWatch()`, `courseStats()`.
- **Saves:** nothing.
- **Built ahead of time** for every course (`generateStaticParams`), because Pages can't build pages on request.

### `/learn/[slug]/[lesson]/`: lesson player + notes
- **Does:**
  - **Video area:** a stand-in player (no real videos on Pages). It runs a clock, so resume, saving and completion behave like the real thing. Speed 1×/2×/10× (10× is for demos). The seek bar has a white mark for every note.
  - **Resume:** opens where you left off.
  - **Saving progress:** every 10 seconds of playback, on pause, after seeking, and when you leave the page.
  - **Completion:** a lesson completes automatically at 90% watched, or with **Mark complete**. When every lesson in a course is complete, a certificate is issued and a banner appears.
  - **Notes tab:** "New note at mm:ss" box (the video pauses when you start typing), saved notes sorted by time, tap a time to jump there, ✕ to delete.
  - **Lessons tab:** the outline with checkmarks; the current lesson is highlighted.
- **Reads:** `getCourse()`, `getLesson()`, `getNextLesson()`, `useSession()`, `useAccess()`, `useProgress()`, `useNotes()`, `useCertificates()`.
- **Saves:** `saveProgress()`, `markComplete()`, `addNote()`, `deleteNote()`. Certificates are issued inside the data layer when a course completes.
- **Later:**
  - The stand-in becomes a real `<video>` streaming from R2.
  - Certificate issue also creates the PDF and emails it.

### `/my-learning/`: student dashboard
- **Does:**
  - Four counts: courses in progress, lessons finished, certificates, notes.
  - A "pick up where you left off" card.
  - My courses with progress.
  - The 4 most recent notes (each links to its lesson).
  - Certificates with their codes.
- **Reads:** `useSession()`, `useProgress()`, `useNotes()`, `useCertificates()`, `getCourses()`, `courseStats()`.
- **Saves:** nothing.

### `/profile/`
- **Does:** name, email, role; Sign out; Reset demo data (clears everything this site saved in the browser).
- **Saves:** `signOut()`, `resetDemo()`.

### `/admin/`: learners (admins only)
- **Does:**
  - Stat tiles.
  - A table of learners with one **lock button per members course** (click to give or remove access).
  - Progress in the featured course.
  - Certificate **Resend** for learners who completed it.
- **Reads:** `getLearners()`, `getLearnerProgress()`, `getCourses()`, `useAccess()`, `useCertificateSends()`.
- **Saves:** `toggleAccess(userId, courseSlug)`, `sendCertificate(userId, courseSlug)`.
- **Note:** the learners here are sample people. Access changes for them are saved in your browser.

### `/admin/courses/`: courses & videos (admins only)
- **Does:** lists every course and its lessons, shows whether each lesson has a video, and links to "View as student". **New course / upload are disabled** until there's a backend (Phase 3).
- **Reads:** `getCourses()`.

---

## 5. Shared pieces

| File | Used by | Job |
|---|---|---|
| `src/app/layout.tsx` | Every page | `<html>`, fonts, global styles, the environment banner at the top |
| `src/app/(student)/layout.tsx` | All student pages | Sign-in check + header + footer |
| `src/app/admin/layout.tsx` + `AdminNav.tsx` | Admin pages | Admin-only check, sidebar menu |
| `src/components/RequireSignIn.tsx` | Both layouts | The gate logic (see section 3) |
| `src/components/SiteHeader.tsx` | Student layout | Centered logo, menu split left/right, hamburger + full-screen menu under 860 px |
| `src/components/SiteFooter.tsx` | Student layout | Small logo, links, © line |
| `src/components/Logo.tsx` | Header, footer, welcome, admin | Text logo in 3 sizes |
| `src/components/ui.tsx` | Many pages | `ProgressBar`, `PlayIcon`, `CourseCover`, `CourseCard`, `EnvBanner` |
| `src/app/globals.css` | Everything | Design tokens (colors, fonts) + helpers `kicker`, `display`, `btn` |

**Environment banner:** a thin strip at the top says which site you're on:
- **Preview site** = `main`
- **DEV site** (amber) = `dev`
- **Local** = your computer

It also reminds people the data is sample-only.

---

## 6. The data layer (`src/lib/data/`)

| File | Runs where | What's in it |
|---|---|---|
| `types.ts` | Anywhere | The shapes: Course, Lesson, User, LessonProgress, Note, Certificate |
| `sample.ts` | Anywhere | Sample courses, learners, progress, access (**no real NLC content**) |
| `catalog.ts` | Anywhere (also at build time) | `getCourses`, `getCourse`, `getLesson`, `getNextLesson`, `formatTime`, `formatDuration` |
| `store.ts` | Browser only | Saves/reads localStorage and re-renders pages when data changes (`useStored`, `useHydrated`) |
| `index.ts` | Browser | **The functions pages call.** Re-exports `catalog.ts` and adds everything below |

**Functions and the pages that use them**

| Function | Purpose | Used on |
|---|---|---|
| `getCourses` / `getCourse` / `getLesson` / `getNextLesson` | Course catalog | Home, course, player, My Learning, admin |
| `useSession` / `signIn` / `signOut` | Who's signed in | Welcome, header, guards, profile, My Learning |
| `useAccess` / `toggleAccess` / `canWatch` | Members-course access (the paywall later) | Course, player, admin learners |
| `useProgress` / `saveProgress` / `markComplete` / `courseStats` | Watch position, completion, resume | Home, course, player, My Learning |
| `useCertificates` | Your certificates | Player, My Learning |
| `useCertificateSends` / `sendCertificate` | Admin resend | Admin learners |
| `useNotes` / `addNote` / `deleteNote` | Timestamped notes | Player, My Learning |
| `getLearners` / `getLearnerProgress` | Admin views of learners | Admin learners |
| `resetDemo` | Clear browser data | Profile |

**Rules built into the data layer**
- A lesson is complete at **90% watched** (`COMPLETE_AT_PCT`) or when Mark complete is pressed.
- A course is complete when all its lessons are. That issues a certificate once, with a code like `GLR-FOU-7K2QX`.
- Free courses: every signed-in person can watch. Members courses: need access, or an admin role.

### Where things are saved today (browser localStorage)

| Key | Holds |
|---|---|
| `nlcglr:session` | The demo signed-in user |
| `nlcglr:progress` | Lesson id → position, % watched, completed time |
| `nlcglr:notes` | List of notes (lesson, time in video, text) |
| `nlcglr:certificates` | Your issued certificates |
| `nlcglr:access` | User id → members courses they can watch |
| `nlcglr:cert-sends` | Admin resend counts (demo) |

---

## 7. What changes on real hosting

| Data function | Today | Later: API call | Later: Neon table(s) |
|---|---|---|---|
| `getCourses` / `getCourse` / `getLesson` | `sample.ts` | Read on the server | `courses`, `lessons` |
| `signIn` / `signOut` / `useSession` | localStorage | Better Auth endpoints | Better Auth tables + `users` |
| `saveProgress` / `markComplete` / `useProgress` | localStorage | `POST /api/progress`, `GET /api/progress` | `lesson_progress`, `course_enrollments` |
| certificate issue (inside `markComplete`/`saveProgress`) | localStorage | Server creates the PDF → R2 → email via Resend | `certificates`, `email_log` |
| `useNotes` / `addNote` / `deleteNote` | localStorage | `GET/POST/DELETE /api/notes` | `notes` |
| `useAccess` / `toggleAccess` | localStorage | `GET/POST /api/admin/access` | `course_access` |
| `sendCertificate` | counter | `POST /api/admin/certificates/resend` | `certificates`, `email_log` |
| Video | stand-in clock | Signed URL from `/api/video/[lessonId]` | `lessons.video_key` → R2 |

**Moving steps:**
1. Remove `output: "export"` and `basePath` from `next.config.ts`.
2. Add the API routes and Neon connection.
3. Change the inside of each function in `src/lib/data/index.ts` from localStorage to `fetch`.
4. Move the sign-in checks to the server.

The pages themselves don't change.

---

## 8. Adding a new page: checklist

1. Create the folder and `page.tsx` under `src/app/(student)/` (student page) or `src/app/admin/` (admin page). The layout gives it the sign-in check automatically.
2. Get and save data **only** through `@/lib/data`. Add a function there if needed (and its "later" row in section 7).
3. A dynamic URL (`[something]`) needs `generateStaticParams()` while we're on GitHub Pages.
4. Use links with a trailing slash (`/my-page/`).
5. Add the page to sections 2–4 of this doc and to the screens table in `project-state.md`.
