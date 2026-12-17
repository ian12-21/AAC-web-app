import { useEffect, useRef, useState } from 'react';
import type { Board, Card } from '@shared/api';
import { createClickGuard } from '../../clickGuard';
import { playCard } from '../../speech';
import type { ApiState } from '../../useApi';
import HoldButton from './HoldButton';
import TileGrid from './TileGrid';

const FLASH_MS = 300;
const COLUMNS = 3;

interface BoardScreenProps {
  board: ApiState<Board>;
  onExit: () => void;
}

export default function BoardScreen({ board, onExit }: BoardScreenProps) {
  // Jedna zaštita za sve klikove: dvostruki klik na kategoriju ne smije
  // pritisnuti i karticu koja se pojavi na istom mjestu
  const guard = useRef(createClickGuard());
  const flashTimer = useRef<number | undefined>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [pressedId, setPressedId] = useState<string | null>(null);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  // Pritisnuti gumb nestane kad se prikaz promijeni, pa fokus za tipkovnicu vratimo na vrh
  useEffect(() => heading.current?.focus(), [categoryId]);

  function openCategory(id: string | null): void {
    if (!guard.current()) return;
    setCategoryId(id);
  }

  function handleCardClick(card: Card): void {
    if (!guard.current()) return; // ignoriraj klik unutar 0,5 s
    playCard(card);
    setPressedId(card.id); // vizualna potvrda klika
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setPressedId(null), FLASH_MS);
  }

  const category = board.data?.categories.find(c => c.id === categoryId);

  function renderContent() {
    if (!board.data) {
      if (board.loading) return <p className="message" role="status">Učitavam ploču...</p>;
      return (
        <div className="notice">
          <p className="message error" role="alert">Ploča se nije učitala. {board.error}</p>
          <button type="button" className="button primary big" onClick={() => void board.reload()}>
            Pokušaj ponovno
          </button>
        </div>
      );
    }

    if (category) {
      const cards = board.data.cards.filter(card => card.categoryId === category.id);
      if (cards.length === 0) return <p className="message">Ova kategorija još nema kartica.</p>;
      return (
        <TileGrid
          key={category.id}
          items={cards}
          labelOf={card => card.label}
          columns={COLUMNS}
          pressedId={pressedId}
          onSelect={handleCardClick}
        />
      );
    }

    if (board.data.categories.length === 0) return <p className="message">Ploča je još prazna.</p>;
    return (
      <TileGrid
        key="categories"
        items={board.data.categories}
        labelOf={c => c.name}
        columns={COLUMNS}
        onSelect={c => openCategory(c.id)}
      />
    );
  }

  return (
    <main className="board">
      <header className="board-bar">
        {/* "Natrag" je uvijek na istom mjestu; na popisu kategorija to mjesto ostaje prazno */}
        <div className="board-back">
          {category && (
            <button type="button" className="button primary" onClick={() => openCategory(null)}>
              ← Natrag
            </button>
          )}
        </div>
        <h1 ref={heading} tabIndex={-1}>{category?.name ?? 'Kategorije'}</h1>
        <HoldButton onHold={onExit} />
      </header>
      {renderContent()}
    </main>
  );
}
