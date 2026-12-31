# How NLC GLR Resources fits together

What each page does, who can see it, what data it reads and saves, and how the pages talk to each other.
**Keep this updated whenever a page or data function is added or changed.**

Last updated: 2026-12-30 (added Demo data switch + course editor)

---

## 1. The big picture

### Two modes: Demo data ON / OFF

An admin switch in the admin sidebar, **Demo data**, decides what the whole site shows:

| | Demo data **ON** (default) | Demo data **OFF** |
|---|---|---|
| Courses | 4 sample courses | Only the courses an admin adds on **Admin → Courses & videos** (empty at first) |
| Learners (admin) | 5 sample people | Only you, until real accounts exist (Phase 2) |
| Progress, notes, certificates, access | Kept separately for demo | Kept separately for live |

The site looks exactly the same either way. Switching back and forth never mixes the two: each mode has its own saved data (section 6).

### Today: GitHub Pages (no server, no database)

GitHub Pages only serves files (HTML, CSS, JavaScript). There's no server and no database, so:

- **Everything is saved in the browser** (localStorage): the switch, the courses you enter, sign-in, progress, notes. It's private to that one browser and doesn't sync to other people or devices.
- **Sign-in is a demo:** no password is checked or sent anywhere.
- **Export / Import backup** (Admin → Courses) saves the courses you entered to a file, so they can be moved to another browser now, and loaded into Neon later.

```mermaid
flowchart LR
  Browser["Visitor's browser"] -->|loads pages| Pages["GitHub Pages<br/>(HTML/CSS/JS files)"]
  subgraph Browser
    P["Pages<br/>(src/app)"] --> D["Data layer<br/>(src/lib/data)"]
    D -->|demo ON| S["sample.ts<br/>(sample courses + learners)"]
    D --> L["localStorage<br/>(settings, entered courses,<br/>progress, notes…)"]
  end
```

### Later: real hosting (when the church provides it)

The pages stay the same. Only the inside of the data layer changes: instead of localStorage it calls the server, and the server talks to Neon (database), R2 (videos) and Resend (email). The Demo switch becomes a setting stored in the database.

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

> On GitHub Pages these checks run in the browser, so they're for the demo only. On real hosting they move to the server so they can't be bypassed.

---

## 4. Page by page

### `/welcome/`: the gate
- **Does:** big logo, headline, and a Sign in / Create account card. The campus photo (`public/campus.jpg`, not added yet) sits faintly behind.
- **Saves:** `signIn(name, email, asAdmin)` → session.
- **Goes to:** `/` (student) or `/admin/` (demo admin checkbox).
- **Later:** Better Auth (real passwords; reset emails through Resend).

### `/`: home
- **Does:** hero with Start/Continue for the first course that has lessons; "Continue watching" for courses you've started; the course grid (or "No courses yet"); "How it works".
- **Reads:** `useCourses()` (published only), `useProgress()`, `courseStats()`.

### `/course/?c=`: course detail
- **Does:** cover, summary, total length, your progress, lesson list with checkmarks and % watched, Start / Continue / Watch again. Shows a draft notice to admins.
- **Reads:** `useAllCourses()`, `useSession()`, `useAccess()`, `useProgress()`, `canWatch()`, `courseStats()`.

### `/lesson/?c=&l=`: lesson player + notes
- **Video:**
  - If the lesson has a **video link** (.mp4), it plays the real video with normal controls. Length comes from the video itself.
  - If not, a **stand-in player** runs a clock (speed 1×/2×/10×), so everything else behaves the same.
- **Timeline** under the video: progress plus a white mark for every note. Click a mark to jump there.
- **Resume:** opens where you left off.
- **Saving progress:** every 10 seconds of watching, on pause, after seeking, and when you leave.
- **Completion:** a lesson completes at 90% watched or with **Mark complete**. When every lesson in a course is done, a certificate is issued.
- **Notes tab:** "New note at mm:ss" (the video pauses when you start typing), notes sorted by time, tap a time to jump, ✕ to delete.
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
- **Clear all saved data erases everything in this browser, including courses entered in admin.** Export a backup first.

### `/admin/`: learners (admins only)
- **Does:**
  - Stat tiles.
  - A table with one **lock button per members course** (click to give or remove access).
  - Progress in the first course.
  - Certificate **Resend**.
- **Demo on:** 5 sample people. **Demo off:** only you, with a note that the full list needs real accounts. With no courses yet, it shows an "Add a course" prompt.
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
  - cover color (5 brand colors)
  - **Publish** switch (drafts are hidden from students)
