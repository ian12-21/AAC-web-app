import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

interface PinPadProps {
  pin: string;
  onSuccess: () => void;
  onCancel: () => void;
  onForgot: () => void; // odjava: ponovna prijava traži lozinku
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

// Unos PIN-a za izlaz iz ploče; radi mišem, dodirom i tipkovnicom (znamenke, Backspace, Escape)
export default function PinPad({ pin, onSuccess, onCancel, onForgot }: PinPadProps) {
  const [entered, setEntered] = useState('');
  const [wrong, setWrong] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => dialog.current?.focus(), []);

  function press(digit: string): void {
    const next = entered + digit;
    setWrong(false);
    if (next.length < pin.length) {
      setEntered(next);
      return;
    }
    if (next === pin) {
      onSuccess();
      return;
    }
    setEntered('');
    setWrong(true);
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (/^\d$/.test(event.key)) press(event.key);
    else if (event.key === 'Backspace') setEntered(value => value.slice(0, -1));
    else if (event.key === 'Escape') onCancel();
    else return;
    event.preventDefault();
  }

  return (
    <div className="overlay">
      <div
        ref={dialog}
        className="pinpad"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pin-title"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <h2 id="pin-title">Upišite PIN</h2>
        <p className="pin-dots" aria-label={`Upisano znamenki: ${entered.length} od ${pin.length}`}>
          {Array.from({ length: pin.length }, (_, i) => (i < entered.length ? '●' : '○')).join(' ')}
        </p>
        <p className="message error" role="alert">{wrong ? 'Pogrešan PIN' : ''}</p>
        <div className="pin-keys">
          {DIGITS.map(digit => (
            <button key={digit} type="button" className="button" onClick={() => press(digit)}>
              {digit}
            </button>
          ))}
          <button type="button" className="button" aria-label="Obriši znamenku" onClick={() => setEntered(v => v.slice(0, -1))}>
            ⌫
          </button>
          <button type="button" className="button" onClick={() => press('0')}>
            0
          </button>
          <button type="button" className="button" onClick={onCancel}>
            Natrag
          </button>
        </div>
        <button type="button" className="button link" onClick={onForgot}>
          Zaboravljen PIN? Odjava
        </button>
      </div>
    </div>
  );
}
