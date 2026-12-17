import { useState } from 'react';
import type { Board, Card, Category } from '@shared/api';
import { api } from '../../api';
import { audioChange } from '../../audioChange';
import { moveItem, type Settings } from '../../settings';
import { speak } from '../../speech';
import type { ApiState } from '../../useApi';
import { plural } from '../../plural';
import ItemForm, { type ItemFormValues } from './ItemForm';

type FormState = { kind: 'category'; item: Category | null } | { kind: 'card'; item: Card | null } | null;

interface BoardEditorProps {
  board: ApiState<Board>;
  settings: Settings;
}

const byOrder = <T extends { order: number }>(items: T[]) => [...items].sort((a, b) => a.order - b.order);

export default function BoardEditor({ board, settings }: BoardEditorProps) {
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!board.data) {
    if (board.loading) return <p role="status">Učitavam ploču...</p>;
    return (
      <div className="section">
        <p className="message error" role="alert">Ploča se nije učitala. {board.error}</p>
        <button type="button" className="button primary" onClick={() => void board.reload()}>
          Pokušaj ponovno
        </button>
      </div>
    );
  }

  const categories = byOrder(board.data.categories);
  const allCards = board.data.cards;
  const category = categories.find(c => c.id === categoryId) ?? null;
  const cards = category ? byOrder(allCards.filter(card => card.categoryId === category.id)) : [];
  const countOf = (id: string) => allCards.filter(card => card.categoryId === id).length;

  // Svaka izmjena: poziv API-ja, pa ponovno učitavanje ploče (što je u bazi, to se vidi)
  async function run(action: () => Promise<unknown>): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Spremanje nije uspjelo.');
    } finally {
      await board.reload();
      setBusy(false);
    }
  }

  async function saveForm(values: ItemFormValues): Promise<void> {
    if (!form) return;
    const image = values.image ?? undefined;
    if (form.kind === 'category') {
      if (form.item) await api.updateCategory(form.item.id, { name: values.name, image });
      else if (values.image) await api.createCategory({ name: values.name, image: values.image });
    } else {
      const text = { label: values.name, speakText: values.speakText, ...(await audioChange(values.audio)) };
      if (form.item) await api.updateCard(form.item.id, { ...text, categoryId: values.categoryId, image });
      else if (values.image) await api.createCard({ ...text, categoryId: values.categoryId, image: values.image });
    }
    await board.reload();
    setForm(null); // greške ostaju u formi (baci ih ItemForm)
  }

  if (form) {
    const isCard = form.kind === 'card';
    const item = form.item;
    return (
      <ItemForm
        title={item ? `Uredi ${isCard ? 'karticu' : 'kategoriju'}` : isCard ? 'Nova kartica' : 'Nova kategorija'}
        nameLabel={isCard ? 'Natpis' : 'Naziv'}
        isCard={isCard}
        categories={isCard ? categories : []}
        initial={{
          name: item ? ('label' in item ? item.label : item.name) : '',
          speakText: item && 'speakText' in item ? item.speakText : null,
          imageUrl: item?.imageUrl ?? null,
          audioUrl: item && 'audioUrl' in item ? item.audioUrl : null,
          categoryId: item && 'categoryId' in item ? item.categoryId : (categoryId ?? ''),
        }}
        onPreview={text => speak(text, settings.rate, settings.voiceURI)}
        onSubmit={saveForm}
        onCancel={() => setForm(null)}
      />
    );
  }

  function move<T extends { id: string }>(list: T[], index: number, delta: number, save: (ids: string[]) => Promise<void>) {
    const ids = moveItem(list, index, delta).map(item => item.id);
    void run(() => save(ids));
  }

  function remove(item: Category | Card): void {
    if ('categoryId' in item) {
      if (window.confirm(`Obrisati karticu "${item.label}"?`)) void run(() => api.deleteCard(item.id));
      return;
    }
    const n = countOf(item.id);
    const question =
      n === 0
        ? `Obrisati kategoriju "${item.name}"?`
        : `Obrisati kategoriju "${item.name}" i ${n} ${plural(n, 'karticu', 'kartice', 'kartica')} u njoj?`;
    if (window.confirm(question)) void run(() => api.deleteCategory(item.id));
  }

  const rows = category ? cards : categories;
  return (
    <section className="section">
      {category ? (
        <>
          <button type="button" className="button" onClick={() => setCategoryId(null)}>
            ← Sve kategorije
          </button>
          <h2>Kategorija: {category.name}</h2>
        </>
      ) : (
        <h2>Kategorije</h2>
      )}
      {error && <p className="message error" role="alert">{error}</p>}
      {rows.length === 0 && <p>{category ? 'Ova kategorija još nema kartica.' : 'Još nema kategorija.'}</p>}
      <ul className="item-list" aria-busy={busy}>
        {rows.map((item, index) => {
          const name = 'label' in item ? item.label : item.name;
          return (
            <li key={item.id} className="item-row">
              <img src={item.imageUrl} alt="" />
              <div className="item-text">
                <strong>{name}</strong>
                {'label' in item ? (
                  item.speakText && <span className="hint">Izgovara: {item.speakText}</span>
                ) : (
                  <span className="hint">
                    {countOf(item.id)} {plural(countOf(item.id), 'kartica', 'kartice', 'kartica')}
                  </span>
                )}
              </div>
              <div className="item-actions">
                <button
                  type="button"
                  className="button small"
                  aria-label={`Pomakni ${name} gore`}
                  disabled={busy || index === 0}
                  onClick={() =>
                    category
                      ? move(cards, index, -1, api.reorderCards)
                      : move(categories, index, -1, api.reorderCategories)
                  }
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="button small"
                  aria-label={`Pomakni ${name} dolje`}
                  disabled={busy || index === rows.length - 1}
                  onClick={() =>
                    category
                      ? move(cards, index, 1, api.reorderCards)
                      : move(categories, index, 1, api.reorderCategories)
                  }
                >
                  ↓
                </button>
                {!category && (
                  <button type="button" className="button small" disabled={busy} onClick={() => setCategoryId(item.id)}>
                    Kartice
                  </button>
                )}
                <button
                  type="button"
                  className="button small"
                  disabled={busy}
                  onClick={() =>
                    setForm('label' in item ? { kind: 'card', item } : { kind: 'category', item })
                  }
                >
                  Uredi
                </button>
                <button type="button" className="button small danger" disabled={busy} onClick={() => remove(item)}>
                  Obriši
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="button primary"
        disabled={busy}
        onClick={() => setForm(category ? { kind: 'card', item: null } : { kind: 'category', item: null })}
      >
        {category ? '+ Nova kartica' : '+ Nova kategorija'}
      </button>
    </section>
  );
}
