# Napredak projekta

Ovdje pratimo što je napravljeno. Detalji svake faze su u `aac-ploca-plan.md` (poglavlje 17).
Kad nešto završite, označite `[x]` u istom commitu u kojem je posao napravljen.

## Na korisniku (ručno)

- [x] Kreirati Firebase projekt (Authentication: Email/Password, Firestore, Storage u `us-central1`)
- [x] Prebaciti projekt na **Blaze** plan
- [ ] Postaviti **budget alert** (npr. 1 €)
- [x] Upisati ID projekta u `.firebaserc` (umjesto `demo-aac`) i u `frontend/vite.config.ts` (`PROJECT_ID`)
- [x] Kopirati `frontend/.env.example` u `frontend/.env.local` i upisati vrijednosti iz konzole
- [ ] Postaviti hrvatski jezik predloška emaila za lozinku (Authentication → Templates → jezik predloška)
- [ ] Provjeriti hrvatske glasove u preglednicima: `speechSynthesis.getVoices().filter(v => v.lang.startsWith('hr'))`

## Faza 0: Priprema

- [x] Verzija Nodea u `.nvmrc` (22)
- [x] `firebase.json`, `.firebaserc`, pravila za Firestore i Storage (sve zabranjeno klijentima)
- [x] Backend (`functions/`): TypeScript strict, `package.json` po planu
- [x] Zajednički API ugovor `functions/src/types/api.ts`
- [x] Frontend (`frontend/`): Vite + React + TS, alias `@shared`
- [x] Emulatori se pokreću
- **Gotovo kad:** oboje imate pokrenute emulatore i frontend, `tsc` prolazi u oba projekta, i znate koje glasove imate.

## Faza 1: MVP bez backenda

- [x] Backend: `GET /api/health` kroz emulator i Vite proxy
- [x] Govor (`speech.ts`) i zaštita od dvostrukog klika
- [x] Frontend: 6 kartica u kodu, klik izgovara riječ, CSS Grid
- **Gotovo kad:** možete korisniku pokazati 6 kartica koje govore. **Ovo nosite na prvi susret.**

## Faza 2: Ustanove, prijava i čitanje ploče

- [x] `createInstitution.ts` s početnim karticama
- [x] `requireAuth` s custom claimsima, `GET /api/me`, `GET /api/board`
- [x] Login, postavljanje lozinke, `api.ts`, `useApi`
- [x] Ploča s kategorijama i gumbom "Natrag"
- **Gotovo kad:** u emulatoru postoje dvije ustanove, i prijavljeni iz svake vidi samo svoju ploču.

## Faza 3: Dashboard i uređivanje

- [x] zod sheme, `POST/PATCH/DELETE` za kartice i kategorije
- [x] Spremanje i brisanje slika
- [x] Dashboard (pregled, kartice i kategorije, postavke), PIN za izlaz iz ploče
- [x] Forma kartice, upload fotografije sa smanjivanjem, redoslijed
- **Gotovo kad:** zaposlenik ustanove može sam napraviti novu kategoriju s 3 kartice.

## Faza 4: Glas, piktogrami i članovi

- [x] Snimanje glasa, `playCard()` s fallbackom na sintetizator
- [x] ARASAAC pretraga
- [x] Upozorenje ako nema hrvatskog glasa
- [x] Članovi ustanove (`/api/members`, dio dashboarda "Članovi")
- **Gotovo kad:** kartica sa snimkom pušta snimku, kartica bez nje sintetizator, a admin može dodati novog člana koji se zatim sam prijavi.

## Faza 5: Objava i dorada s korisnikom

- [ ] `firebase deploy`, testiranje na računalu korisnika
- [ ] Popravci prema povratnim informacijama, pristupačnost
  - [x] Učitavanje gotove zvučne datoteke za karticu (sintetizator ne zvuči dobro): preglednik je pretvori u kratki wav
  - [x] Brzi uzastopni dodiri ne puštaju dvije snimke odjednom (novi dodir zaustavi staru)
- [ ] Priprema prezentacije i demonstracije
- **Gotovo kad:** korisnik aplikaciju stvarno koristi.

## Faza 6: Isporuka i izvještaj

- [ ] Upute za zaposlenike ustanove
- [ ] Isporuka korisniku
- [ ] Izvještaj o projektu
