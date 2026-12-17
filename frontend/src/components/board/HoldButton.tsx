import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createHold } from '../../hold';

const HOLD_MS = 3000; // isto trajanje ima animacija .exit.holding u app.css

// Izlaz iz ploče: treba ga držati, da dijete ne izađe slučajnim klikom
export default function HoldButton({ onHold }: { onHold: () => void }) {
  const onHoldRef = useRef(onHold);
  useEffect(() => {
    onHoldRef.current = onHold;
  }, [onHold]);

  const hold = useRef<ReturnType<typeof createHold> | null>(null);
  useEffect(() => {
    const current = createHold(HOLD_MS, () => onHoldRef.current());
    hold.current = current;
    return current.cancel;
  }, []);

  const [holding, setHolding] = useState(false);

  function start(): void {
    hold.current?.start();
    setHolding(true);
  }

  function stop(): void {
    hold.current?.cancel();
    setHolding(false);
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) start(); // držanje tipke šalje keydown više puta
  }

  return (
    <button
      type="button"
      className={holding ? 'exit holding' : 'exit'}
      aria-label="Izlaz iz ploče, držite 3 sekunde"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={event => event.preventDefault()} // dugi dodir inače otvara izbornik
      onKeyDown={handleKeyDown}
      onKeyUp={stop}
      onBlur={stop}
    >
      ✕
    </button>
  );
}
