import type { CSSProperties } from 'react';
import type { Card } from '@shared/api';

interface CardGridProps {
  cards: Card[];
  categoryId: string;
  columns: number;
  pressedId: string | null;
  onCardClick: (card: Card) => void;
}

export default function CardGrid({ cards, categoryId, columns, pressedId, onCardClick }: CardGridProps) {
  const visible = cards
    .filter(card => card.categoryId === categoryId)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="grid" style={{ '--columns': columns } as CSSProperties}>
      {visible.map(card => (
        <button
          key={card.id}
          type="button"
          className={card.id === pressedId ? 'card pressed' : 'card'}
          onClick={() => onCardClick(card)}
        >
          {/* alt="" jer je natpis već ispod slike; inače čitač ekrana riječ pročita dvaput */}
          <img src={card.imageUrl} alt="" />
          <span>{card.label}</span>
        </button>
      ))}
    </div>
  );
}
