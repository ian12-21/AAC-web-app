// Faza 1: kartice zapisane u kodu. Od faze 2 ploča dolazi s backenda (GET /api/board).
import type { Card } from '@shared/api';

// Emoji kao privremena slika: SVG u data URL-u, pa ne trebaju datoteke
export function emojiImage(emoji: string): string {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
    `<text x="50" y="54" font-size="80" text-anchor="middle" dominant-baseline="middle">${emoji}</text>` +
    '</svg>';
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const MOCK_CATEGORY_ID = 'osnovno';

const starter: Array<[label: string, emoji: string, speakText: string | null]> = [
  ['Da', '✅', null],
  ['Ne', '❌', null],
  ['Voda', '💧', 'Želim vode'],
  ['Hrana', '🍎', 'Gladan sam'],
  ['Boli me', '🤕', null],
  ['WC', '🚽', 'Moram na WC'],
];

export const mockCards: Card[] = starter.map(([label, emoji, speakText], i) => ({
  id: `mock-${i + 1}`,
  categoryId: MOCK_CATEGORY_ID,
  label,
  speakText,
  imageUrl: emojiImage(emoji),
  audioUrl: null,
  order: i,
}));
