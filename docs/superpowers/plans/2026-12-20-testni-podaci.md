# Test Data (seed script) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `npm run seed` creates "Testna ustanova" in the real project with ~35 cards and three password-ready logins.

**Architecture:** Logic in `services/seed.ts` (takes `Auth` and `Firestore`, so the emulator tests can call it);
a thin CLI in `scripts/seed.ts` like `createInstitution.ts`. Reuses `createInstitution` and `emojiImage`.

**Tech Stack:** TypeScript, firebase-admin, node:test with Firebase emulators.

**Spec:** `docs/superpowers/specs/2026-12-20-testni-podaci-design.md`

## Global Constraints

- Institution name `Testna ustanova`; password `123456` for every account.
- Accounts: `admin@t.hr` (admin), `clan@t.hr` (member), `clan2@t.hr` (member).
- Extra categories, in this order after the starter ones: Igra, Ljudi, Mjesta, Odjeća, 5–6 cards each; at least
  one card has `speakText` different from its label. Card and category docs have the same fields as in
  `services/institutions.ts`.
- No emails are sent; no Storage files are written.
- Code comments and console output in Croatian, as in the rest of `functions/`.

## Review Focus

- One of the three emails already exists (second run): nothing at all is written, clear Croatian message → test in Task 1.
- Members must be able to log in and see the board: claims `{ institutionId, role: 'member' }` and a `members` doc → test in Task 1.
- Extra categories must come after the starter ones (`order` 3..6) → test in Task 1.

---

### Task 1: Seed service, CLI and docs

**Files:**
- Create: `functions/src/services/seed.ts`
- Create: `functions/src/scripts/seed.ts`
- Create: `functions/src/seed.emulator.ts`
- Modify: `functions/package.json` (script `"seed": "tsx src/scripts/seed.ts"`)
- Modify: `README.md` (short "Testni podaci" section under "Nova ustanova")

**Interfaces:**
- Produces: `seedTestInstitution(auth: Auth, db: Firestore): Promise<{ institutionId: string }>`,
  exported constants `SEED_PASSWORD = '123456'`, `SEED_INSTITUTION = 'Testna ustanova'`,
  `SEED_USERS: { email: string; role: Role }[]`.

- [ ] **Step 1: Write the failing emulator tests** in `functions/src/seed.emulator.ts`

```ts
it('creates the institution, three logins and the extra categories', async () => {
  const { institutionId } = await seedTestInstitution(auth, db);
  for (const { email, role } of SEED_USERS) {
    const user = await auth.getUserByEmail(email);
    assert.deepEqual(user.customClaims, { institutionId, role });
    const member = await db.doc(`institutions/${institutionId}/members/${user.uid}`).get();
    assert.equal(member.data()?.role, role);
  }
  // logging in with SEED_PASSWORD through the Auth emulator returns an idToken (same fetch as testing/emulator.ts)
  const cats = await db.collection(`institutions/${institutionId}/categories`).orderBy('order').get();
  assert.deepEqual(cats.docs.slice(3).map(d => d.data().name), ['Igra', 'Ljudi', 'Mjesta', 'Odjeća']);
  assert.deepEqual(cats.docs.map(d => d.data().order), [0, 1, 2, 3, 4, 5, 6]);
  const cards = await db.collection(`institutions/${institutionId}/cards`).get();
  assert.ok(cards.size >= 34);
});

it('second run throws and writes nothing', async () => {
  const before = (await db.collection('institutions').get()).size;
  await assert.rejects(seedTestInstitution(auth, db), /već postoj/);
  assert.equal((await db.collection('institutions').get()).size, before);
});
```

- [ ] **Step 2: Run** `npm run test:emulator` in `functions/`. Expected: FAIL, `seed.js` not found.

- [ ] **Step 3: Implement `services/seed.ts`.** First check all three emails with `auth.getUsers([{ email }...])`;
  if any is found throw `Error('Testni korisnici već postoje: …')` before writing. Then `createInstitution` with
  `admin@t.hr`; create the two members with `auth.createUser({ email, password })`, claims and `members` doc
  as `routes/members.ts` does; set the admin's password with `auth.updateUser`; add the 4 categories and their
  cards in one batch with `emojiImage`, category `order` 3..6.

- [ ] **Step 4: Run** `npm run test:emulator`. Expected: all pass, including the existing suites.

- [ ] **Step 5: CLI and docs.** `scripts/seed.ts`: imports `dev/env.js` first, `initializeApp({ projectId })`,
  calls the service, prints the institution ID, project and a table of the three logins with the password.
  Add the `seed` npm script and a README section (command, logins, "promijenite ili obrišite ove račune prije
  pravih korisnika").

- [ ] **Step 6: Typecheck and unit tests.** `npm run build && npm test` in `functions/`. Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add functions/src/services/seed.ts functions/src/scripts/seed.ts functions/src/seed.emulator.ts functions/package.json README.md
git commit -m "feat(functions): seed script for a test institution with three logins"
```
