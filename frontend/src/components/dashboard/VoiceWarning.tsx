import { useCroatianVoice } from '../../useCroatianVoice';

// Upozorenje zaposleniku kad na ovom računalu nema hrvatskog glasa
export default function VoiceWarning() {
  if (useCroatianVoice()) return null;
  return (
    <p className="notice-box" role="status">
      Na ovom računalu nema hrvatskog glasa, pa kartice bez snimke mogu zvučati strano. Preporučujemo
      Microsoft Edge ili snimanje vlastitog glasa.
    </p>
  );
}
