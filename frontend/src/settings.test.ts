import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, isBoardOpen, loadSettings, moveItem, saveSettings, setBoardOpen } from './settings';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

describe('postavke', () => {
  it('bez spremljenih ili s pokvarenim podacima vraća zadane', () => {
    expect(loadSettings(memoryStorage())).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(memoryStorage({ 'aac-postavke': '{nije json' }))).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(memoryStorage({ 'aac-postavke': '"tekst"' }))).toEqual(DEFAULT_SETTINGS);
  });

  it('ograniči vrijednosti i odbaci neispravan PIN', () => {
    const storage = memoryStorage({
      'aac-postavke': JSON.stringify({ columns: 12, rate: 9, voiceURI: '', pin: '12a4' }),
    });
    expect(loadSettings(storage)).toEqual({ columns: 6, rate: 1.5, voiceURI: null, pin: null });
  });

  it('spremljeno se učita natrag', () => {
    const storage = memoryStorage();
    const settings = { columns: 4, rate: 1, voiceURI: 'Microsoft Matej', pin: '0420' };
    saveSettings(settings, storage);
    expect(loadSettings(storage)).toEqual(settings);
  });

  it('pamti je li ploča otvorena', () => {
    const storage = memoryStorage();
    expect(isBoardOpen(storage)).toBe(false);
    setBoardOpen(true, storage);
    expect(isBoardOpen(storage)).toBe(true);
    setBoardOpen(false, storage);
    expect(isBoardOpen(storage)).toBe(false);
  });
});

describe('moveItem', () => {
  it('pomiče gore i dolje', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
  });

  it('na rubu ne mijenja ništa', () => {
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
  });
});
