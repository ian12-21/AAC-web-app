// Postavke vezane uz uređaj (ne uz ustanovu): pamte se u pregledniku

export interface Settings {
  columns: number;         // 2 do 6
  rate: number;            // brzina govora, 0.5 do 1.5
  voiceURI: string | null; // null = hrvatski glas ako postoji
  pin: string | null;      // 4 znamenke; null = izlaz samo držanjem gumba
}

export const DEFAULT_SETTINGS: Settings = { columns: 3, rate: 0.9, voiceURI: null, pin: null };
export const MIN_COLUMNS = 2;
export const MAX_COLUMNS = 6;
const KEY = 'aac-postavke';
const BOARD_KEY = 'aac-ploca-otvorena';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const isValidPin = (pin: string): boolean => /^\d{4}$/.test(pin);

// Iz preglednika može doći bilo što (stara verzija, ručna izmjena), pa sve provjerimo
export function loadSettings(storage: Pick<Storage, 'getItem'> = localStorage): Settings {
  let raw: unknown;
  try {
    raw = JSON.parse(storage.getItem(KEY) ?? 'null');
  } catch {
    raw = null;
  }
  const saved = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const { columns, rate, voiceURI, pin } = saved;
  return {
    columns:
      typeof columns === 'number' && Number.isFinite(columns)
        ? clamp(Math.round(columns), MIN_COLUMNS, MAX_COLUMNS)
        : DEFAULT_SETTINGS.columns,
    rate: typeof rate === 'number' && Number.isFinite(rate) ? clamp(rate, 0.5, 1.5) : DEFAULT_SETTINGS.rate,
    voiceURI: typeof voiceURI === 'string' && voiceURI ? voiceURI : null,
    pin: typeof pin === 'string' && isValidPin(pin) ? pin : null,
  };
}

export function saveSettings(settings: Settings, storage: Pick<Storage, 'setItem'> = localStorage): void {
  storage.setItem(KEY, JSON.stringify(settings));
}

// Je li ploča bila otvorena: osvježavanje stranice ne smije zaobići PIN.
// sessionStorage, pa novi prozor ili nova prijava kreću od dashboarda.
export const isBoardOpen = (storage: Pick<Storage, 'getItem'> = sessionStorage): boolean =>
  storage.getItem(BOARD_KEY) === '1';

export function setBoardOpen(open: boolean, storage: Pick<Storage, 'setItem' | 'removeItem'> = sessionStorage): void {
  if (open) storage.setItem(BOARD_KEY, '1');
  else storage.removeItem(BOARD_KEY);
}

// Pomakni element za `delta` mjesta; na rubu popisa ništa se ne mijenja
export function moveItem<T>(list: readonly T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return [...list];
  const result = [...list];
  const [item] = result.splice(index, 1);
  result.splice(target, 0, item as T);
  return result;
}
