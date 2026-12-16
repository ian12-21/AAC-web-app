# AAC-web-app
Web-based AAC (augmentative and alternative communication) board for people who can't speak: tap a picture card and it speaks in Croatian. Multi-institution system with dashboards for kindergartens, schools and care centers. React + TypeScript, Node/Express, Firebase.

## Pokretanje (lokalni razvoj)

Detalji su u `aac-ploca-plan.md` (poglavlje 16), a napredak u `PROGRESS.md`.

Jednom:

```bash
nvm use                      # Node 22 iz .nvmrc
npm install -g firebase-tools
(cd functions && npm install)
(cd frontend && npm install && cp .env.example .env.local)   # upisati vrijednosti iz Firebase konzole
```

Svaki dan, tri terminala:

```bash
# 1: backend se kompajlira pri svakoj promjeni (emulator pokreće functions/lib)
cd functions && npm run build:watch

# 2: emulatori (u korijenu projekta), UI na http://127.0.0.1:4000
firebase emulators:start

# 3: frontend na http://localhost:5173 (/api ide na emulator funkcija)
cd frontend && npm run dev
```

Testovi: `npm test` u `functions/` i u `frontend/`.
