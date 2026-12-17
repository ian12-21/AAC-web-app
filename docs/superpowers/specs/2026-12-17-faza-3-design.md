# Design: Phase 3 (dashboard and editing)

Source of truth: `aac-ploca-plan.md` (chapters 8, 9, 10.2, 10.5–10.7, 11.3, 11.5, 11.6, 13–15, 17).
This file records only what the plan leaves open or what we do differently.

## Intent
Staff edit their own board instead of relying on us.
**Done when** an employee can create a new category with 3 cards without help.

## Non-goals
Voice recording, ARASAAC, missing-voice warning, members (phase 4); deploy (phase 5).

## Approaches considered
- **Follow the plan, fill the gaps (chosen).** Routes, data model and screens are already fixed there.
- Firestore/Storage directly from the client: rejected by the plan's security model (rules deny everything).

## Decisions
- **Backend:** zod (`schemas.ts`, `parseBody`), `POST/PATCH/DELETE` for `/api/categories` and `/api/cards`,
  images saved to Storage; a replaced or deleted image is removed via `imagePath` (null for starter emoji, nothing to delete).
  `type: 'arasaac'` images return 400 until phase 4.
- **Order:** one new route each, `PUT /api/categories/order` and `PUT /api/cards/order` with `{ ids: string[] }`,
  written in one batch. Every id must belong to the institution (and, for cards, to one category), else 400/404.
  New items get `order = max + 1`. UI: up/down buttons.
- **Delete category:** deletes its cards in one batch, then their files. The confirmation says how many cards go with it.
- **Card category change** via PATCH is allowed; the target category must exist in the institution.
- **Images:** a photo is required for new cards and categories; the browser shrinks it to 400 px JPEG.
- **Dashboard:** tabs Pregled (counts, "Pokreni ploču"), Kartice i kategorije, Postavke. Header: institution name, "Odjava".
- **Settings** (per device, `localStorage`): columns 2–6, speech rate, voice, optional 4-digit PIN.
- **Leaving the board:** hold ✕ for 3 s, then a PIN keypad if a PIN is set. Wrong PIN: message, stay on board.
  The board mode is kept in `sessionStorage`, so a page refresh does not bypass the PIN.
  Forgotten PIN: logging out and in again with the password clears it (the PIN screen offers no bypass).
- **After every edit** the dashboard calls `board.reload()` (plan ch. 13).
- **Tests:** emulator tests also run the Storage emulator; another institution's ids return 404 on PATCH/DELETE/order.
