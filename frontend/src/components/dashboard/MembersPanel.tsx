import { useState, type FormEvent } from 'react';
import type { Me, Role } from '@shared/api';
import { sendPasswordResetEmail } from 'firebase/auth';
import { api } from '../../api';
import { auth } from '../../firebase';
import { useApi } from '../../useApi';

const ROLE_LABELS: Record<Role, string> = { admin: 'Administrator', member: 'Član' };

// Samo za admina: tko se smije prijaviti u ovu ustanovu
export default function MembersPanel({ me }: { me: Me }) {
  const members = useApi(api.getMembers);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('member');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function add(event: FormEvent): Promise<void> {
    event.preventDefault();
    const address = email.trim();
    if (!address) return;
    setBusy(true);
    setMessage(null);
    try {
      const member = await api.addMember({ email: address, role });
      setEmail('');
      try {
        await sendPasswordResetEmail(auth, member.email); // Firebase pošalje link za postavljanje lozinke
        setMessage({ text: `Poslali smo email za postavljanje lozinke na ${member.email}.`, error: false });
      } catch {
        setMessage({
          text: `${member.email} je dodan, ali email nije poslan. Neka na prijavi klikne "Zaboravljena lozinka".`,
          error: true,
        });
      }
      await members.reload();
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'Dodavanje nije uspjelo.', error: true });
    } finally {
      setBusy(false);
    }
  }

  async function remove(uid: string, address: string): Promise<void> {
    if (!window.confirm(`Ukloniti ${address}? Više se neće moći prijaviti.`)) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.removeMember(uid);
      setMessage({ text: `${address} je uklonjen.`, error: false });
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'Uklanjanje nije uspjelo.', error: true });
    } finally {
      await members.reload();
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <h2>Članovi</h2>
      <p className="hint">Članovi uređuju ploču. Administrator može i dodavati i uklanjati članove.</p>

      {members.error && <p className="message error" role="alert">{members.error}</p>}
      {members.data ? (
        <ul className="item-list">
          {members.data.map(member => (
            <li key={member.uid} className="item-row">
              <span className="item-text">
                <strong>
                  {member.email}
                  {member.email === me.email && ' (vi)'}
                </strong>
                <span className="hint">{ROLE_LABELS[member.role]}</span>
              </span>
              {member.email !== me.email && (
                <button
                  type="button"
                  className="button small danger"
                  disabled={busy}
                  onClick={() => void remove(member.uid, member.email)}
                >
                  Ukloni
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        members.loading && <p role="status">Učitavam članove...</p>
      )}

      <form className="section" onSubmit={e => void add(e)}>
        <h3>Dodaj člana</h3>
        <label className="field">
          Email
          <input type="email" value={email} required maxLength={254} onChange={e => setEmail(e.target.value)} />
        </label>
        <label className="field">
          Uloga
          <select value={role} onChange={e => setRole(e.target.value as Role)}>
            <option value="member">{ROLE_LABELS.member}</option>
            <option value="admin">{ROLE_LABELS.admin}</option>
          </select>
        </label>
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? 'Spremam...' : 'Dodaj'}
        </button>
      </form>
      {message && (
        <p className={message.error ? 'message error' : 'message'} role={message.error ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}
    </section>
  );
}
