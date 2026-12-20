# Design: test data (seed script)

## Intent
Before deploying (phase 5), try the app by hand on realistic data: a fuller board and logins for every role,
without waiting for password emails. The data stays in the project after testing (no wipe step).

## Non-goals
Deleting the data, a second institution (isolation is covered by `npm run test:emulator`),
photos, recordings or ARASAAC pictograms (added by hand in the app, which tests that part).

## Approaches considered
- **New script reusing `createInstitution` (chosen).** Same shape as a real institution, little new code.
- JSON fixtures with a generic import tool: rejected, duplicates the institution logic for one use.

## Decisions
- `npm run seed` → `functions/src/scripts/seed.ts`, writes to the real project via `dev/env.ts` (needs the key in
  `functions/.env.local`).
- Institution **"Testna ustanova"** made with `createInstitution` (3 starter categories, 14 cards), plus 4 more
  categories with 5–6 emoji cards each: Igra, Ljudi, Mjesta, Odjeća (~35 cards). Some cards have `speakText`
  different from the label.
- Accounts, password `123456` for all, set directly (no emails sent):
  `admin@t.hr` (admin), `clan@t.hr` (member), `clan2@t.hr` (member).
  Members get custom claims and a `members` doc exactly like ones added through `/api/members`.
- Run twice: stops before writing anything if any of the three emails already exists.
- Prints the institution ID and the logins at the end.
- Known trade-off: weak passwords in the real project, limited to the test institution. Delete the accounts or
  change their passwords in the console before real users arrive.
