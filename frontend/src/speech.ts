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

// Svi glasovi preglednika, hrvatski prvi (za izbor u postavkama)
export function getVoices(): SpeechSynthesisVoice[] {
  const voices = synth?.getVoices() ?? [];
  const croatian = (v: SpeechSynthesisVoice) => (v.lang.startsWith('hr') ? 0 : 1);
  return [...voices].sort((a, b) => croatian(a) - croatian(b) || a.name.localeCompare(b.name));
}

// Javlja kad preglednik učita glasove; vraća funkciju za odjavu
export function onVoicesChanged(listener: () => void): () => void {
  synth?.addEventListener('voiceschanged', listener);
  return () => synth?.removeEventListener('voiceschanged', listener);
}

// `||`, a ne `??`: prazan speakText znači "izgovori natpis"
export const getSpeakText = (card: Pick<Card, 'label' | 'speakText'>): string =>
  card.speakText || card.label;

// Snimka koja upravo svira; novi dodir je zaustavi, da se dvije ne preklapaju
let currentAudio: HTMLAudioElement | null = null;

function stopAudio(): void {
  currentAudio?.pause();
  currentAudio = null;
}

// voiceURI: glas izabran u postavkama; ako ga na ovom računalu nema, hrvatski
export function speak(text: string, rate = 0.9, voiceURI: string | null = null): void {
  stopAudio();
  if (!synth) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'hr-HR';
  utterance.rate = rate;              // malo sporije = razgovjetnije
  const chosen = voiceURI ? synth.getVoices().find(v => v.voiceURI === voiceURI) : undefined;
  const voice = chosen ?? croatianVoice;
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }

  synth.cancel();                     // prekini prethodni izgovor
  synth.speak(utterance);
}

export function playCard(card: Card, rate = 0.9, voiceURI: string | null = null): void {
  const text = getSpeakText(card);

  if (card.audioUrl) {
    stopAudio();
    synth?.cancel();
    const audio = new Audio(card.audioUrl);
    currentAudio = audio;
    // Snimka iz Cloud Storagea; ako se ne može pustiti, koristi sintetizator.
    // Snimka koju je novi dodir prekinuo također "ne uspije": tada ne govori ništa.
    audio.play().catch(() => {
      if (currentAudio === audio) speak(text, rate, voiceURI);
    });
  } else {
    speak(text, rate, voiceURI);
  }
}
