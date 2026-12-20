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
(cd functions && cp .env.example .env.local)                  # upisati putanju do ključa (dolje)
```

Backend lokalno radi na **pravom** Firebase projektu (prijava, baza i slike su stvarni), pa treba ključ servisnog računa:
Firebase konzola → Project settings → Service accounts → Generate new private key. Spremite ga **izvan mape projekta**
(npr. `~/.firebase-keys/aac-web-app.json`) i upišite putanju u `functions/.env.local`. Ključ daje potpun pristup projektu: nikad u git, nikome ga ne šaljite.

Svaki dan, dva terminala:

```bash
# 1: backend na http://localhost:3000, sam se ponovno pokrene pri svakoj promjeni
cd functions && npm run dev

# 2: frontend na http://localhost:5173 (/api ide na backend)
cd frontend && npm run dev
```

### Nova ustanova

Računi se ne otvaraju u aplikaciji, nego skriptom (ustanova, prvi admin i početne kartice):

```bash
cd functions
npm run create-institution -- "Testni vrtić" vas-pravi@email.hr
```

Skripta ispiše link za postavljanje lozinke: otvorite ga, postavite lozinku i prijavite se. Koristite email kojem imate pristup.

### Testni podaci

```bash
cd functions
npm run seed
```

Napravi ustanovu "Testna ustanova" s oko 35 kartica u 7 kategorija i tri prijave, sve s lozinkom `123456` (emailovi se ne šalju):

| Email | Uloga |
|---|---|
| `admin@t.hr` | admin |
| `clan@t.hr` | član |
| `clan2@t.hr` | član |

Drugo pokretanje stane bez upisa. Podaci ostaju u pravom projektu: prije pravih korisnika promijenite lozinke ili obrišite ove račune (konzola → Authentication).

### Testovi

- `npm test` u `functions/` i u `frontend/`
- `npm run test:emulator` u `functions/`: uređivanje ploče sa slikama (Storage), članovi ustanove i provjera da svaka ustanova vidi i mijenja samo svoje podatke. Sam pokreće lokalne Firebase emulatore s izmišljenim projektom (`demo-aac-test`), pa testovi nikad ne diraju pravi projekt.

### Postavke uređaja

Broj stupaca, brzina govora, glas i PIN za izlaz iz ploče spremaju se u pregledniku (`localStorage`), pa vrijede samo za to računalo ili tablet.
Zaboravljen PIN: na ekranu za PIN odabrati "Zaboravljen PIN? Odjava"; odjava briše PIN, a ponovna prijava traži lozinku.

### Članovi, snimke i piktogrami

- **Članovi:** admin ih dodaje u dashboardu (kartica "Članovi"). Aplikacija novom članu pošalje email za postavljanje lozinke. Uklonjeni član gubi pristup odmah.
- **Vlastiti glas:** u formi kartice, snimka ili učitana zvučna datoteka (MP3, M4A, WAV...), najviše 10 sekundi. Učitanu datoteku preglednik pretvori u kratki wav (tišina na početku i kraju se odreže, od duže datoteke ostane početak). Mikrofon radi samo na `localhost`u ili HTTPS-u; učitavanje radi svugdje.
- **Piktogrami:** pretraga ARASAAC-a na hrvatskom; odabrani piktogram backend spremi u naš Storage. Licenca (CC BY-NC-SA) traži navođenje autora, koje je ispod pretrage i na Pregledu.
