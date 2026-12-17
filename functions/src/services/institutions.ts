import type { Auth } from 'firebase-admin/auth';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { emojiImage, starterBoard } from '../starterBoard.js';
import type { Role } from '../types/api.js';

// Nova ustanova s prvim adminom i početnim karticama. Ili se upiše sve ili ništa.
export async function createInstitution(
  auth: Auth,
  db: Firestore,
  input: { name: string; email: string },
): Promise<{ institutionId: string }> {
  const email = input.email.trim().toLowerCase();
  const role: Role = 'admin';

  // Prvo korisnik: ako email već postoji, ovdje stanemo i u bazi ne ostane prazna ustanova
  const user = await auth.createUser({ email }); // bez lozinke, admin je postavlja sam

  try {
    const createdAt = FieldValue.serverTimestamp();
    const institution = db.collection('institutions').doc();
    await auth.setCustomUserClaims(user.uid, { institutionId: institution.id, role });

    const batch = db.batch();
    batch.set(institution, { name: input.name.trim(), createdAt });
    batch.set(institution.collection('members').doc(user.uid), { email, role, createdAt });

    starterBoard.forEach((starter, categoryOrder) => {
      const category = institution.collection('categories').doc();
      batch.set(category, {
        name: starter.name,
        imageUrl: emojiImage(starter.emoji),
        imagePath: null,
        order: categoryOrder,
        createdAt,
      });
      starter.cards.forEach((card, cardOrder) => {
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
    return { institutionId: institution.id };
  } catch (err) {
    await auth.deleteUser(user.uid); // da se skripta može ponoviti s istim emailom
    throw err;
  }
}