- **Lessons:** add (title, minutes, optional .mp4 link), edit (title, minutes, link, summary), ↑ ↓ reorder, delete.
- **Delete course** (two clicks).
- Every change saves as you type.
- **Saves:** `updateCourse()`, `deleteCourse()`, `addLesson()`, `updateLesson()`, `moveLesson()`, `deleteLesson()`.

---

## 5. Shared pieces

| File | Used by | Job |
|---|---|---|
| `src/app/layout.tsx` | Every page | `<html>`, fonts, global styles, environment banner |
| `src/app/(student)/layout.tsx` | Student pages | Sign-in check + header + footer |
| `src/app/admin/layout.tsx` + `AdminNav.tsx` + `DemoToggle.tsx` | Admin pages | Admin-only check, sidebar menu, **Demo data switch** |
| `src/components/RequireSignIn.tsx` | Both layouts | The gate logic (section 3) |
| `src/components/SiteHeader.tsx` | Student layout | Centered logo, split menu, hamburger + full-screen menu under 860 px |
| `src/components/SiteFooter.tsx` | Student layout | Small logo, links, © line |
| `src/components/EnvBanner.tsx` | Root layout | Top strip: Live / DEV / Local, and demo data vs real content |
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
| `store.ts` | Browser storage + re-rendering when data changes (`useStored`, `useHydrated`) |
| `index.ts` | **The functions pages call** (re-exports `catalog.ts`) |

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
| `resetDemo` | Clear everything in this browser | Profile |

**Rules built in**
- A lesson is complete at **90% watched** (`COMPLETE_AT_PCT`) or Mark complete.
- A course is complete when all its lessons are. That issues one certificate with a code like `GLR-FOU-7K2QX`.
- Free courses: every signed-in person. Members courses: need access (admins always can).
- Drafts are only visible to admins.

### Where things are saved today (browser localStorage, all prefixed `nlcglr:`)

| Key | Holds |
|---|---|
| `settings` | `{ demo: true/false }` |
| `session` | The demo signed-in user (shared by both modes) |
| `live:courses` | **Courses and lessons entered in admin** |
| `demo:progress` / `live:progress` | Lesson id → position, % watched, completed time |
| `demo:notes` / `live:notes` | Notes (lesson, time in video, text) |
| `demo:certificates` / `live:certificates` | Issued certificates |
| `demo:access` / `live:access` | User id → members courses they can watch |
| `demo:cert-sends` / `live:cert-sends` | Admin resend counts |

---

## 7. What changes on real hosting

| Data function | Today | Later: API call | Later: Neon table(s) |
|---|---|---|---|
| `useSettings` / `setDemoMode` | localStorage | `GET/POST /api/admin/settings` | `site_content` (key `demo`) |
| `useAllCourses` / `useCourses` | sample.ts or localStorage | `GET /api/courses` | `courses`, `lessons` |
| `createCourse` … `moveLesson` | localStorage | `POST/PATCH/DELETE /api/admin/courses…` | `courses`, `lessons` |
| `importContent` | replaces localStorage | one-time import script → Neon | `courses`, `lessons` |
| `signIn` / `signOut` / `useSession` | localStorage | Better Auth | Better Auth tables + `users` |
| `saveProgress` / `markComplete` / `useProgress` | localStorage | `/api/progress` | `lesson_progress`, `course_enrollments` |
| certificate issue | localStorage | Server makes the PDF → R2 → Resend | `certificates`, `email_log` |
| `useNotes` / `addNote` / `deleteNote` | localStorage | `/api/notes` | `notes` |
| `useAccess` / `toggleAccess` | localStorage | `/api/admin/access` | `course_access` |
| `useLearners` | sample / just you | `/api/admin/learners` | `users` + progress |
| Video | pasted .mp4 link or stand-in | upload in admin → R2; signed URL to play | `lessons.video_key` |

**Moving steps:**
1. Remove `output: "export"` and `basePath` from `next.config.ts`.
2. Add the API routes and Neon connection.
3. Change the inside of each function in `src/lib/data/index.ts` from localStorage to `fetch`.
4. Import the backup file into Neon.
5. Move the sign-in checks to the server.
6. Optionally switch to tidy URLs in `catalog.ts`.

The pages themselves don't change.

---

## 8. Adding a new page: checklist

1. Create the folder and `page.tsx` under `src/app/(student)/` (student) or `src/app/admin/` (admin). The layout adds the sign-in check.
2. Get and save data **only** through `@/lib/data`. Add a function there if needed (and its row in section 7).
3. While we're on GitHub Pages, put changing parts in the query string (`?c=…`) and read them with `useSearchParams()` inside `<Suspense>`. Pages can't build new URLs after the site is built.
4. Use the link builders in `catalog.ts`; use trailing slashes for plain pages (`/my-page/`).
5. Add the page to sections 2–4 here and to `project-state.md`.
