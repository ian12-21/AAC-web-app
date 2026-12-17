# Design: Phase 2 (institutions, login, reading the board)

Source of truth: `aac-ploca-plan.md` (chapters 8, 9, 10.2–10.4, 10.7, 10.8, 11.3, 11.4, 11.6, 13, 17).
This file records only what the plan leaves open or what we do differently.

## Intent
Replace the 6 hard-coded cards with real accounts: staff log in, the backend reads their
institution from the token, and they see only that institution's board.
**Done when** two institutions exist in the emulator and each one's user sees only its own board.

## Non-goals
Editing, zod, Storage, dashboard settings, PIN (phase 3); ARASAAC, recording, members (phase 4); deploy (phase 5).

## Approaches considered
- **Follow the plan, fill the gaps (chosen).** Stack, routes and data model are already fixed there.
- Build the dashboard now: drags phase 3 in. Go straight from login to board: no place for logout.

## Decisions
- **After login:** `Dashboard.tsx` is a simple start page (institution name, "Pokreni ploču", "Odjava"). It grows in phase 3.
- **Leaving the board:** hold a corner button for 3 s (the plan's alternative to the PIN). Works with Enter/Space too.
- **`createInstitution.ts`:** refuses to run unless both emulator variables are set or `--production` is passed.
  Creates the user first, writes everything else in one batch, and deletes the user if that fails.
- **Starter cards** use emoji images (SVG data URL, `imagePath: null`), so Storage is not needed yet.
  Osnovno: Da, Ne, Voda, Hrana, Boli me, WC. Hrana i piće: Jabuka, Kruh, Mlijeko, Sok.
  Osjećaji: Veselje, Tuga, Ljutnja, Strah. "Hrana" says "Želim jesti" ("Gladan sam" is masculine only).
- **Passwords:** "Zaboravljena lozinka" on the login page; Firebase's own page sets the password.
  The message is the same whether or not the account exists.
- **Tests:** isolation test on separate emulators (`firebase.test.json`, project `demo-aac-test`),
  so it can run next to the development emulators and can never reach the real project.
