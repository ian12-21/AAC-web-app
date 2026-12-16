import { useEffect, useRef, useState } from 'react';
import type { Card } from '@shared/api';
import { createClickGuard } from '../../clickGuard';
import { MOCK_CATEGORY_ID, mockCards } from '../../mockCards';
import { playCard } from '../../speech';
import CardGrid from './CardGrid';

const FLASH_MS = 300;

export default function Board() {
  const guard = useRef(createClickGuard());
  const flashTimer = useRef<number | undefined>(undefined);
  const [pressedId, setPressedId] = useState<string | null>(null);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  function handleCardClick(card: Card): void {
    if (!guard.current()) return; // ignoriraj klik unutar 0,5 s
    playCard(card);
    setPressedId(card.id); // vizualna potvrda klika
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setPressedId(null), FLASH_MS);
  }

  return (
    <main className="board">
      <CardGrid
        cards={mockCards}
        categoryId={MOCK_CATEGORY_ID}
        columns={3}
        pressedId={pressedId}
        onCardClick={handleCardClick}
      />
    </main>
  );
}
