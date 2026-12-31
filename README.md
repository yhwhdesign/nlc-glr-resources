# NLC GLR Resources

Free video courses from New Life Church (GLR campus): website + installable app, one codebase.

- **Live (prod, `main`):** `https://yhwhdesign.github.io/nlc-glr-resources/`
- **Dev (`dev`):** `https://yhwhdesign.github.io/nlc-glr-resources/dev/`
- **Plan, progress and decisions:** [`project-state.md`](project-state.md)
- **How the pages fit together:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

> **How it runs:** plain files on GitHub Pages, talking straight to a free **Neon** database (real accounts, shared data) through Neon's Data API and Row-Level Security. No server. Setup: [`docs/NEON-SETUP.md`](docs/NEON-SETUP.md). Without the Neon addresses, it falls back to browser-only demo mode.

## Run it on your computer

```bash
npm install
cp .env.example .env.local   # then paste the Neon DEV addresses (optional)
npm run dev                  # http://localhost:3000
```

Other commands:

```bash
npm run lint       # code style checks
npm run typecheck  # TypeScript checks
npm run build      # builds the static site into ./out
```

## How changes go live

```
feature/my-change  →  PR into dev   →  dev site updates   (…/nlc-glr-resources/dev/)
dev                →  PR into main  →  live site updates  (…/nlc-glr-resources/)
```

GitHub Actions builds both branches and publishes them together (`.github/workflows/pages.yml`). Pull requests are checked by `.github/workflows/ci.yml`.

## Folder guide

```
src/app/            pages (see docs/ARCHITECTURE.md for each one)
src/components/     shared pieces: header, footer, logo, cards…
src/lib/data/       the data layer: every page gets/saves data through here
public/             images and icons (add campus.jpg here for the welcome page)
db/                 database schema + security rules (run in Neon SQL Editor)
docs/               ARCHITECTURE.md, NEON-SETUP.md
project-state.md    the living plan
```
