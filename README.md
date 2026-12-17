# AAC-web-app
Web-based AAC (augmentative and alternative communication) board for people who can't speak: tap a picture card and it speaks in Croatian. Multi-institution system with dashboards for kindergartens, schools and care centers. React + TypeScript, Node/Express, Firebase.

## Pokretanje (lokalni razvoj)

Detalji su u `aac-ploca-plan.md` (poglavlje 16), a napredak u `PROGRESS.md`.

Jednom:

```bash
nvm use                      # Node 22 iz .nvmrc
npm install -g firebase-tools@15.33.0   # verzija 16 traži Javu 25; ova radi s Javom 21
(cd functions && npm install)
(cd frontend && npm install && cp .env.example .env.local)   # upisati vrijednosti iz Firebase konzole
```

Svaki dan, tri terminala:

```bash
# 1: backend se kompajlira pri svakoj promjeni (emulator pokreće functions/lib)
cd functions && npm run build:watch

# 2: emulatori (u korijenu projekta): backend 5001, prijava 9099, baza 8080, slike 9199
# Popis mora sadržavati sva četiri: servis bez emulatora ide na PRAVI projekt
firebase emulators:start --only functions,auth,firestore,storage

# 3: frontend na http://localhost:5173 (/api ide na emulator funkcija)
cd frontend && npm run dev
```

### Nova ustanova

Računi se ne otvaraju u aplikaciji, nego skriptom (ustanova, prvi admin i početne kartice). Emulatori moraju raditi:

```bash
cd functions
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
npm run create-institution -- "Testni vrtić" admin@test.hr
```

Skripta ispiše link za postavljanje lozinke. U emulatoru na njegov kraj dodajte `&newPassword=<lozinka>` i otvorite ga.
Emulatori pri gašenju brišu sve podatke, pa ustanovu nakon ponovnog pokretanja treba opet kreirati.

Za **pravi** projekt: bez gornjih varijabli, s postavljenim `GOOGLE_APPLICATION_CREDENTIALS` (plan, 10.8) i s `--production` na kraju naredbe.

### Testovi

- `npm test` u `functions/` i u `frontend/`
- `npm run test:emulator` u `functions/`: uređivanje ploče sa slikama (Storage), članovi ustanove i provjera da svaka ustanova vidi i mijenja samo svoje podatke. Sam pokreće zasebne emulatore (Auth, Firestore, Storage), pa razvojni mogu ostati upaljeni.

### Postavke uređaja

Broj stupaca, brzina govora, glas i PIN za izlaz iz ploče spremaju se u pregledniku (`localStorage`), pa vrijede samo za to računalo ili tablet.
Zaboravljen PIN: na ekranu za PIN odabrati "Zaboravljen PIN? Odjava"; odjava briše PIN, a ponovna prijava traži lozinku.

### Članovi, snimke i piktogrami

- **Članovi:** admin ih dodaje u dashboardu (kartica "Članovi"). Aplikacija novom članu pošalje email za postavljanje lozinke; u emulatoru se link ne šalje, nego ispiše u terminalu emulatora (na kraj dodati `&newPassword=<lozinka>`). Uklonjeni član gubi pristup odmah.
- **Snimljeni glas:** u formi kartice, najviše 10 sekundi. Mikrofon radi samo na `localhost`u ili HTTPS-u.
- **Piktogrami:** pretraga ARASAAC-a na hrvatskom; odabrani piktogram backend spremi u naš Storage. Licenca (CC BY-NC-SA) traži navođenje autora, koje je ispod pretrage i na Pregledu.
