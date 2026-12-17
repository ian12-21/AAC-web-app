import { describe, expect, it } from 'vitest';
import { getSpeakText, getVoices, hasCroatianVoice, speak } from './speech';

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
});
