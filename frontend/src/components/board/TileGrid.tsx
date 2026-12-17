import type { CSSProperties } from 'react';

interface Tile {
  id: string;
  imageUrl: string;
  order: number;
}

interface TileGridProps<T extends Tile> {
  items: T[];
  labelOf: (item: T) => string;
  columns: number;
  pressedId?: string | null;
  onSelect: (item: T) => void;
}

// Mreža velikih gumba sa slikom i natpisom; ista za kategorije i za kartice
export default function TileGrid<T extends Tile>({
  items,
  labelOf,
  columns,
  pressedId = null,
  onSelect,
}: TileGridProps<T>) {
  const sorted = [...items].sort((a, b) => a.order - b.order);

  return (
    <div className="grid" style={{ '--columns': columns } as CSSProperties}>
      {sorted.map(item => (
        <button
          key={item.id}
          type="button"
          className={item.id === pressedId ? 'card pressed' : 'card'}
          onClick={() => onSelect(item)}
        >
          {/* alt="" jer je natpis već ispod slike; inače čitač ekrana riječ pročita dvaput */}
          <img src={item.imageUrl} alt="" />
          <span>{labelOf(item)}</span>
        </button>
      ))}
    </div>
  );
}
