// Početni ekran zaposlenika: pregled, uređivanje ploče i postavke uređaja
import { useState } from 'react';
import type { Board, Me } from '@shared/api';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase';
import type { Settings } from '../../settings';
import type { ApiState } from '../../useApi';
import { plural } from '../../plural';
import ArasaacCredit from './ArasaacCredit';
import BoardEditor from './BoardEditor';
import MembersPanel from './MembersPanel';
import SettingsPanel from './SettingsPanel';
import VoiceWarning from './VoiceWarning';

interface DashboardProps {
  me: ApiState<Me>;
  board: ApiState<Board>;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  onStartBoard: () => void;
}

const TABS = [
  { id: 'overview', label: 'Pregled' },
  { id: 'editor', label: 'Kartice i kategorije' },
  { id: 'settings', label: 'Postavke' },
  { id: 'members', label: 'Članovi' }, // samo admin
] as const;
type Tab = (typeof TABS)[number]['id'];

export default function Dashboard({ me, board, settings, onSettingsChange, onStartBoard }: DashboardProps) {
  const [tab, setTab] = useState<Tab>('overview');

  // Bez podataka o korisniku (npr. račun bez ustanove) nema dashboarda, ali odjava mora raditi
  if (!me.data) {
    return (
      <main className="screen">
        <div className="panel">
          {me.loading ? (
            <p className="message" role="status">Učitavam podatke...</p>
          ) : (
            <>
              <p className="message error" role="alert">{me.error}</p>
              <button type="button" className="button primary" onClick={() => void me.reload()}>
                Pokušaj ponovno
              </button>
            </>
          )}
          <button type="button" className="button" onClick={() => void signOut(auth)}>
            Odjava
          </button>
        </div>
      </main>
    );
  }

  const isAdmin = me.data.role === 'admin';

  return (
    <div className="dash">
      <header className="dash-bar">
        <div>
          <h1>{me.data.institution.name}</h1>
          <p className="hint">{me.data.email}</p>
        </div>
        <button type="button" className="button" onClick={() => void signOut(auth)}>
          Odjava
        </button>
      </header>
      <nav className="tabs" aria-label="Dijelovi dashboarda">
        {TABS.filter(t => t.id !== 'members' || isAdmin).map(t => (
          <button
            key={t.id}
            type="button"
            className={t.id === tab ? 'tab active' : 'tab'}
            aria-current={t.id === tab ? 'page' : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <main className="dash-main">
        {tab === 'overview' && <Overview board={board} hasPin={settings.pin !== null} onStartBoard={onStartBoard} />}
        {tab === 'editor' && <BoardEditor board={board} settings={settings} />}
        {tab === 'settings' && <SettingsPanel settings={settings} onChange={onSettingsChange} />}
        {tab === 'members' && isAdmin && <MembersPanel me={me.data} />}
      </main>
    </div>
  );
}

function Overview({ board, hasPin, onStartBoard }: { board: ApiState<Board>; hasPin: boolean; onStartBoard: () => void }) {
  const categories = board.data?.categories.length ?? 0;
  const cards = board.data?.cards.length ?? 0;
  return (
    <section className="section">
      <h2>Pregled</h2>
      <VoiceWarning />
      {board.data ? (
        <p>
          Na ploči je {categories} {plural(categories, 'kategorija', 'kategorije', 'kategorija')} i {cards}{' '}
          {plural(cards, 'kartica', 'kartice', 'kartica')}.
        </p>
      ) : board.error ? (
        <p className="message error" role="alert">Ploča se nije učitala. {board.error}</p>
      ) : (
        <p role="status">Učitavam ploču...</p>
      )}
      <button type="button" className="button primary big" onClick={onStartBoard}>
        Pokreni ploču
      </button>
      <p className="hint">
        Za izlaz iz ploče držite gumb ✕ u gornjem desnom kutu 3 sekunde
        {hasPin ? ', pa upišite PIN.' : '. PIN za izlaz možete postaviti u Postavkama.'}
      </p>
      <ArasaacCredit />
    </section>
  );
}
