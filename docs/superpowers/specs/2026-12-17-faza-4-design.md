# Design: Phase 4 (voice, pictograms and members)

Source of truth: `aac-ploca-plan.md` (chapters 8, 9, 10.6, 10.8, 11.5, 11.6, 12, 14, 17).
This file records only what the plan leaves open or what we do differently.

## Intent
Staff give cards their own voice and use ready-made pictograms; an admin brings colleagues in without us.
**Done when** a card with a recording plays it, a card without one uses the synthesizer,
and an admin can add a new member who then sets a password and logs in.

## Already in place (phase 3)
Backend saves, replaces (`audio`) and removes (`audio: null`) card recordings; `playCard()` falls back to
the synthesizer; Login has "Zaboravljena lozinka" via `sendPasswordResetEmail`; `audioSchema` in `schemas.ts`.

## Non-goals
Changing a member's role, more than one institution per user, recordings for categories, deploy (phase 5).

## Approaches considered
- **Follow the plan, fill the gaps (chosen).** Routes and types are already fixed there.
- Search ARASAAC or upload audio straight from the browser: rejected, the plan keeps every write
  behind the backend, and a saved pictogram must not depend on ARASAAC being up.

## Decisions
- **Recording** (`recorder.ts` per plan 12.2): in the card form, Snimaj / Stop / Poslušaj / Ukloni snimku.
  Stops by itself after 10 s. No microphone or permission denied: a clear Croatian message, the form still saves.
  Saving sends `audio` only if it changed (new recording, or `null` to remove).
- **ARASAAC search:** `GET /api/arasaac/search?q=` calls `https://api.arasaac.org/v1/pictograms/hr/search/{q}`
  (checked: Croatian works). Returns at most 30 `ArasaacResult` with
  `imageUrl = https://static.arasaac.org/pictograms/{id}/{id}_300.png`. ARASAAC 404 (no hits) → `[]`;
  empty or >100-char `q` → 400; ARASAAC down → 502 "ARASAAC trenutno nije dostupan".
- **Saving a pictogram:** `saveImage` fetches the PNG (plan 10.6) and stores it in our Storage. Replaces the
  phase 3 "Piktogrami dolaze uskoro" 400.
- **Form:** image source switch "Fotografija | Piktogram" for cards and categories; the picker shows a search
  field and a grid of result buttons (alt = search word), the chosen one is the preview.
- **License:** attribution line "Piktogrami: Sergio Palao. Vlasništvo: Vlada Aragonije. Izvor: ARASAAC (CC BY-NC-SA)."
  under the picker and on Pregled.
- **Missing Croatian voice:** banner on Pregled and Postavke when `hasCroatianVoice()` is false
  (re-checked on `voiceschanged`), suggesting Microsoft Edge.
- **Members** (plan 10.8): routes behind `requireRole('admin')`; tab "Članovi" shown only to admins.
  List, add (email + role, then the frontend calls `sendPasswordResetEmail`), remove with confirmation.
  Removing yourself: 400. Email already used: 409.
- **Removed member loses access at once:** `requireAuth` uses `verifyIdToken(token, true)`, which also
  rejects tokens of deleted or revoked accounts (one extra Auth lookup per request; fine at our size).
- **Manual task for the user:** set the password email template language to Croatian
  (Authentication → Templates), added to `PROGRESS.md`.
- **Tests:** ARASAAC service tested with a stubbed `fetch`; member routes as emulator tests, including
  member → 403, other institution's uid → 404, and a deleted user's token → 401.
