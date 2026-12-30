# NLC GLR Resources

Free video courses from New Life Church (GLR campus): website + installable app, one codebase.

- **Live (prod, `main`):** `https://yhwhdesign.github.io/nlc-glr-resources/`
- **Dev (`dev`):** `https://yhwhdesign.github.io/nlc-glr-resources/dev/`
- **Plan, progress and decisions:** [`project-state.md`](project-state.md)
- **How the pages fit together:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

> **Right now this is a static demo on GitHub Pages:** sample courses, demo sign-in, and progress/notes saved in each visitor's browser. Real accounts, the Neon database, video uploads and certificate emails arrive once the site has a server (see `project-state.md`).

## Run it on your computer

```bash
npm install
npm run dev        # http://localhost:3000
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
docs/               architecture doc
project-state.md    the living plan
```
