import { useState, type FormEvent } from 'react';
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { authErrorCode, authErrorMessage } from '../../authErrors';
import { auth } from '../../firebase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function run(action: () => Promise<void>): Promise<void> {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await action();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent): void {
    event.preventDefault();
    void run(async () => {
      await signInWithEmailAndPassword(auth, email.trim(), password); // dalje vodi onAuthStateChanged u App
    });
  }

  function handleReset(): void {
    if (!email.trim()) {
      setInfo(null);
      setError('Prvo upišite svoj email.');
      return;
    }
    void run(async () => {
      try {
        await sendPasswordResetEmail(auth, email.trim());
      } catch (err) {
        // Ista poruka i kad račun ne postoji, da se ne može provjeravati tko ga ima
        if (authErrorCode(err) !== 'auth/user-not-found') throw err;
      }
      setInfo('Ako račun postoji, poslali smo email s linkom za postavljanje lozinke.');
    });
  }

  return (
    <main className="screen">
      <form className="panel" onSubmit={handleSubmit}>
        <h1>AAC ploča</h1>
        <label>
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
        </label>
        <label>
          Lozinka
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="message error" role="alert">{error}</p>}
        {info && <p className="message" role="status">{info}</p>}
        <button type="submit" className="button primary" disabled={busy}>
          Prijava
        </button>
        <button type="button" className="button link" disabled={busy} onClick={handleReset}>
          Zaboravljena lozinka
        </button>
      </form>
    </main>
  );
}
