# CareSync — Web App Source

The complete source code for the CareSync web application: a clinic companion
app for the UAE, with online booking, live queue tracking, pharmacy pickup,
insurance, and self check-in by scanning an Emirates ID (front and back) plus
a live face scan.

## Tech stack

- Next.js 14 (App Router) + React 18 + TypeScript
- Tailwind CSS for styling, Framer Motion for animation
- Tesseract.js (bundled locally) for Emirates ID OCR
- MediaPipe Face Landmarker (bundled locally) for the face scan
- Zero external services: everything runs inside the app

## Run it locally

```bash
npm install        # or: bun install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

> `bun.lock` and `package-lock.json` are both included — use whichever matches
> your package manager (bun or npm).

## What's inside

```
src/
  app/            pages & API routes
    api/auth/     sign-up, login, session, rate limiting
    scan/         Emirates ID + face scan flow
    book/ queue/ pharmacy/ checkin/ insurance/ profile/ login/
  components/     UI components (navbar, scanner, forms, home sections)
  lib/            auth (scrypt + sessions), data store, clinic data
public/
  tesseract/      OCR engine + trained language data (needed for ID scan)
  mediapipe/      face landmark engine, WebAssembly builds
  models/         face_landmarker.model (needed for face scan)
  images/         site imagery and doctor portraits
```

## Data & accounts

- Accounts, sessions, and clinic state are stored as JSON under `.data/`,
  which the app creates automatically on first run.
- Passwords are hashed with scrypt (per-user random salt). Session tokens are
  stored hashed only.
- Login and sign-up are rate-limited per IP and per email.

Optional: point the app at another data folder by setting `DATA_DIR`.

## Notes

- Keep the whole `public/` folder: the ID scan and face scan load the OCR and
  face-landmark engines from `public/tesseract` and `public/mediapipe`, so
  removing them breaks check-in.
- `.data/` is runtime state (user accounts) and is intentionally not part of
  this archive.
