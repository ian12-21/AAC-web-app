# Komunikacijska ploča sa sličicama (AAC web aplikacija)

Projekt iz kolegija **Asistivna tehnologija**, Tehnički fakultet u Rijeci.
Tim: 2 osobe. Tip projekta: softverski (web aplikacija).

**Stack:** React + TypeScript (frontend), Node.js + Express + TypeScript (backend na Cloud Functions), Firebase (Auth, Firestore, Cloud Storage, Hosting).

> Svi primjeri koda u ovom dokumentu provjereni su kompajlerom (`tsc`, strict način) s verzijama: TypeScript 7.0, Express 5.3, firebase-admin 14.7, firebase-functions 7.4, zod 4.6, React 19.3, firebase 13.5 i Vite 8.4.

---

## Sadržaj

1. [O projektu](#1-o-projektu)
2. [Što je AAC](#2-što-je-aac)
3. [Arhitektura](#3-arhitektura)
4. [Tehnologije i zašto baš one](#4-tehnologije-i-zašto-baš-one)
5. [Postavljanje projekta](#5-postavljanje-projekta)
6. [Struktura projekta](#6-struktura-projekta)
7. [TypeScript u projektu](#7-typescript-u-projektu)
8. [Model podataka](#8-model-podataka)
9. [API ugovor](#9-api-ugovor)
10. [Backend (Node + Express)](#10-backend-node--express)
11. [Frontend (React)](#11-frontend-react)
12. [Govor: sintetizator i snimljeni glas](#12-govor-sintetizator-i-snimljeni-glas)
13. [Učitavanje i prikaz ploče](#13-učitavanje-i-prikaz-ploče)
14. [Sigurnost i privatnost](#14-sigurnost-i-privatnost)
15. [Pristupačnost](#15-pristupačnost)
16. [Lokalni razvoj i objava](#16-lokalni-razvoj-i-objava)
17. [Plan rada po fazama](#17-plan-rada-po-fazama)
18. [Podjela posla u paru](#18-podjela-posla-u-paru)
19. [Rad s korisnikom](#19-rad-s-korisnikom)
20. [Česte zamke](#20-česte-zamke)
21. [Moguća proširenja](#21-moguća-proširenja)
22. [Korisni linkovi](#22-korisni-linkovi)

---

## 1. O projektu

**Problem:** neke osobe (najčešće djeca s teškoćama u razvoju, ali i odrasli nakon moždanog udara, s ALS-om, cerebralnom paralizom...) ne mogu govoriti ili govore vrlo nerazgovjetno. Teško izraze i najosnovnije potrebe poput "žedan sam" ili "boli me".

**Rješenje:** web aplikacija koja prikazuje mrežu velikih sličica. Kad korisnik klikne sličicu, aplikacija naglas izgovori riječ ili rečenicu na hrvatskom.

Isti sustav koristi **više ustanova** (vrtići, škole, udruge, centri). Svaka ustanova ima svoje zaposlenike s računima, svoje kartice i svoj **dashboard** u kojem uređuje kartice, kategorije i članove. Kad se zaposlenik prijavi, vidi samo podatke svoje ustanove. Iz dashboarda pokreće ploču za dijete.

**Cilj** (s prvog predavanja): veća samostalnost osobe. Korisnik može sam reći što želi, umjesto da drugi pogađaju.

---

## 2. Što je AAC

**AAC** (*Augmentative and Alternative Communication*, hrv. *potpomognuta komunikacija*) su svi načini komunikacije koji nadopunjuju ili zamjenjuju govor: geste, ploče sa sličicama, uređaji koji govore...

Naša aplikacija je **"high-tech" AAC**: elektronička ploča koja govori. Komercijalne verzije (Tobii Dynavox, Proloquo2Go) koštaju stotine eura, a naša je besplatna i na hrvatskom.

| Pojam | Značenje |
|---|---|
| **Kartica / simbol** | Jedna sličica s natpisom koja nešto izgovara |
| **Kategorija** | Skupina kartica (Hrana, Osjećaji, Ljudi...) |
| **Ploča** | Sve kategorije i kartice jedne ustanove |
| **Piktogram** | Pojednostavljeni crtež koji predstavlja pojam |
| **Sklopka (switch)** | Veliki gumb za korisnike koji ne mogu koristiti miš |
| **Ustanova** | Vrtić, škola, udruga ili centar koji koristi sustav; ima svoje članove i svoje kartice |
| **Član** | Zaposlenik ustanove s računom, s ulogom `admin` ili `member` |

---

## 3. Arhitektura

```
┌─────────────────────────────────────────────┐
│  REACT + TS (Firebase Hosting)              │
│                                             │
│  Ploča (za dijete) ◄── GET /api/board       │
│  Dashboard         ──► POST / PATCH / DELETE│
│  Govor (Web Speech API, u pregledniku)      │
│  Prijava (Firebase Auth, client SDK)        │
└───────────────┬─────────────────────────────┘
                │  /api/...   Authorization: Bearer <token>
                │  (oblik podataka: types/api.ts, dijele ga obje strane)
                ▼
┌─────────────────────────────────────────────┐
│  NODE.JS + EXPRESS + TS (Cloud Functions)   │
│  - provjera tokena: tko je i iz koje ustanove│
│  - provjera uloge (admin / member)          │
│  - validacija podataka (zod)                │
│  - spremanje slika i zvuka                  │
└──────┬───────────────────────┬──────────────┘
       │ firebase-admin        │
       ▼                       ▼
  Firestore               Cloud Storage
  institutions/{id}/      institutions/{id}/
  (članovi, kategorije,   (slike, snimke glasa)
   kartice)
```

**Ključne odluke:**
- **Samo backend razgovara s bazom i storageom.** Frontend koristi Firebase SDK isključivo za prijavu. Sve ostalo ide preko našeg API-ja.
- **Govor radi u pregledniku**, ne na serveru. Brže je i ne troši ništa.
- **Sve je u oblaku.** Kartice i kategorije su u Firestoreu, slike i snimke glasa u Cloud Storageu. Frontend ne sprema ploču kod sebe (samo male postavke u `localStorage`), pa je ploča ista na svakom računalu na koje se zaposlenik ustanove prijavi.
- **Svaka ustanova ima svoj prostor.** Backend iz tokena prijavljenog korisnika pročita kojoj ustanovi pripada i radi samo s njezinim podacima (poglavlja 8 i 10.4).
- **Jedan API ugovor za obje strane.** Oblik svih zahtjeva i odgovora zapisan je kao TypeScript tipovi koje koriste i frontend i backend (poglavlje 7).
- **Firebase Hosting preusmjerava `/api/**` na Express funkciju.** Frontend i backend su na istoj domeni, pa nema CORS problema.

---

## 4. Tehnologije i zašto baš one

### Zajedničko
| Tehnologija | Čemu služi | Zašto |
|---|---|---|
| **TypeScript (strict)** | Tipovi u cijelom projektu | Greške vidite u editoru, a ne kod korisnika; API ugovor postaje kod; autocomplete svugdje |

### Frontend
| Tehnologija | Čemu služi | Zašto |
|---|---|---|
| **React + Vite** | Korisničko sučelje | Najtraženija frontend biblioteka; Vite ima gotov React + TS predložak |
| **firebase** (client SDK) | Samo prijava (Auth) | Gotova, sigurna prijava; ne pišemo sami lozinke i sesije |
| **Web Speech API** | Tekst u govor | Ugrađen u preglednik, besplatan |
| **MediaRecorder API** | Snimanje glasa (terapeuta, roditelja) | Ugrađen u preglednik |
| **Obični CSS (Grid)** | Izgled | Mreža kartica je točno ono za što je CSS Grid napravljen |

### Backend
| Tehnologija | Čemu služi | Zašto |
|---|---|---|
| **Node.js + Express 5** | REST API | Standard za Node backend; Express 5 sam hvata greške iz `async` funkcija |
| **zod** | Provjera podataka koji stižu na API | Jedna shema daje i provjeru pri izvođenju i TypeScript tip |
| **tsx** | Pokretanje TS skripti bez kompajliranja | Za skriptu koja kreira ustanove |
| **Cloud Functions (2nd gen)** | Hosting backenda | Na istoj platformi kao sve ostalo, nema servera za održavanje |
| **firebase-admin** | Pristup Firestoreu, Storageu i provjera tokena | Službeni SDK za server |
| **Firestore** | Baza (NoSQL, dokumenti) | Bez sheme, jednostavna, dobro se uklapa s JSON-om |
| **Cloud Storage** | Slike i snimke | Baza nije mjesto za datoteke |
| **ARASAAC** | Gotovi piktogrami | Tisuće besplatnih AAC sličica s javnim API-jem |

**Što namjerno NE koristimo:** React Router (imamo par ekrana, dovoljan je `useState`), Redux, UI biblioteke, ORM. Pravilo: **ne dodajemo biblioteku dok nam stvarno ne zatreba.**

---

## 5. Postavljanje projekta

### 5.1 Cijena (pročitati prije svega!)

Cloud Storage i Cloud Functions zahtijevaju **Blaze plan** (plaćanje po potrošnji, treba unijeti karticu). Besplatna kvota i dalje vrijedi, pa studentski projekt realno ne bi trebao ništa koštati, ali:

1. **Odmah postavite budget alert** u Google Cloud konzoli (Billing → Budgets & alerts), npr. na 1 €.
2. Za razvoj koristite **Firebase Emulator Suite** (poglavlje 16). Lokalno sve radi besplatno i ne dirate pravi projekt.
3. Za Storage odaberite lokaciju **`us-central1`** (ili `us-east1` / `us-west1`). Besplatna kvota za Cloud Storage vrijedi samo u tim regijama. Neka i funkcije budu u `us-central1`, tako je najjednostavnije.

> **Alternativa bez kartice:** slike i zvuk na Cloudinaryju (besplatni plan), Express backend na Renderu (besplatni plan "zaspi" nakon neaktivnosti, pa prvi zahtjev zna trajati i do minute), a Firestore i Auth ostaju na besplatnom Spark planu. Arhitektura je ista, mijenja se samo gdje se spremaju datoteke i gdje živi backend.

### 5.2 Firebase

1. Na https://console.firebase.google.com kreirajte projekt.
2. **Authentication** → Sign-in method → uključite **Email/Password**.
3. **Firestore Database** → Create database (production mode).
4. **Storage** → Get started (lokacija `us-central1`).
5. Prebacite projekt na **Blaze** plan i postavite budget alert.
6. Instalirajte Firebase CLI i prijavite se:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
7. U korijenu projekta:
   ```bash
   firebase init
   ```
   Odaberite: **Firestore, Functions, Hosting, Storage, Emulators**.
   - Functions: **TypeScript**, ESLint da
   - Hosting: public directory `frontend/dist`, single-page app **da**
   - Emulators: Auth, Functions, Firestore, Storage, Hosting

   Za TypeScript `firebase init` sam doda korak koji prije svake objave kompajlira backend (`predeploy: npm run build`).

### 5.3 TypeScript postavke

**Backend.** `firebase init` generira `functions/tsconfig.json`; zamijenite ga ovim, da obojica imate iste, stroge postavke:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "lib",
    "rootDir": "src",
    "strict": true,
    "noUnusedLocals": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "sourceMap": true
  },
  "include": ["src"]
}
```

U `functions/package.json` dodajte, odnosno provjerite:

```json
{
  "type": "module",
  "main": "lib/index.js",
  "engines": { "node": "22" },
  "scripts": {
    "build": "tsc",
    "build:watch": "tsc --watch",
    "create-institution": "tsx src/scripts/createInstitution.ts"
  }
}
```

- `"type": "module"` + `"module": "NodeNext"` = moderni ES moduli (`import`/`export`) i u Nodeu.
- Kompajlirani JavaScript ide u `lib/`, a Cloud Functions pokreće `lib/index.js`.

**Frontend.** Vite predložak za React + TypeScript već ima stroge postavke (poglavlje 11.1).

### 5.4 .gitignore

```
node_modules/
functions/lib/
frontend/dist/
.env.local
*-firebase-adminsdk-*.json
```

`functions/lib/` se generira iz koda, pa ne ide u repozitorij. Zadnji redak štiti od slučajnog dodavanja ključa servisnog računa (poglavlje 10.8).

---

## 6. Struktura projekta

```
aac-ploca/
├── firebase.json                 # konfiguracija Hostinga, Functions, Emulatora
├── .firebaserc                   # ID Firebase projekta
├── firestore.rules
├── storage.rules
│
├── functions/                    # ── BACKEND ──
│   ├── package.json
│   ├── tsconfig.json
│   ├── lib/                      # kompajlirani JS (generira se)
│   └── src/
│       ├── index.ts              # izvoz Express aplikacije kao funkcije
│       ├── app.ts                # Express aplikacija, rute, greške
│       ├── firebase.ts           # firebase-admin + institutionCol()
│       ├── http.ts               # HttpError, parseBody()
│       ├── schemas.ts            # zod sheme za provjeru zahtjeva
│       ├── mappers.ts            # dokument iz baze → API tip
│       ├── types/
│       │   ├── api.ts            # ★ API ugovor (dijeli se s frontendom)
│       │   ├── db.ts             # izgled dokumenata u Firestoreu
│       │   └── express.d.ts      # dodaje req.user
│       ├── middleware/
│       │   └── auth.ts           # token, ustanova, uloga
│       ├── routes/
│       │   ├── me.ts
│       │   ├── board.ts
│       │   ├── categories.ts
│       │   ├── cards.ts
│       │   ├── arasaac.ts
│       │   └── members.ts        # samo admin
│       ├── services/
│       │   ├── storage.ts        # spremanje i brisanje datoteka
│       │   └── arasaac.ts        # dohvat piktograma
│       └── scripts/
│           └── createInstitution.ts  # nova ustanova + prvi admin
│
└── frontend/                     # ── FRONTEND ──
    ├── package.json
    ├── tsconfig.app.json         # + alias @shared
    ├── vite.config.ts
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx               # prijava → dashboard ili ploča
        ├── env.d.ts              # tipovi za .env varijable
        ├── firebase.ts           # Firebase client (samo Auth)
        ├── api.ts                # tipizirani API klijent
        ├── useApi.ts             # generički hook za učitavanje podataka
        ├── speech.ts             # govor
        ├── recorder.ts           # snimanje glasa
        ├── utils/
        │   └── image.ts          # smanjivanje slika, Blob → base64
        ├── components/
        │   ├── auth/             # Login, postavljanje lozinke
        │   ├── board/            # PLOČA (za dijete)
        │   └── dashboard/        # DASHBOARD USTANOVE (pregled, kartice, članovi, postavke)
        └── styles/
            └── app.css
```

**Princip:** logika koja ne ovisi o Reactu (`api.ts`, `speech.ts`, `recorder.ts`...) je u zasebnim datotekama, a komponente samo prikazuju podatke i pozivaju te funkcije. Na backendu je isto: rute primaju zahtjev, a rad sa Storageom i ARASAAC-om je u `services/`.

---

## 7. TypeScript u projektu

### 7.1 Zašto

- **Greške vidite odmah**, u editoru, a ne tek kad aplikacija pukne kod korisnika. Kod AAC aplikacije to je bitno: greška znači da dijete ne može "reći" ono što želi.
- **API ugovor postaje kod.** Umjesto tablice u dokumentu koju se netko zaboravi držati, oblik podataka je zapisan u tipovima. Ako backend promijeni polje, frontend se više ne kompajlira i točno pokazuje gdje treba prilagoditi.
- **Autocomplete svugdje:** `card.` i editor ponudi sva polja kartice.

Oba projekta koriste **strict** način. Nemojte ga gasiti kad vas tipovi "gnjave": te poruke su upravo greške koje biste inače našli tek kod korisnika.

### 7.2 Dijeljeni tipovi

```
            functions/src/types/api.ts      ← jedan izvor istine
               ▲                    ▲
     import    │                    │   import type (nestane pri buildu)
               │                    │
          BACKEND               FRONTEND  (kao '@shared/api')
```

**Zašto datoteka živi u backendu?** Cloud Functions pri objavi šalje samo mapu `functions/`, pa sve što backend uvozi mora biti unutra. Frontend je uvozi s `import type`, a takav import pri buildu potpuno nestane: tipovi postoje samo dok pišete kod, a u preglednik ne ide ništa iz backenda.

Zato u `types/api.ts` smiju biti **samo tipovi** (`interface`, `type`), bez funkcija i varijabli.

### 7.3 Granice sustava

Podaci koji dolaze izvana (tijelo zahtjeva, odgovor s mreže, dokument iz baze) za TypeScript su nepoznati. Pravilo u projektu:

| Gdje | Što radimo |
|---|---|
| **Zahtjev stiže na backend** | provjera **zod** shemom (`parseBody`), nikad samo `as` |
| **Čitanje iz Firestorea** | `as CardDoc`, jer u bazu upisuje samo naš backend, i to nakon provjere |
| **Odgovor API-ja na frontendu** | `as T` u jednoj funkciji (`request<T>`), jer odgovor šalje naš backend |
| **`any`** | ne koristimo; kad stvarno ne znamo tip, pišemo `unknown` i provjerimo ga |

### 7.4 Diskriminirane unije

Slika kartice je **ili** vlastita fotografija **ili** ARASAAC piktogram. Polje `type` razlikuje ta dva slučaja:

```ts
export type ImageInput =
  | { type: 'upload'; base64: string; contentType: 'image/jpeg' | 'image/png' }
  | { type: 'arasaac'; id: number };
```

Kad kod provjeri `image.type === 'arasaac'`, TypeScript zna da postoji `image.id`, a u drugoj grani da postoji `image.base64`. Nemoguće je napraviti sliku koja ima oboje ili ništa. Ovaj obrazac vrijedi zapamtiti: koristi se posvuda.

---

## 8. Model podataka

### 8.1 Firestore

Sve je organizirano po ustanovama:

```
institutions/{institutionId}                  // ustanova
institutions/{institutionId}/members/{uid}    // članovi (zaposlenici)
institutions/{institutionId}/categories/{id}
institutions/{institutionId}/cards/{id}
```

| Uloga | Može |
|---|---|
| `member` | uređivati kartice i kategorije, pokretati ploču |
| `admin` | sve što i `member`, plus dodavati i uklanjati članove |

**Zašto podkolekcije ispod ustanove, a ne jedna velika kolekcija `cards` s poljem `institutionId`?** Kod velike kolekcije svaki upit mora imati filter `where('institutionId', '==', ...)`, i ako ga netko jednom zaboravi, ustanova vidi tuđe kartice. Kad je ustanova dio **putanje**, backend sastavi putanju iz tokena i do tuđih podataka jednostavno ne može doći. Izolacija je ugrađena u samu strukturu.

Kako dokumenti izgledaju u bazi:

```ts
// functions/src/types/db.ts
// Kako dokumenti izgledaju u Firestoreu (samo backend ih vidi).
import type { Timestamp } from 'firebase-admin/firestore';
import type { Card, Category, Role } from './api.js';

export interface InstitutionDoc {
  name: string;
  createdAt: Timestamp;
}

export interface MemberDoc {
  email: string;
  role: Role;
  createdAt: Timestamp;
}

// Isto što i API tip, plus interna polja koja frontend ne treba
export type CategoryDoc = Omit<Category, 'id'> & {
  imagePath: string;   // putanja u Storageu, za brisanje
  createdAt: Timestamp;
};

export type CardDoc = Omit<Card, 'id'> & {
  imagePath: string;
  audioPath: string | null;
  createdAt: Timestamp;
};
```

- **`speakText` odvojeno od `label`:** na kartici piše "Voda", ali korisnik možda želi da se izgovori "Želim vode, molim".
- **`order`:** korisnici pamte *položaj* kartice. Redoslijed mora biti stabilan i pod kontrolom ustanove.
- **`imagePath` uz `imageUrl`:** URL služi za prikaz, a putanja za brisanje datoteke kad se kartica obriše. Inače u Storageu ostaju "siročad" datoteke.

**Postavke** (broj stupaca, brzina govora, glas, PIN) vezane su uz uređaj, pa ih frontend drži u `localStorage`.

### 8.2 Cloud Storage

```
institutions/{institutionId}/images/{uuid}.jpg
institutions/{institutionId}/audio/{uuid}.webm   # snimka (Chrome, Edge); Safari: .m4a
institutions/{institutionId}/audio/{uuid}.wav    # učitana datoteka (poglavlje 12.3)
```

---

## 9. API ugovor

Sve rute zahtijevaju header `Authorization: Bearer <Firebase ID token>` i rade **isključivo s podacima ustanove prijavljenog korisnika**. Ustanova se nikad ne šalje u zahtjevu, backend je čita iz tokena.

| Metoda | Ruta | Tijelo zahtjeva | Odgovor |
|---|---|---|---|
| GET | `/api/me` | | `Me` |
| GET | `/api/board` | | `Board` (sve kategorije i kartice) |
| POST | `/api/categories` | `CreateCategoryRequest` | `Category` |
| PATCH | `/api/categories/:id` | `UpdateCategoryRequest` | `Category` |
| DELETE | `/api/categories/:id` | | `204` (briše i sve njene kartice) |
| POST | `/api/cards` | `CreateCardRequest` | `Card` |
| PATCH | `/api/cards/:id` | `UpdateCardRequest` | `Card` |
| DELETE | `/api/cards/:id` | | `204` |
| GET | `/api/arasaac/search?q=water` | | `ArasaacResult[]` |
| GET | `/api/members` | | `Member[]` (**samo admin**) |
| POST | `/api/members` | `AddMemberRequest` | `Member` (**samo admin**) |
| DELETE | `/api/members/:uid` | | `204` (**samo admin**) |

Tipovi iz tablice zapisani su u kodu. **Ovo je datoteka koju pišete zajedno prvi dan**:

```ts
// functions/src/types/api.ts
// API ugovor između frontenda i backenda.
// Samo tipovi: frontend ih uvozi s `import type`, pa pri buildu nestanu.

export type Role = 'admin' | 'member';

export interface Category {
  id: string;
  name: string;
  imageUrl: string;
  order: number;
}

export interface Card {
  id: string;
  categoryId: string;
  label: string;            // tekst na kartici
  speakText: string | null; // što se izgovara, ako se razlikuje od natpisa
  imageUrl: string;
  audioUrl: string | null;  // snimljeni glas
  order: number;
}

export interface Board {
  categories: Category[];
  cards: Card[];
}

export interface Me {
  email: string;
  role: Role;
  institution: { id: string; name: string };
}

export interface Member {
  uid: string;
  email: string;
  role: Role;
}

// Slika je ILI vlastita fotografija ILI ARASAAC piktogram
export type ImageInput =
  | { type: 'upload'; base64: string; contentType: 'image/jpeg' | 'image/png' }
  | { type: 'arasaac'; id: number };

export interface AudioInput {
  base64: string;
  contentType: 'audio/webm' | 'audio/mp4' | 'audio/wav'; // wav: učitana datoteka
}

export interface CreateCardRequest {
  categoryId: string;
  label: string;
  speakText?: string;
  order: number;
  image: ImageInput;
  audio?: AudioInput | null;
}
export type UpdateCardRequest = Partial<CreateCardRequest>;

export interface CreateCategoryRequest {
  name: string;
  order: number;
  image: ImageInput;
}
export type UpdateCategoryRequest = Partial<CreateCategoryRequest>;

export interface AddMemberRequest {
  email: string;
  role: Role;
}

export interface ArasaacResult {
  id: number;
  imageUrl: string;
}

export interface ApiError {
  error: string;
}
```

- **`GET /api/board` vraća cijelu ploču odjednom.** Ploča jedne ustanove je mala (desetci kartica), pa je jedan zahtjev jednostavniji i brži od puno malih.
- **Greške** su uvijek `ApiError`, sa statusom `400`, `401`, `403`, `404`, `409` ili `500`.
- **Zašto base64 u JSON-u, a ne `multipart/form-data`?** Cloud Functions unaprijed pročita tijelo zahtjeva, pa se `multer` (uobičajena biblioteka za upload) tamo ne može koristiti bez zaobilaženja. Naše datoteke su male (smanjena slika oko 50 do 100 KB, snimka riječi oko 20 do 50 KB), pa je base64 jednostavan i pouzdan izbor. Za velike datoteke (video) to ne bi bio dobar pristup.

---

## 10. Backend (Node + Express)

### 10.1 Instalacija

```bash
cd functions
npm install express firebase-admin firebase-functions zod
npm install -D typescript @types/express @types/node tsx
```

### 10.2 Firebase i pomoćnici

```ts
// functions/src/firebase.ts
import type { Request } from 'express';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

initializeApp(); // unutar Cloud Functions ne treba ništa proslijediti

export const db = getFirestore();
export const bucket = getStorage().bucket();

// Dopuštena imena kolekcija: tipfeler ('card' umjesto 'cards') je greška pri kompajliranju
type InstitutionCollection = 'categories' | 'cards' | 'members';

// Kolekcija ustanove prijavljenog korisnika; ustanova UVIJEK dolazi iz tokena
export const institutionCol = (req: Request, name: InstitutionCollection) =>
  db.collection(`institutions/${req.user.institutionId}/${name}`);
```

```ts
// functions/src/http.ts
import type { ZodType } from 'zod';

// Greška sa HTTP statusom; centralni error handler je pretvara u odgovor
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Provjeri tijelo zahtjeva shemom i vrati ga s ispravnim tipom
export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const field = result.error.issues[0]?.path.join('.') || 'tijelo zahtjeva';
    throw new HttpError(400, `Neispravan podatak: ${field}`);
  }
  return result.data;
}
```

**Zašto `HttpError`?** Umjesto da u svakoj ruti pišemo `res.status(404).json(...)`, samo bacimo grešku: `throw new HttpError(404, 'Kartica ne postoji')`. Express 5 je sam uhvati i proslijedi centralnom error handleru. Kod rute ostaje kratak i čita se kao opis posla.

### 10.3 Express aplikacija

```ts
// functions/src/app.ts
import express, { type NextFunction, type Request, type Response } from 'express';
import { HttpError } from './http.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import arasaacRouter from './routes/arasaac.js';
import boardRouter from './routes/board.js';
import cardsRouter from './routes/cards.js';
import categoriesRouter from './routes/categories.js';
import meRouter from './routes/me.js';
import membersRouter from './routes/members.js';

const app = express();
app.use(express.json({ limit: '5mb' })); // base64 slike i zvuk

app.use('/api', requireAuth); // sve ispod /api traži prijavu
app.use('/api/me', meRouter);
app.use('/api/board', boardRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/cards', cardsRouter);
app.use('/api/arasaac', arasaacRouter);
app.use('/api/members', requireRole('admin'), membersRouter); // samo admin

// Centralno hvatanje grešaka: Express 5 ovdje šalje i greške iz async ruta
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Greška na serveru' });
});

export default app;
```

```ts
// functions/src/index.ts
import { onRequest } from 'firebase-functions/v2/https';
import app from './app.js'; // NodeNext: u importu .js, iako je datoteka .ts

export const api = onRequest({ region: 'us-central1' }, app);
```

### 10.4 Prijava, ustanova i uloga

Svaki korisnik pripada točno jednoj ustanovi. Tu informaciju spremamo u **custom claims**: dodatna polja koja Firebase upiše u token korisnika. Postavlja ih samo backend (preko `firebase-admin`), a korisnik ih ne može promijeniti jer je token potpisan.

```ts
// Token korisnika nakon postavljanja claimsa sadrži i:
{ institutionId: 'xyz', role: 'admin' }
```

Prvo kažemo TypeScriptu da Expressov `Request` ima polje `user`:

```ts
// functions/src/types/express.d.ts
import type { Role } from './api.js';

// Dodajemo polje `user` na Expressov Request
declare global {
  namespace Express {
    interface Request {
      /** Postavlja ga requireAuth, pa postoji na svim /api rutama. */
      user: { uid: string; email: string; institutionId: string; role: Role };
    }
  }
}

export {};
```

Zatim middleware koji ga postavlja:

```ts
// functions/src/middleware/auth.ts
import type { RequestHandler } from 'express';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { HttpError } from '../http.js';
import type { Role } from '../types/api.js';

const isRole = (value: unknown): value is Role => value === 'admin' || value === 'member';

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) throw new HttpError(401, 'Niste prijavljeni');

  let decoded: DecodedIdToken;
  try {
    decoded = await getAuth().verifyIdToken(token);
  } catch {
    throw new HttpError(401, 'Neispravan ili istekao token');
  }

  // Custom claims su u tokenu bez tipa, pa ih provjeravamo
  const { institutionId, role } = decoded;
  if (typeof institutionId !== 'string' || !isRole(role)) {
    throw new HttpError(403, 'Račun nije povezan ni s jednom ustanovom');
  }

  req.user = { uid: decoded.uid, email: decoded.email ?? '', institutionId, role };
  next();
};

export const requireRole =
  (role: Role): RequestHandler =>
  (req, _res, next) => {
    if (req.user.role !== role) throw new HttpError(403, 'Nemate ovlasti za ovu radnju');
    next();
  };
```

- **Zašto custom claims, a ne čitanje dokumenta `members` na svakom zahtjevu?** Podatak je već u tokenu, pa backend ne radi dodatno čitanje baze za svaki zahtjev. To je i način koji Firebase preporučuje za uloge. Cijena: kad se claims promijene, korisnik ih dobije tek s novim tokenom (vidi Česte zamke).
- **`isRole` je type guard:** funkcija koja vraća `value is Role`. Nakon `if (!isRole(role))` TypeScript zna da je `role` baš `'admin' | 'member'`, a ne bilo što.
- **Zlatno pravilo:** `institutionId` se **uvijek** čita iz tokena (`req.user.institutionId`), nikad iz tijela zahtjeva, URL-a ili query parametra. Inače bi bilo dovoljno promijeniti jedan parametar da se vide tuđi podaci.

### 10.5 Provjera podataka (zod)

TypeScript tipovi postoje samo dok pišete kod. Kad zahtjev stigne na server, nitko ne jamči da izgleda kako tip kaže. Zato tijelo svakog zahtjeva provjeravamo **zod** shemom:

```ts
// functions/src/schemas.ts
import { z } from 'zod';
import type { AddMemberRequest, CreateCardRequest } from './types/api.js';

const imageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('upload'),
    base64: z.string().min(1),
    contentType: z.enum(['image/jpeg', 'image/png']),
  }),
  z.object({ type: z.literal('arasaac'), id: z.number().int().positive() }),
]);

const audioSchema = z.object({
  base64: z.string().min(1),
  contentType: z.enum(['audio/webm', 'audio/mp4', 'audio/wav']),
});

// Tip `z.ZodType<CreateCardRequest>` tjera shemu da odgovara API ugovoru:
// ako se ugovor promijeni, a shema ne, backend se neće kompajlirati.
export const createCardSchema: z.ZodType<CreateCardRequest> = z.object({
  categoryId: z.string().min(1),
  label: z.string().trim().min(1).max(50),
  speakText: z.string().trim().max(200).optional(),
  order: z.number().int().min(0),
  image: imageSchema,
  audio: audioSchema.nullable().optional(),
});

export const addMemberSchema: z.ZodType<AddMemberRequest> = z.object({
  email: z.email(),
  role: z.enum(['admin', 'member']),
});
```

U ruti je onda dovoljno `const body = parseBody(createCardSchema, req.body)`: ako podaci ne valjaju, korisnik dobije `400`, a ako valjaju, `body` ima točan tip `CreateCardRequest`.

### 10.6 Spremanje datoteka

```ts
// functions/src/services/storage.ts
import { randomUUID } from 'node:crypto';
import { getDownloadURL } from 'firebase-admin/storage';
import { bucket } from '../firebase.js';
import { HttpError } from '../http.js';
import type { ImageInput } from '../types/api.js';
import { fetchPictogram } from './arasaac.js';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav', // učitana datoteka; backend provjeri da počinje s "RIFF"
};

export interface SavedFile {
  path: string; // za brisanje
  url: string;  // za prikaz
}

export async function saveFile(
  institutionId: string,
  folder: 'images' | 'audio',
  buffer: Buffer,
  contentType: string,
): Promise<SavedFile> {
  const ext = EXTENSIONS[contentType];
  if (!ext) throw new HttpError(400, 'Nepodržan format datoteke');

  const path = `institutions/${institutionId}/${folder}/${randomUUID()}.${ext}`;
  const file = bucket.file(path);
  await file.save(buffer, {
    contentType,
    // Datoteka se nikad ne mijenja (svaka nova dobije novo ime),
    // pa je preglednik smije pamtiti godinu dana: ploča se brže učitava.
    metadata: { cacheControl: 'private, max-age=31536000' },
  });

  return { path, url: await getDownloadURL(file) };
}

export async function deleteFile(path: string | null): Promise<void> {
  if (!path) return;
  await bucket.file(path).delete({ ignoreNotFound: true });
}

// Spremi sliku kartice ili kategorije, bez obzira odakle dolazi
export async function saveImage(institutionId: string, image: ImageInput): Promise<SavedFile> {
  if (image.type === 'arasaac') {
    // Piktogram spremamo kod sebe, da ploča ne ovisi o dostupnosti ARASAAC-a
    return saveFile(institutionId, 'images', await fetchPictogram(image.id), 'image/png');
  }
  // Ovdje TypeScript zna da je image.type === 'upload', pa base64 sigurno postoji
  return saveFile(institutionId, 'images', Buffer.from(image.base64, 'base64'), image.contentType);
}
```

```ts
// functions/src/services/arasaac.ts
import { HttpError } from '../http.js';

export async function fetchPictogram(id: number): Promise<Buffer> {
  const res = await fetch(`https://api.arasaac.org/v1/pictograms/${id}?download=false`);
  if (!res.ok) throw new HttpError(404, 'Piktogram nije pronađen');
  return Buffer.from(await res.arrayBuffer());
}
```

**`getDownloadURL`** vraća link s tajnim tokenom: radi samo onome tko ga zna, a nije javno pretraživ.

### 10.7 Rute za ploču i kartice

Frontendu ne šaljemo interna polja (`imagePath`, `createdAt`), pa dokument iz baze prije slanja pretvorimo u API tip:

```ts
// functions/src/mappers.ts
import type { Card, Category } from './types/api.js';

// Iz dokumenta baze izaberi samo ono što ide frontendu (bez internih putanja)
export const toCategory = (id: string, doc: Omit<Category, 'id'>): Category => ({
  id,
  name: doc.name,
  imageUrl: doc.imageUrl,
  order: doc.order,
});

export const toCard = (id: string, doc: Omit<Card, 'id'>): Card => ({
  id,
  categoryId: doc.categoryId,
  label: doc.label,
  speakText: doc.speakText,
  imageUrl: doc.imageUrl,
  audioUrl: doc.audioUrl,
  order: doc.order,
});
```

```ts
// functions/src/routes/board.ts
import { Router } from 'express';
import { institutionCol } from '../firebase.js';
import { toCard, toCategory } from '../mappers.js';
import type { Board } from '../types/api.js';
import type { CardDoc, CategoryDoc } from '../types/db.js';

const router = Router();

router.get('/', async (req, res) => {
  const [categories, cards] = await Promise.all([
    institutionCol(req, 'categories').orderBy('order').get(),
    institutionCol(req, 'cards').orderBy('order').get(),
  ]);

  // Firestore ne zna naše tipove, pa mu s `as` kažemo što očekujemo.
  // To je sigurno jer u bazu upisuje samo backend, nakon provjere zodom.
  const board: Board = {
    categories: categories.docs.map(doc => toCategory(doc.id, doc.data() as CategoryDoc)),
    cards: cards.docs.map(doc => toCard(doc.id, doc.data() as CardDoc)),
  };
  res.json(board);
});

export default router;
```

```ts
// functions/src/routes/cards.ts
import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { institutionCol } from '../firebase.js';
import { HttpError, parseBody } from '../http.js';
import { toCard } from '../mappers.js';
import { createCardSchema } from '../schemas.js';
import { deleteFile, saveFile, saveImage } from '../services/storage.js';
import type { CardDoc } from '../types/db.js';

const router = Router();

router.post('/', async (req, res) => {
  const { institutionId } = req.user;
  const body = parseBody(createCardSchema, req.body); // provjera + tip u jednom koraku

  // Kategorija mora postojati i pripadati OVOJ ustanovi
  const category = await institutionCol(req, 'categories').doc(body.categoryId).get();
  if (!category.exists) throw new HttpError(404, 'Kategorija ne postoji');

  const image = await saveImage(institutionId, body.image);
  const audio = body.audio
    ? await saveFile(institutionId, 'audio', Buffer.from(body.audio.base64, 'base64'), body.audio.contentType)
    : null;

  const card = {
    categoryId: body.categoryId,
    label: body.label,
    speakText: body.speakText || null,
    order: body.order,
    imageUrl: image.url,
    imagePath: image.path,
    audioUrl: audio?.url ?? null,
    audioPath: audio?.path ?? null,
    createdAt: FieldValue.serverTimestamp(),
  };

  const ref = await institutionCol(req, 'cards').add(card);
  res.status(201).json(toCard(ref.id, card));
});

router.delete('/:id', async (req, res) => {
  // Tražimo unutar ustanove: tuđi ID jednostavno ne postoji
  const ref = institutionCol(req, 'cards').doc(req.params.id);
  const snapshot = await ref.get();
  if (!snapshot.exists) throw new HttpError(404, 'Kartica ne postoji');

  const card = snapshot.data() as CardDoc;
  await deleteFile(card.imagePath); // prvo datoteke, pa dokument
  await deleteFile(card.audioPath);
  await ref.delete();
  res.status(204).end();
});

export default router;
```

Ostale rute (`PATCH` za kartice, kategorije, ARASAAC pretraga) slijede isti obrazac. Kod brisanja kategorije koristite `db.batch()` da se sve njezine kartice obrišu odjednom (i njihove datoteke iz Storagea).

### 10.8 Ustanove i članovi

**Nova ustanova se ne registrira sama.** Kreirate je vi skriptom, nakon dogovora s ustanovom. Tako u sustav ne može ući bilo tko.

```ts
// functions/src/scripts/createInstitution.ts
// Pokretanje: npm run create-institution -- "Dječji vrtić Sunce" ana@vrtic-sunce.hr
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const [name, email] = process.argv.slice(2);
if (!name || !email) {
  console.error('Upotreba: npm run create-institution -- "<naziv>" <email-admina>');
  process.exit(1);
}

initializeApp({ projectId: 'vas-projekt-id' });
const db = getFirestore();
const auth = getAuth();

const institution = await db.collection('institutions').add({
  name,
  createdAt: FieldValue.serverTimestamp(),
});

const user = await auth.createUser({ email }); // bez lozinke, admin je postavlja sam
await auth.setCustomUserClaims(user.uid, { institutionId: institution.id, role: 'admin' });
await institution.collection('members').doc(user.uid).set({
  email,
  role: 'admin',
  createdAt: FieldValue.serverTimestamp(),
});

const link = await auth.generatePasswordResetLink(email);
console.log(`Ustanova "${name}" kreirana (ID: ${institution.id}).`);
console.log('Pošaljite adminu ovaj link za postavljanje lozinke:');
console.log(link);
```

- Skripta piše u **pravi** projekt. U Firebase konzoli (Project settings → Service accounts) generirajte ključ, spremite ga **izvan mape projekta** i upišite putanju u `functions/.env.local` kao `GOOGLE_APPLICATION_CREDENTIALS` (isti ključ koristi i lokalni backend, poglavlje 16.1). Taj ključ daje potpun pristup projektu: nikad ga ne stavljajte u repozitorij niti ga šaljite drugima.
  ```bash
  npm run create-institution -- "Testni vrtić" admin@test.hr
  ```

**Podaci o prijavljenom korisniku** (za zaglavlje dashboarda):

```ts
// functions/src/routes/me.ts
import { Router } from 'express';
import { db } from '../firebase.js';
import type { Me } from '../types/api.js';
import type { InstitutionDoc } from '../types/db.js';

const router = Router();

router.get('/', async (req, res) => {
  const snapshot = await db.doc(`institutions/${req.user.institutionId}`).get();
  const institution = snapshot.data() as InstitutionDoc;

  const me: Me = {
    email: req.user.email,
    role: req.user.role,
    institution: { id: snapshot.id, name: institution.name },
  };
  res.json(me);
});

export default router;
```

**Članove** (zaposlenike) admin ustanove dodaje sam, u dashboardu:

```ts
// functions/src/routes/members.ts
import { Router } from 'express';
import { getAuth, type UserRecord } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { institutionCol } from '../firebase.js';
import { HttpError, parseBody } from '../http.js';
import { addMemberSchema } from '../schemas.js';
import type { Member } from '../types/api.js';
import type { MemberDoc } from '../types/db.js';

const router = Router();

router.get('/', async (req, res) => {
  const snapshot = await institutionCol(req, 'members').orderBy('createdAt').get();
  const members: Member[] = snapshot.docs.map(doc => {
    const data = doc.data() as MemberDoc;
    return { uid: doc.id, email: data.email, role: data.role };
  });
  res.json(members);
});

router.post('/', async (req, res) => {
  const body = parseBody(addMemberSchema, req.body);
  const email = body.email.toLowerCase();

  let user: UserRecord;
  try {
    user = await getAuth().createUser({ email }); // bez lozinke, član je postavlja sam
  } catch (err) {
    if ((err as { code?: string }).code === 'auth/email-already-exists') {
      throw new HttpError(409, 'Korisnik s tim emailom već postoji');
    }
    throw err;
  }

  // Novi član dobiva ustanovu ADMINA koji ga dodaje, nikad onu iz zahtjeva
  await getAuth().setCustomUserClaims(user.uid, {
    institutionId: req.user.institutionId,
    role: body.role,
  });
  await institutionCol(req, 'members').doc(user.uid).set({
    email,
    role: body.role,
    createdAt: FieldValue.serverTimestamp(),
  });

  const member: Member = { uid: user.uid, email, role: body.role };
  res.status(201).json(member);
});

router.delete('/:uid', async (req, res) => {
  if (req.params.uid === req.user.uid) {
    throw new HttpError(400, 'Ne možete ukloniti sami sebe');
  }

  // Provjera da je član baš OVE ustanove, inače bi admin mogao obrisati tuđeg korisnika
  const ref = institutionCol(req, 'members').doc(req.params.uid);
  if (!(await ref.get()).exists) throw new HttpError(404, 'Član ne postoji');

  await getAuth().deleteUser(req.params.uid);
  await ref.delete();
  res.status(204).end();
});

export default router;
```

---

## 11. Frontend (React)

### 11.1 Instalacija

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install firebase
```

U `frontend/tsconfig.app.json` (Vite ga je već napravio sa strogim postavkama) dodajte alias za dijeljene tipove:

```jsonc
{
  "compilerOptions": {
    // ...sve što je Vite generirao ostaje...
    "paths": {
      "@shared/*": ["../functions/src/types/*"]
    }
  }
}
```

Vite predložak uključuje `verbatimModuleSyntax`, pa vas TypeScript sam upozori ako tipove iz `@shared` pokušate uvesti bez `import type`.

Tipovi za varijable iz `.env.local`:

```ts
// frontend/src/env.d.ts
// Tipovi za varijable iz .env.local (bez ovoga su sve `any`)
interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
}
```

### 11.2 Firebase (samo Auth)

```ts
// frontend/src/firebase.ts
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
});

export const auth = getAuth(app);

if (import.meta.env.DEV) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099');
}
```

Vrijednosti dobijete u Firebase konzoli (Project settings → Your apps → Web app) i stavite ih u `frontend/.env.local`. Firebase web konfiguracija nije tajna (vidljiva je u pregledniku svakome), ali je dobra navika držati konfiguraciju izvan koda.

### 11.3 API klijent

Jedno mjesto koje dodaje token, obrađuje greške i zna tipove svih odgovora:

```ts
// frontend/src/api.ts
import type {
  AddMemberRequest,
  ApiError,
  ArasaacResult,
  Board,
  Card,
  Category,
  CreateCardRequest,
  CreateCategoryRequest,
  Me,
  Member,
  UpdateCardRequest,
  UpdateCategoryRequest,
} from '@shared/api';
import { auth } from './firebase';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

// <T> = tip odgovora; svaki poziv ispod kaže što očekuje
async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const token = await auth.currentUser?.getIdToken(); // sam osvježi token kad istekne

  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json();
  if (!res.ok) throw new Error((data as ApiError).error ?? 'Nešto je pošlo po zlu');
  return data as T;
}

export const api = {
  getMe: () => request<Me>('GET', '/me'),
  getBoard: () => request<Board>('GET', '/board'),

  createCard: (card: CreateCardRequest) => request<Card>('POST', '/cards', card),
  updateCard: (id: string, changes: UpdateCardRequest) => request<Card>('PATCH', `/cards/${id}`, changes),
  deleteCard: (id: string) => request<void>('DELETE', `/cards/${id}`),

  createCategory: (category: CreateCategoryRequest) => request<Category>('POST', '/categories', category),
  updateCategory: (id: string, changes: UpdateCategoryRequest) =>
    request<Category>('PATCH', `/categories/${id}`, changes),
  deleteCategory: (id: string) => request<void>('DELETE', `/categories/${id}`),

  searchArasaac: (q: string) => request<ArasaacResult[]>('GET', `/arasaac/search?q=${encodeURIComponent(q)}`),

  getMembers: () => request<Member[]>('GET', '/members'),
  addMember: (member: AddMemberRequest) => request<Member>('POST', '/members', member),
  removeMember: (uid: string) => request<void>('DELETE', `/members/${uid}`),
};
```

Sada `await api.getBoard()` ima tip `Board`, a `api.createCard({ label: 5 })` je greška već u editoru.

### 11.4 Generički hook za učitavanje

Ploča, podaci o korisniku i popis članova učitavaju se na isti način, pa jedan generički hook pokriva sve:

```ts
// frontend/src/useApi.ts
import { useCallback, useEffect, useState } from 'react';

export interface ApiState<T> {
  data: T | null;     // null dok se ne učita
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

// Generički hook: radi za bilo koji poziv API-ja, a tip podataka zna sam.
// `fetcher` mora biti stabilna funkcija (npr. api.getBoard), a ne nova
// arrow funkcija u svakom renderu, inače bi se podaci učitavali beskonačno.
export function useApi<T>(fetcher: () => Promise<T>): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      setData(await fetcher());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nešto je pošlo po zlu');
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
```

`useApi(api.getBoard)` vraća `ApiState<Board>`, a `useApi(api.getMembers)` vraća `ApiState<Member[]>`. Tip `T` TypeScript sam zaključi iz funkcije koju predate. To je snaga generika.

### 11.5 Slike

```ts
// frontend/src/utils/image.ts
import type { ImageInput } from '@shared/api';

// Smanji fotografiju (npr. 5 MB s mobitela → oko 50 KB) i pripremi je za API
export async function resizeImage(file: File, maxSize = 400): Promise<ImageInput> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Preglednik ne podržava obradu slika');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return { type: 'upload', base64: dataUrl.split(',')[1], contentType: 'image/jpeg' };
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
```

Fotografija s mobitela od 5 MB postaje oko 50 KB. Ploča se brže učitava i ne troši se besplatna kvota.

### 11.6 Prijava, dashboard i ploča

Tok aplikacije:

```
Prijava ──► Dashboard ustanove ──► "Pokreni ploču" ──► Ploča (preko cijelog ekrana)
                  ▲                                            │
                  └──────────────────── PIN ───────────────────┘
```

```tsx
// frontend/src/App.tsx
import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { api } from './api';
import Login from './components/auth/Login';
import BoardScreen from './components/board/BoardScreen';
import Dashboard from './components/dashboard/Dashboard';
import { auth } from './firebase';
import { useApi } from './useApi';

export default function App() {
  // undefined = još ne znamo, null = nije prijavljen
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (user === undefined) return null; // učitavanje
  if (!user) return <Login />;
  return <MainApp />;                   // sve ispod je za prijavljene
}

function MainApp() {
  const [mode, setMode] = useState<'dashboard' | 'board'>('dashboard');
  const board = useApi(api.getBoard); // ApiState<Board>
  const me = useApi(api.getMe);       // ApiState<Me>

  if (mode === 'board') {
    return <BoardScreen board={board} onExit={() => setMode('dashboard')} />;
  }
  return <Dashboard me={me} board={board} onStartBoard={() => setMode('board')} />;
}
```

**Dashboard** (za zaposlenike ustanove). U zaglavlju su naziv ustanove i gumb "Odjava".

| Dio | Tko vidi | Sadržaj |
|---|---|---|
| **Pregled** | svi članovi | broj kategorija i kartica, upozorenje ako na računalu nema hrvatskog glasa, velik gumb **"Pokreni ploču"** |
| **Kartice i kategorije** | svi članovi | dodavanje, uređivanje, brisanje, redoslijed, slike (fotografija ili ARASAAC), snimanje glasa |
| **Članovi** | samo `admin` | popis zaposlenika, dodavanje novog (email i uloga), uklanjanje |
| **Postavke** | svi članovi | broj stupaca, brzina govora, izbor glasa, PIN za izlaz iz ploče |

Brojke za pregled računate iz podataka koje već imate (`board.data?.cards.length`), pa za njih ne treba posebna ruta.

**Ploča** (za dijete): mreža kategorija → klik otvara kartice → klik izgovara riječ. Velik gumb "Natrag" uvijek je na istom mjestu. Izlaz natrag u dashboard ide samo preko **PIN-a** (ili dugog pritiska od 3 s na skriveni gumb u kutu), da dijete slučajno ne uđe u uređivanje.

**Uloga na frontendu služi samo za prikaz** (npr. skrivanje dijela "Članovi" kad `me.data?.role !== 'admin'`). Prava zaštita je na backendu (`requireRole`): i kad bi netko "otključao" skriveni dio sučelja, backend bi odbio zahtjev.

**Dodavanje člana:**

```ts
import { sendPasswordResetEmail } from 'firebase/auth';

await api.addMember({ email, role });
await sendPasswordResetEmail(auth, email); // Firebase novom članu pošalje email za postavljanje lozinke
```

Tako ne trebate vlastiti servis za slanje emailova. Na stranici za prijavu dodajte i link **"Zaboravljena lozinka"** koji poziva istu funkciju. Tekst i jezik emaila podešavate u Firebase konzoli (Authentication → Templates).

---

## 12. Govor: sintetizator i snimljeni glas

### 12.1 Sintetizator i puštanje kartice

```ts
// frontend/src/speech.ts
import type { Card } from '@shared/api';

let croatianVoice: SpeechSynthesisVoice | null = null;

// Glasovi se učitavaju asinkrono, pa ih tražimo kad budu spremni
function loadVoices(): void {
  croatianVoice = speechSynthesis.getVoices().find(v => v.lang.startsWith('hr')) ?? null;
}
loadVoices();
speechSynthesis.onvoiceschanged = loadVoices;

export const hasCroatianVoice = (): boolean => croatianVoice !== null;

export function speak(text: string, rate = 0.9): void {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'hr-HR';
  utterance.rate = rate;              // malo sporije = razgovjetnije
  if (croatianVoice) utterance.voice = croatianVoice;

  speechSynthesis.cancel();           // prekini prethodni izgovor
  speechSynthesis.speak(utterance);
}

export function playCard(card: Card, rate = 0.9): void {
  const text = card.speakText || card.label;

  if (card.audioUrl) {
    // Snimka iz Cloud Storagea; ako se ne može pustiti, koristi sintetizator
    new Audio(card.audioUrl).play().catch(() => speak(text, rate));
  } else {
    speak(text, rate);
  }
}
```

- `getVoices()` na prvi poziv često vrati **prazan niz**, zato slušamo `onvoiceschanged`.
- `cancel()` prije `speak()`: ako korisnik brzo klikne tri kartice, čuje se zadnja, a ne red čekanja.
- Isto vrijedi za snimke: `speech.ts` pamti snimku koja svira i zaustavi je prije nove (ili prije sintetizatora). Snimka prekinuta tako "ne uspije", ali tada **ne** prelazi na sintetizator, jer to nije prava greška.
- **Snimljeni glas ima prednost** nad sintetizatorom: djetetu je mamin glas puno bliži od robotskog. Ako se snimka ne može pustiti, kartica ipak progovori preko sintetizatora.

**Hrvatski glas na računalu:** Microsoft Edge obično ima kvalitetne hrvatske glasove, a Chrome na Windowsu ponekad nema nijedan. Aplikacija mora provjeriti `hasCroatianVoice()` i u dashboardu upozoriti zaposlenika.

Prvi zadatak u projektu: u konzoli preglednika pokrenite
```js
speechSynthesis.getVoices().filter(v => v.lang.startsWith('hr'))
```

### 12.2 Snimanje vlastitog glasa

```ts
// frontend/src/recorder.ts
import type { AudioInput } from '@shared/api';
import { blobToBase64 } from './utils/image';

// Pokreni snimanje; vraća funkciju koja ga zaustavlja i daje gotovu snimku
export async function startRecording(): Promise<() => Promise<Blob>> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = event => chunks.push(event.data);

  const stop = () =>
    new Promise<Blob>(resolve => {
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop()); // ugasi mikrofon
        resolve(new Blob(chunks, { type: recorder.mimeType }));
      };
      recorder.stop();
    });

  recorder.start();
  return stop;
}

// Chrome i Edge snimaju u webm, Safari u mp4
export async function toAudioInput(blob: Blob): Promise<AudioInput> {
  return {
    base64: await blobToBase64(blob),
    contentType: blob.type.startsWith('audio/mp4') ? 'audio/mp4' : 'audio/webm',
  };
}
```

Korištenje u formi kartice:

```ts
const stop = await startRecording();  // klik na "Snimaj"
const audioBlob = await stop();       // klik na "Stop"
await api.updateCard(cardId, { audio: await toAudioInput(audioBlob) });
```

- Mikrofon radi samo na **HTTPS-u ili `localhost`-u** (Firebase Hosting ima HTTPS automatski).
- `track.stop()` je bitan, inače ikona mikrofona ostane upaljena.

### 12.3 Učitavanje gotove zvučne datoteke

Uz snimanje, u formi kartice je gumb **"Učitaj datoteku"**: npr. riječ snimljena mobitelom ili datoteka od terapeuta. Dodano nakon testiranja, jer sintetizator na hrvatskom često ne zvuči dobro.

Datoteke koje ljudi imaju dolaze u svim formatima (mp3, m4a, wav, ogg/opus iz WhatsAppa), mogu biti duge i velike, a neki formati se ne mogu pustiti na iPadu. Zato ih **preglednik pretvori** prije slanja (`frontend/src/audioFile.ts`):

1. `decodeAudioData` otvori što preglednik zna i prebaci na 22 050 Hz (dovoljno za govor).
2. Tišina na početku i kraju se odreže (uz 50 ms razmaka, da tihi početak riječi ostane).
3. Kanali se spoje u jedan, a zadrži se najviše prvih 10 sekundi; forma javi ako je datoteka skraćena.
4. Rezultat je 16-bitni mono wav (10 s ≈ 440 KB), koji svira na svakom uređaju.

Backend samo prihvati `audio/wav` i provjeri prve bajtove. Nema pretvaranja na serveru (ffmpeg u Cloud Functionu bio bi spor i težak) ni nove biblioteke. Datoteke veće od 20 MB se ni ne otvaraju.

---

## 13. Učitavanje i prikaz ploče

Sve živi u oblaku. Frontend pri pokretanju dohvati cijelu ploču (`useApi(api.getBoard)`, poglavlje 11.4) i drži je u React stanju. Nakon svake promjene u dashboardu poziva se `board.reload()`.

**Zašto `reload` umjesto ručnog ažuriranja stanja?** Ploča jedne ustanove je mala, pa je ponovno učitavanje brzo. Tako je ono što vidite uvijek točno ono što je u bazi, bez kompliciranog usklađivanja. Kad aplikacija naraste, ovo se može optimizirati, ali za početak je jednostavnost važnija.

Prikaz kartica jedne kategorije:

```tsx
// frontend/src/components/board/CardGrid.tsx
import type { Card } from '@shared/api';

interface CardGridProps {
  cards: Card[];
  categoryId: string;
  onCardClick: (card: Card) => void;
}

export default function CardGrid({ cards, categoryId, onCardClick }: CardGridProps) {
  const visible = cards
    .filter(card => card.categoryId === categoryId)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="grid">
      {visible.map(card => (
        <button key={card.id} className="card" onClick={() => onCardClick(card)}>
          {/* alt="" jer je natpis već ispod slike; inače čitač ekrana riječ pročita dvaput */}
          <img src={card.imageUrl} alt="" />
          <span>{card.label}</span>
        </button>
      ))}
    </div>
  );
}
```

Slike se prikazuju direktno s `imageUrl` iz Cloud Storagea. Zahvaljujući `cacheControl` postavci iz poglavlja 10.6, preglednik ih nakon prvog učitavanja pamti.

**Stanja učitavanja i greške.** Korisnik nikad ne smije vidjeti prazan ekran bez objašnjenja:
- dok je `board.loading`: velika poruka "Učitavam ploču..."
- kad postoji `board.error`: jasna poruka na hrvatskom ("Ploča se nije učitala. Provjerite internet.") i velik gumb **"Pokušaj ponovno"** koji poziva `board.reload()`

> **Bitno:** budući da je sve u oblaku, ploča treba internet. Na prvom susretu provjerite ima li korisnik stabilan internet tamo gdje će aplikaciju koristiti. Ako nema, rad bez interneta je prvo proširenje koje treba napraviti (poglavlje 21).

---

## 14. Sigurnost i privatnost

Radite s fotografijama djece i podacima o zdravlju, pa je ovo važno (i za profesora).

**Pravila baze i storagea: klijenti nemaju direktan pristup.** Samo backend (preko `firebase-admin`, koji zaobilazi pravila) čita i piše podatke:

```
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

```
// storage.rules
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

Slike se i dalje mogu prikazati preko download URL-ova jer oni sadrže token.

**Ostala pravila:**
- Backend **uvijek** koristi `req.user.institutionId` iz tokena, nikad ustanovu poslanu u zahtjevu.
- Kad se nešto dohvaća ili briše po ID-u (kartica, kategorija, član), traži se **unutar putanje ustanove**, pa tuđi ID jednostavno vrati 404.
- Admin rute su zaštićene na backendu (`requireRole('admin')`), a ne samo skrivene u sučelju.
- Svaki zahtjev se provjerava zod shemom (tip, duljina, format datoteke).
- Nema javne registracije: ustanove kreirate vi, a članove dodaje admin ustanove.
- Tajne (ključ servisnog računa) nikad ne idu u kod ni u repozitorij. Unutar Cloud Functions vam ionako ne trebaju.
- **Testirajte izolaciju:** napravite dvije ustanove i provjerite da prijavljeni iz jedne ne vidi i ne može mijenjati ništa iz druge.
- U aplikaciji napišite kratku obavijest o tome koji se podaci spremaju i gdje.

---

## 15. Pristupačnost

Ovo je kolegij o asistivnoj tehnologiji, pa će profesor ovdje posebno gledati.

**Kartice:**
- velike, s puno razmaka između njih
- podesiv broj stupaca (2 za početnika, 6 za naprednog korisnika)
- sve stanu na ekran, **bez skrolanja**
- slika + tekst na svakoj kartici, visok kontrast

**Klikovi:**
- zaštita od slučajnih dvostrukih klikova:
  ```ts
  let lastClick = 0;

  function handleCardClick(card: Card, rate: number): void {
    const now = Date.now();
    if (now - lastClick < 500) return; // ignoriraj klik unutar 0,5 s
    lastClick = now;
    playCard(card, rate);
  }
  ```
- vizualna potvrda klika (kartica kratko zasvijetli)

**Tipkovnica:**
- kartice su `<button>`, a ne `<div>`, pa automatski rade Tab, Enter i razmak
- jasno vidljiv fokus (`:focus-visible`), nemojte ga uklanjati CSS-om

**Semantika:** `lang="hr"` na `<html>`, smislen `<title>`, a slike na karticama imaju prazan `alt` jer je natpis već ispod njih.

**Poruke o greškama** (npr. "Nema interneta, promjene nisu spremljene") neka budu jasne i na hrvatskom, bez tehničkih izraza.

> Najbolji test: koristite aplikaciju **samo tipkovnicom**, pa samo jednom rukom. Brzo ćete vidjeti što smeta.

---

## 16. Lokalni razvoj i objava

### 16.1 Svakodnevni rad

Lokalno pokrećemo backend i frontend, a oboje rade s **pravim** Firebase projektom (Auth, Firestore, Storage). Backendu treba ključ servisnog računa: putanja do njega upisuje se u `functions/.env.local` (predložak je `functions/.env.example`).

Trebaju vam **dva terminala**:

```bash
# Terminal 1: backend (Express) na http://localhost:3000, ponovno se pokrene pri svakoj promjeni
cd functions
npm run dev

# Terminal 2: frontend na http://localhost:5173
cd frontend
npm run dev
```

`npm run dev` u `functions/` pokreće `src/dev/server.ts`: isti Express `app` koji na produkciji pokreće Cloud Function (`index.ts`), samo s `app.listen`. `src/dev/env.ts` učita `.env.local` i postavi ID projekta i bucket.

Da bi frontend na Viteu slao `/api` zahtjeve lokalnom backendu:

```ts
// frontend/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
```

Tako se u kodu uvijek koristi samo `/api/...`, i lokalno i na produkciji.

**Pazite:** lokalno radite na stvarnim podacima koje plaćate. Budget alert (poglavlje 5.1) treba biti postavljen prije prvog pokretanja. Automatski testovi (`npm run test:emulator`) jedini koriste lokalne emulatore, s izmišljenim projektom, da nikad ne diraju prave podatke.

### 16.2 Preusmjeravanje na produkciji

```json
// firebase.json (dio za hosting)
{
  "hosting": {
    "public": "frontend/dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      { "source": "/api/**", "function": { "functionId": "api", "region": "us-central1" } },
      { "source": "**", "destination": "/index.html" }
    ]
  }
}
```

Redoslijed je bitan: prvo `/api/**` ide na funkciju, a sve ostalo na React aplikaciju.

### 16.3 Objava

```bash
cd frontend && npm run build && cd ..
firebase deploy
```

- `npm run build` na frontendu pokreće `tsc -b && vite build`: ako postoji greška u tipovima, build se ne napravi. To je namjerno.
- `firebase deploy` prije objave sam kompajlira backend (`predeploy` korak iz `firebase init`).

Aplikacija je dostupna na `https://vas-projekt-id.web.app`, s HTTPS-om automatski.

---

## 17. Plan rada po fazama

Svaka faza završava **nečim što radi i što se može pokazati**.

### Faza 0: Priprema (1 tjedan)
- Kreirati Firebase projekt, Blaze plan, **budget alert** (poglavlje 5).
- `firebase init` (Functions u TypeScriptu), Vite projekt s `react-ts` predloškom, TypeScript postavke, pokrenuti emulatore.
- Provjeriti hrvatske glasove na svojim računalima.
- Zajedno napisati **`types/api.ts`**: to je vaš API ugovor u kodu (poglavlje 9).
- **Gotovo kad:** oboje imate pokrenute emulatore i frontend, `tsc` prolazi u oba projekta, i znate koje glasove imate.

### Faza 1: MVP bez backenda (1 tjedan)
- Frontend: 6 kartica zapisanih direktno u kodu (kao `Card[]`), klik izgovara riječ, CSS Grid.
- Backend (paralelno): Express "hello world" na `/api/health` kroz emulator i Vite proxy.
- **Gotovo kad:** možete korisniku pokazati 6 kartica koje govore. **Ovo nosite na prvi susret.**

### Faza 2: Ustanove, prijava i čitanje ploče (1 do 2 tjedna)
- Backend: `createInstitution.ts` (proširite je da ustanovi doda i početne kartice: Da, Ne, Voda, Hrana, Boli me, WC...), `requireAuth` s custom claimsima, `GET /api/me`, `GET /api/board`.
- Frontend: Login, postavljanje lozinke, `api.ts`, `useApi`, ploča s kategorijama i gumbom "Natrag".
- **Gotovo kad:** u emulatoru postoje dvije ustanove, i prijavljeni iz svake vidi samo svoju ploču.

### Faza 3: Dashboard i uređivanje (2 tjedna)
- Backend: zod sheme, `POST/PATCH/DELETE` za kartice i kategorije, spremanje i brisanje slika.
- Frontend: dashboard (pregled, kartice i kategorije, postavke), PIN za izlaz iz ploče, forma kartice, upload fotografije sa smanjivanjem, mijenjanje redoslijeda.
- **Gotovo kad:** zaposlenik ustanove može sam napraviti novu kategoriju s 3 kartice.

### Faza 4: Glas, piktogrami i članovi (2 tjedna)
- Snimanje glasa, `playCard()` s fallbackom na sintetizator.
- ARASAAC pretraga (backend ruta + frontend odabir).
- Upozorenje ako nema hrvatskog glasa.
- Članovi ustanove: rute `/api/members`, dio dashboarda "Članovi", email za postavljanje lozinke.
- **Gotovo kad:** kartica sa snimkom pušta snimku, kartica bez nje sintetizator, a admin može dodati novog člana koji se zatim sam prijavi.

### Faza 5: Objava i dorada s korisnikom (do demo daya)
- `firebase deploy`, testiranje na računalu korisnika.
- Popravci prema povratnim informacijama, pristupačnost (poglavlje 15).
- Priprema prezentacije i demonstracije.
- **Gotovo kad:** korisnik aplikaciju stvarno koristi.

### Faza 6: Isporuka i izvještaj
- Upute za zaposlenike ustanove (1 do 2 stranice sa slikama ekrana).
- Isporuka korisniku.
- Izvještaj o projektu (svatko uploada svoj).

---

## 18. Podjela posla u paru

| Osoba A: frontend | Osoba B: backend |
|---|---|
| Ploča: kategorije, kartice, "Natrag" | Express aplikacija, `HttpError`, error handler |
| `speech.ts`, `recorder.ts` | `requireAuth`, `requireRole`, custom claims |
| Login, postavljanje lozinke, `api.ts`, `useApi` | zod sheme, rute za ploču, kartice, kategorije, `/api/me` |
| Dashboard (pregled, forme, članovi, postavke), PIN | `services/storage.ts`, `services/arasaac.ts` |
| Stanja učitavanja i greške | Firestore i Storage pravila |
| Pristupačnost, CSS | `createInstitution.ts`, rute za članove, `firebase.json`, objava |

**Zajedno:**
- **`types/api.ts` (prvi dan!)** i svaka njegova kasnija promjena
- susreti s korisnikom, testiranje
- prezentacija i izvještaj

**Savjeti:**
- Promjenu u `types/api.ts` uvijek dogovorite. Čim je spremite, `tsc` pokaže obojici što treba prilagoditi.
- Dok backend ruta još ne postoji, frontend može koristiti lažne podatke istog tipa (npr. `const mockBoard: Board = {...}`). Tako nitko ne čeka nikoga.
- Jednom tjedno pregledajte kod jedno drugome. Frontend developer koji razumije backend (i obrnuto) vrijedi puno više.
- Kad netko zapne na više od sat vremena, neka pita drugoga.

---

## 19. Rad s korisnikom

Ovo je **najvažniji dio projekta** (kolegij je *service learning*). Najbolji kod ne vrijedi ništa ako korisniku ne pomaže.

**Prvi susret (s MVP-om iz faze 1):**
- Kako osoba trenutno komunicira? Što joj je najteže izraziti?
- Koje riječi i rečenice najčešće treba? (to postaju prve kartice)
- Kako koristi računalo: miš, touchpad, tipkovnica, nešto drugo?
- Prepoznaje li fotografije, piktograme, ili oboje?
- Tko će u ustanovi uređivati kartice, a tko upravljati članovima? (to su vaši `member` i `admin` računi)
- Koristi li ustanova istu ploču za više djece ili svako dijete treba svoju? (vidi proširenje *Profili djece*)
- Na kojem računalu i pregledniku će se koristiti? Ima li stabilan internet?

**Tijekom razvoja:**
- Pokažite novu verziju svakih 2 do 3 tjedna.
- **Gledajte**, ne objašnjavajte. Pustite korisnika da sam pokuša i bilježite gdje zapne.
- Povratne informacije pretvorite u zadatke.

Bilješke sa susreta su ujedno materijal za izvještaj i prezentaciju.

---

## 20. Česte zamke

### TypeScript
| Zamka | Rješenje |
|---|---|
| Backend: `Cannot find module './app'` | `NodeNext` traži `.js` u importu: `import app from './app.js'`, iako je datoteka `.ts` |
| Backend: `Nema GOOGLE_APPLICATION_CREDENTIALS` | Kopirati `functions/.env.example` u `functions/.env.local` i upisati putanju do ključa |
| `Property 'user' does not exist on type 'Request'` | `express.d.ts` mora biti unutar `src` (pokriva ga `include` u tsconfigu) |
| `... must be imported using a type-only import` | Iz `@shared` uvoziti s `import type` |
| U `types/api.ts` dodana funkcija, frontend se čudno ponaša | Ta datoteka smije sadržavati **samo tipove** (poglavlje 7.2) |
| Build frontenda pada zbog tipa | To je namjerno: popravite tip, nemojte gasiti provjeru ni dodavati `any` |
| Previše `as` i `any` u kodu | `as` samo na granicama sustava (poglavlje 7.3), `any` nikako |

### Firebase i aplikacija
| Zamka | Rješenje |
|---|---|
| Neočekivani trošak | Budget alert odmah; paziti na petlje zahtjeva u razvoju; Storage u `us-central1` |
| `getVoices()` vraća prazan niz | Slušati `speechSynthesis.onvoiceschanged` |
| Nema hrvatskog glasa u Chromeu | Probati Edge; snimljeni glas kao rezerva |
| `multer` ne radi na Cloud Functions | Slati base64 u JSON-u (poglavlje 9) |
| Spremanje kartice ne uspije zbog veličine | Smanjiti sliku na frontendu; provjeriti `express.json({ limit })` |
| `401` na svakom zahtjevu | Provjeriti šalje li `api.ts` header; frontend i backend moraju koristiti **isti** Firebase projekt (`.env.local` i `.firebaserc`) |
| `403` "Račun nije povezan ni s jednom ustanovom" | Korisnik nema custom claims: kreirajte ga skriptom ili preko dashboarda, ne ručno u konzoli |
| Promijenjena uloga ne vrijedi odmah | Claims su u tokenu: korisnik se mora odjaviti i prijaviti, ili frontend pozove `getIdToken(true)` |
| Ustanova vidi tuđe podatke | Sve putanje graditi preko `institutionCol(req, ...)`; testirati s dvije ustanove |
| Vite proxy ne pogađa backend | U `functions/` mora raditi `npm run dev` (port 3000) |
| Mikrofon ne radi | Mora biti `localhost` ili HTTPS; provjeriti dopuštenja preglednika |
| Ikona mikrofona ostaje upaljena | `track.stop()` nakon snimanja |
| U Storageu ostaju stare datoteke | Kod brisanja i zamjene slike obrisati staru datoteku preko `imagePath` |
| Ploča se ne učita (nema interneta, server ne odgovara) | Jasna poruka na hrvatskom i gumb "Pokušaj ponovno", nikad prazan ekran |
| Podaci se učitavaju beskonačno | `useApi` mora dobiti stabilnu funkciju (`api.getBoard`), ne `() => api.getBoard()` |
| Dijete slučajno izađe iz ploče u dashboard | PIN za izlaz iz ploče |
| Kartice su `<div>` pa tipkovnica ne radi | Koristiti `<button>` |

---

## 21. Moguća proširenja

Samo ako ostane vremena, poredano od najkorisnijeg:

1. **Traka za rečenicu:** korisnik složi "Ja" + "želim" + "vodu", klikne "Izgovori" i čuje cijelu rečenicu.
2. **Profili djece:** svako dijete u ustanovi ima svoju ploču (svoj odabir kategorija i kartica iz zajedničke zbirke ustanove). U vrtiću ili školi s više djece ovo će vjerojatno prvo zatrebati.
3. **Način skeniranja:** kartice se redom osvjetljavaju, a korisnik razmaknicom ili sklopkom odabire trenutnu.
4. **Statistika korištenja u dashboardu:** koje kartice se najčešće koriste (korisno terapeutu).
5. **Drag & drop** za mijenjanje redoslijeda.
6. **Podaci ustanove u dashboardu:** promjena naziva, logo.
7. **Rad bez interneta:** kopija ploče u pregledniku (IndexedDB) da govori i kad padne Wi-Fi. Vrijedi napraviti ako se na susretu pokaže da korisnik nema stabilan internet.

---

## 22. Korisni linkovi

- TypeScript priručnik: https://www.typescriptlang.org/docs/handbook/intro.html
- React + TypeScript cheatsheet: https://react-typescript-cheatsheet.netlify.app
- React: https://react.dev
- Vite: https://vite.dev
- Express: https://expressjs.com
- zod: https://zod.dev
- tsx: https://tsx.is
- Firebase dokumentacija: https://firebase.google.com/docs
- Cloud Functions + Express (onRequest): https://firebase.google.com/docs/functions/http-events
- Cloud Functions s TypeScriptom: https://firebase.google.com/docs/functions/typescript
- Firebase Emulator Suite: https://firebase.google.com/docs/emulator-suite
- Custom claims (uloge u Firebase Authu): https://firebase.google.com/docs/auth/admin/custom-claims
- Firebase cijene: https://firebase.google.com/pricing
- Promjene za Cloud Storage i Blaze plan: https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024
- Web Speech API (MDN): https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- MediaRecorder (MDN): https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder
- ARASAAC: https://arasaac.org (dokumentacija API-ja u odjeljku za developere; licenca CC BY-NC-SA, obavezno navesti autora: *Piktogrami: Sergio Palao. Vlasništvo: Vlada Aragonije. Izvor: ARASAAC.*)
- Smjernice za pristupačnost (WCAG): https://www.w3.org/WAI/standards-guidelines/wcag/
- Primjer otvorene AAC aplikacije: Cboard (https://www.cboard.io)
