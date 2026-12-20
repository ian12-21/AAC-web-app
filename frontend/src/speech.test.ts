import type { Card } from '@shared/api';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSpeakText, getVoices, hasCroatianVoice, playCard, speak } from './speech';

// Lažni <audio>: pamti koje su snimke napravljene i jesu li zaustavljene
class FakeAudio {
  static made: FakeAudio[] = [];
  paused = false;
  src: string;
  constructor(src: string) {
    this.src = src;
    FakeAudio.made.push(this);
  }
  play = () => Promise.resolve();
  pause = () => {
    this.paused = true;
  };
}

const card = (audioUrl: string | null) => ({ label: 'Voda', speakText: null, audioUrl }) as Card;

afterEach(() => {
  vi.unstubAllGlobals();
  FakeAudio.made = [];
});

// Testovi rade u Nodeu, gdje speechSynthesis ne postoji (kao u nekim starijim preglednicima)
describe('speech', () => {
  it('izgovara natpis kad speakText nije zadan (null)', () => {
    expect(getSpeakText({ label: 'Voda', speakText: null })).toBe('Voda');
  });

  it('izgovara natpis kad je speakText prazan', () => {
    expect(getSpeakText({ label: 'Voda', speakText: '' })).toBe('Voda');
  });

  it('izgovara speakText kad je zadan', () => {
    expect(getSpeakText({ label: 'Voda', speakText: 'Želim vode, molim' })).toBe('Želim vode, molim');
  });

  it('ne ruši se bez speechSynthesis', () => {
    expect(() => speak('Da')).not.toThrow();
    expect(hasCroatianVoice()).toBe(false);
    expect(getVoices()).toEqual([]);
  });

  it('novi dodir zaustavi snimku koja još svira, da se dvije ne preklapaju', () => {
    vi.stubGlobal('Audio', FakeAudio);
    playCard(card('a.wav'));
    playCard(card('a.wav'));
    playCard(card('b.wav'));
    expect(FakeAudio.made.map(a => [a.src, a.paused])).toEqual([
      ['a.wav', true],
      ['a.wav', true],
      ['b.wav', false],
    ]);
  });

  it('kartica bez snimke zaustavi snimku prethodne kartice', () => {
    vi.stubGlobal('Audio', FakeAudio);
    playCard(card('a.wav'));
    playCard(card(null));
    expect(FakeAudio.made[0]!.paused).toBe(true);
  });
});
