import { describe, expect, it } from 'vitest';
import { emojiImage, MOCK_CATEGORY_ID, mockCards } from './mockCards';

describe('mockCards', () => {
  it('ima točno 6 kartica s početnim riječima', () => {
    expect(mockCards.map(c => c.label)).toEqual(['Da', 'Ne', 'Voda', 'Hrana', 'Boli me', 'WC']);
  });

  it('redoslijed je 0–5 i ID-evi su jedinstveni', () => {
    expect(mockCards.map(c => c.order)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(new Set(mockCards.map(c => c.id)).size).toBe(6);
  });

  it('sve kartice su u istoj kategoriji i imaju SVG sliku', () => {
    for (const card of mockCards) {
      expect(card.categoryId).toBe(MOCK_CATEGORY_ID);
      expect(card.imageUrl.startsWith('data:image/svg+xml,')).toBe(true);
    }
  });

  it('emojiImage kodira emoji u SVG', () => {
    expect(decodeURIComponent(emojiImage('💧'))).toContain('💧');
  });
});
