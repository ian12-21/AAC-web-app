// Početni ekran zaposlenika. U fazi 3 ovdje dolaze pregled, kartice i postavke.
import type { Me } from '@shared/api';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase';
import type { ApiState } from '../../useApi';

interface DashboardProps {
  me: ApiState<Me>;
  onStartBoard: () => void;
}

export default function Dashboard({ me, onStartBoard }: DashboardProps) {
  return (
    <main className="screen">
      <div className="panel">
        {me.data ? (
          <>
            <h1>{me.data.institution.name}</h1>
            <p>{me.data.email}</p>
            <button type="button" className="button primary big" onClick={onStartBoard}>
              Pokreni ploču
            </button>
            <p className="hint">Za izlaz iz ploče držite gumb ✕ u gornjem desnom kutu 3 sekunde.</p>
          </>
        ) : me.loading ? (
          <p className="message" role="status">Učitavam podatke...</p>
        ) : (
          <>
            <p className="message error" role="alert">{me.error}</p>
            <button type="button" className="button primary" onClick={() => void me.reload()}>
              Pokušaj ponovno
            </button>
          </>
        )}
        {/* Uvijek dostupno, i kad račun nema ustanovu */}
        <button type="button" className="button" onClick={() => void signOut(auth)}>
          Odjava
        </button>
      </div>
    </main>
  );
}
