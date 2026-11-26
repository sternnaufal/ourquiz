# FUPRE College of Computing CBT

A standalone, mobile-first Computer-Based Testing platform for creating, conducting, monitoring, and scoring departmental objective examinations.

## Main Features

- Protected administrator dashboard.
- Examination, question, image, and student management.
- Excel templates and imports for students and questions.
- Matriculation-number and surname student access.
- Full-exam and strict per-question timers.
- Question and option shuffling.
- Answer autosave and active-session resumption.
- Desktop fullscreen enforcement and browser-event warnings.
- Live pause, resume, inspection, and final submission controls.
- Automatic scoring, configurable result visibility, and CSV export.

## Requirements

- Node.js 20 or newer.
- pnpm 10 or newer.
- A Turso/libSQL database or a local SQLite file.

## Setup

1. Install dependencies:

   ```powershell
   pnpm install
   ```

2. Create `.env` from `.env.example` and provide a long random `AUTH_SECRET`.

3. For Turso, set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`. For local development, use:

   ```text
   DATABASE_URL=file:./local.db
   ```

4. Apply the database schema and create the first administrator:

   ```powershell
   pnpm db:push
   pnpm seed:admin
   ```

5. Start the application:

   ```powershell
   pnpm dev
   ```

Open `http://localhost:3000`. Administrator access is available from the homepage.

## Examination Workflow

1. Create an examination from the administrator dashboard.
2. Add or import questions and students.
3. Configure timing, warnings, retakes, result visibility, and device access.
4. Activate the examination and copy its public link.
5. Students sign in with their matriculation number and surname.
6. Monitor sessions and export results from the administrator area.

Per-question timing is forward-only. Moving to the next question locks the previous question, and expiration automatically advances the student. Desktop candidates must remain in fullscreen; mobile devices are exempt from fullscreen because browser support is inconsistent.

## Quality Checks

The automated tests use a temporary local database and do not modify the configured Turso database.

```powershell
pnpm type-check
pnpm lint
pnpm test
pnpm build
```

## Troubleshooting

- If login fails after setup, run `pnpm seed:admin` and confirm the bootstrap administrator values in `.env`.
- If the schema is missing, run `pnpm db:push` against the intended database.
- If a student cannot enter, confirm that the exam is active, within its time window, contains questions, permits the device, and still allows another attempt.
- If fullscreen cannot be entered on desktop, allow fullscreen permission for the site and retry.
