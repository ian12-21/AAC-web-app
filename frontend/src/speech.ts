import type { Card } from '@shared/api';

// Neki preglednici nemaju sintetizator; aplikacija se tada ne smije srušiti
const synth: SpeechSynthesis | null =
  typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;

let croatianVoice: SpeechSynthesisVoice | null = null;

// Glasovi se učitavaju asinkrono, pa ih tražimo kad budu spremni
function loadVoices(): void {
  croatianVoice = synth?.getVoices().find(v => v.lang.startsWith('hr')) ?? null;
}
if (synth) {
  loadVoices();
  synth.onvoiceschanged = loadVoices;
}

export const hasCroatianVoice = (): boolean => croatianVoice !== null;

// `||`, a ne `??`: prazan speakText znači "izgovori natpis"
export const getSpeakText = (card: Pick<Card, 'label' | 'speakText'>): string =>
  card.speakText || card.label;

export function speak(text: string, rate = 0.9): void {
  if (!synth) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'hr-HR';
  utterance.rate = rate;              // malo sporije = razgovjetnije
  if (croatianVoice) utterance.voice = croatianVoice;

  synth.cancel();                     // prekini prethodni izgovor
  synth.speak(utterance);
}

export function playCard(card: Card, rate = 0.9): void {
  const text = getSpeakText(card);

  if (card.audioUrl) {
    // Snimka iz Cloud Storagea; ako se ne može pustiti, koristi sintetizator
    new Audio(card.audioUrl).play().catch(() => speak(text, rate));
  } else {
    speak(text, rate);
  }
}
