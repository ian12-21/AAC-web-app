// Testna ustanova za ručno isprobavanje (npm run seed): puna ploča i prijave bez emaila
import type { Auth } from 'firebase-admin/auth';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { emojiImage } from '../starterBoard.js';
import type { Role } from '../types/api.js';
import { createInstitution } from './institutions.js';

export const SEED_INSTITUTION = 'Testna ustanova';
export const SEED_PASSWORD = '123456'; // samo za testiranje; Firebase traži najmanje 6 znakova
export const SEED_USERS: { email: string; role: Role }[] = [
  { email: 'admin@t.hr', role: 'admin' },
  { email: 'clan@t.hr', role: 'member' },
  { email: 'clan2@t.hr', role: 'member' },
];

// Dolaze iza početnih kategorija iz starterBoard.ts
const extraCategories: { name: string; emoji: string; cards: { label: string; emoji: string; speakText?: string }[] }[] = [
  {
    name: 'Igra',
    emoji: '🧸',
    cards: [
      { label: 'Lopta', emoji: '⚽' },
      { label: 'Kocke', emoji: '🧱' },
      { label: 'Crtanje', emoji: '🖍️', speakText: 'Želim crtati' },
      { label: 'Ljuljačka', emoji: '🛝' },
      { label: 'Glazba', emoji: '🎵', speakText: 'Želim slušati glazbu' },
      { label: 'Knjiga', emoji: '📖', speakText: 'Pročitaj mi priču' },
    ],
  },
  {
    name: 'Ljudi',
    emoji: '👪',
    cards: [
      { label: 'Mama', emoji: '👩' },
      { label: 'Tata', emoji: '👨' },
      { label: 'Teta', emoji: '👩‍🏫' },
      { label: 'Prijatelj', emoji: '🧒' },
      { label: 'Doktor', emoji: '🧑‍⚕️' },
    ],
  },
  {
    name: 'Mjesta',
    emoji: '📍',
    cards: [
      { label: 'Kuća', emoji: '🏠', speakText: 'Želim ići kući' },
      { label: 'Vrtić', emoji: '🏫' },
      { label: 'Park', emoji: '🌳' },
      { label: 'Trgovina', emoji: '🛒' },
      { label: 'Auto', emoji: '🚗' },
    ],
  },
  {
    name: 'Odjeća',
    emoji: '👕',
    cards: [
      { label: 'Majica', emoji: '👕' },
      { label: 'Hlače', emoji: '👖' },
      { label: 'Cipele', emoji: '👟' },
      { label: 'Jakna', emoji: '🧥' },
      { label: 'Kapa', emoji: '🧢' },
      { label: 'Hladno mi je', emoji: '🥶' },
    ],
  },
];

export async function seedTestInstitution(auth: Auth, db: Firestore): Promise<{ institutionId: string }> {
  // Provjera prije ikakvog upisa: drugo pokretanje ne smije napraviti pola ustanove
  const { users: existing } = await auth.getUsers(SEED_USERS.map(({ email }) => ({ email })));
  if (existing.length > 0) {
    throw new Error(
      `Testni korisnici već postoje: ${existing.map(u => u.email).join(', ')}. ` +
        'Testna ustanova je vjerojatno već napravljena.',
    );
  }

  const { institutionId } = await createInstitution(auth, db, { name: SEED_INSTITUTION, email: SEED_USERS[0].email });
  const institution = db.doc(`institutions/${institutionId}`);

  try {
    await fillInstitution(auth, db, institutionId);
  } catch (err) {
    // Pola ustanove ne smije ostati: ponovno pokretanje bi stalo na "već postoje"
    await db.recursiveDelete(institution).catch(() => undefined);
    const { users } = await auth.getUsers(SEED_USERS.map(({ email }) => ({ email })));
    await auth.deleteUsers(users.map(u => u.uid)).catch(() => undefined);
    throw err;
  }
  return { institutionId };
}

async function fillInstitution(auth: Auth, db: Firestore, institutionId: string): Promise<void> {
  const [admin, ...members] = SEED_USERS;
  const institution = db.doc(`institutions/${institutionId}`);
  const createdAt = FieldValue.serverTimestamp();

  const adminUser = await auth.getUserByEmail(admin.email);
  await auth.updateUser(adminUser.uid, { password: SEED_PASSWORD });

  // Članovi isto kao kroz /api/members, samo s lozinkom umjesto emaila
  for (const { email, role } of members) {
    const user = await auth.createUser({ email, password: SEED_PASSWORD });
    await auth.setCustomUserClaims(user.uid, { institutionId, role });
    await institution.collection('members').doc(user.uid).set({ email, role, createdAt });
  }

  const startOrder = (await institution.collection('categories').count().get()).data().count;
  const batch = db.batch();
  extraCategories.forEach((extra, index) => {
    const category = institution.collection('categories').doc();
    batch.set(category, {
      name: extra.name,
      imageUrl: emojiImage(extra.emoji),
      imagePath: null,
      order: startOrder + index,
      createdAt,
    });
    extra.cards.forEach((card, cardOrder) => {
      batch.set(institution.collection('cards').doc(), {
        categoryId: category.id,
        label: card.label,
        speakText: card.speakText ?? null,
        imageUrl: emojiImage(card.emoji),
        imagePath: null,
        audioUrl: null,
        audioPath: null,
        order: cardOrder,
        createdAt,
      });
    });
  });
  await batch.commit();
}
