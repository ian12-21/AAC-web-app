import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ArasaacResult, Category, ImageInput } from '@shared/api';
import type { AudioState } from '../../audioChange';
import { imagePreviewUrl, resizeImage } from '../../image';
import PictogramPicker from './PictogramPicker';
import VoiceRecorder from './VoiceRecorder';

export interface ItemFormValues {
  name: string;
  speakText: string;
  image: ImageInput | null; // null = slika se ne mijenja
  categoryId: string;
  audio: AudioState; // kod kategorije uvijek 'keep'
}

interface ItemFormProps {
  title: string;
  nameLabel: string;
  initial: {
    name: string;
    speakText: string | null;
    imageUrl: string | null;
    audioUrl: string | null;
    categoryId: string;
  };
  isCard: boolean;
  categories: Category[]; // za premještanje kartice; prazno kod kategorije
  onPreview: (text: string) => void;
  onSubmit: (values: ItemFormValues) => Promise<void>;
  onCancel: () => void;
}

// Forma za novu ili postojeću kategoriju i karticu
export default function ItemForm({
  title,
  nameLabel,
  initial,
  isCard,
  categories,
  onPreview,
  onSubmit,
  onCancel,
}: ItemFormProps) {
  const [name, setName] = useState(initial.name);
  const [speakText, setSpeakText] = useState(initial.speakText ?? '');
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [image, setImage] = useState<ImageInput | null>(null);
  const [preview, setPreview] = useState(initial.imageUrl); // URL za prikaz odabrane slike
  const [source, setSource] = useState<'photo' | 'pictogram'>('photo');
  const [audio, setAudio] = useState<AudioState>({ kind: 'keep' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), []);

  async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const resized = await resizeImage(file);
      setImage(resized);
      setPreview(imagePreviewUrl(resized));
    } catch (err) {
      event.target.value = '';
      setError(err instanceof Error ? err.message : 'Slika se ne može otvoriti.');
    }
  }

  function handlePick(result: ArasaacResult): void {
    setImage({ type: 'arasaac', id: result.id });
    setPreview(result.imageUrl);
    setError(null);
  }

  async function handleSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!name.trim()) {
      setError(`Upišite ${nameLabel.toLowerCase()}.`);
      return;
    }
    if (!preview) {
      setError('Odaberite fotografiju ili piktogram.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ name: name.trim(), speakText: speakText.trim(), image, categoryId, audio });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Spremanje nije uspjelo.');
      setBusy(false);
    }
  }

  return (
    <form className="section item-form" onSubmit={e => void handleSubmit(e)}>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      <label className="field">
        {nameLabel}
        <input value={name} maxLength={isCard ? 50 : 40} required onChange={e => setName(e.target.value)} />
      </label>

      {isCard && (
        <>
          <label className="field">
            Što se izgovara
            <input
              value={speakText}
              maxLength={200}
              placeholder={name || 'npr. Želim vode, molim'}
              aria-describedby="speak-hint"
              onChange={e => setSpeakText(e.target.value)}
            />
          </label>
          <span id="speak-hint" className="hint">
            Ako ostane prazno, izgovara se natpis.
          </span>
          <button type="button" className="button" onClick={() => onPreview(speakText.trim() || name.trim())}>
            Poslušaj
          </button>
          {categories.length > 1 && (
            <label className="field">
              Kategorija
              <select value={categoryId} onChange={e => setCategoryId(e.target.value)}>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}

      {isCard && <VoiceRecorder audioUrl={initial.audioUrl} state={audio} onChange={setAudio} />}

      <fieldset className="choices">
        <legend>Slika</legend>
        {(['photo', 'pictogram'] as const).map(value => (
          <button
            key={value}
            type="button"
            className={source === value ? 'button primary' : 'button'}
            aria-pressed={source === value}
            onClick={() => setSource(value)}
          >
            {value === 'photo' ? 'Fotografija' : 'Piktogram'}
          </button>
        ))}
      </fieldset>
      {source === 'photo' ? (
        <label className="field">
          Fotografija
          <input type="file" accept="image/*" onChange={e => void handleFile(e)} />
        </label>
      ) : (
        <PictogramPicker
          initialQuery={name.trim()}
          selectedId={image?.type === 'arasaac' ? image.id : null}
          onPick={handlePick}
        />
      )}
      {preview && <img className="preview" src={preview} alt="Odabrana slika" />}

      {error && <p className="message error" role="alert">{error}</p>}
      <div className="row">
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? 'Spremam...' : 'Spremi'}
        </button>
        <button type="button" className="button" disabled={busy} onClick={onCancel}>
          Odustani
        </button>
      </div>
    </form>
  );
}
