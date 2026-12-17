// Početne kategorije i kartice koje dobije svaka nova ustanova

// Emoji kao početna slika: SVG u data URL-u, pa ne trebaju datoteke u Storageu
export function emojiImage(emoji: string): string {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
    `<text x="50" y="54" font-size="80" text-anchor="middle" dominant-baseline="middle">${emoji}</text>` +
    '</svg>';
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

interface StarterCard {
  label: string;
  emoji: string;
  speakText?: string; // samo ako se razlikuje od natpisa
}

interface StarterCategory {
  name: string;
  emoji: string;
  cards: StarterCard[];
}

// Redoslijed u popisu je redoslijed na ploči
export const starterBoard: StarterCategory[] = [
  {
    name: 'Osnovno',
    emoji: '💬',
    cards: [
      { label: 'Da', emoji: '✅' },
      { label: 'Ne', emoji: '❌' },
      { label: 'Voda', emoji: '💧', speakText: 'Želim vode' },
      { label: 'Hrana', emoji: '🍎', speakText: 'Želim jesti' },
      { label: 'Boli me', emoji: '🤕' },
      { label: 'WC', emoji: '🚽', speakText: 'Moram na WC' },
    ],
  },
  {
    name: 'Hrana i piće',
    emoji: '🍽️',
    cards: [
      { label: 'Jabuka', emoji: '🍏' },
      { label: 'Kruh', emoji: '🍞' },
      { label: 'Mlijeko', emoji: '🥛' },
      { label: 'Sok', emoji: '🧃' },
    ],
  },
  {
    name: 'Osjećaji',
    emoji: '😊',
    cards: [
      { label: 'Veselje', emoji: '😄' },
      { label: 'Tuga', emoji: '😢' },
      { label: 'Ljutnja', emoji: '😠' },
      { label: 'Strah', emoji: '😨' },
    ],
  },
];
