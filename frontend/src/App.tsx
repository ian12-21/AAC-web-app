import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { api } from './api';
import Login from './components/auth/Login';
import BoardScreen from './components/board/BoardScreen';
import Dashboard from './components/dashboard/Dashboard';
import { auth } from './firebase';
import { isBoardOpen, loadSettings, saveSettings, setBoardOpen, type Settings } from './settings';
import { useApi } from './useApi';

export default function App() {
  // undefined = još ne znamo, null = nije prijavljen
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (user === undefined) {
    return (
      <main className="screen">
        <p className="message" role="status">Učitavam...</p>
      </main>
    );
  }
  if (!user) return <Login />;
  return <MainApp key={user.uid} />; // key: drugi korisnik nikad ne naslijedi tuđe podatke
}

function MainApp() {
  // Ploča ostaje otvorena i nakon osvježavanja stranice, da se PIN ne može zaobići
  const [mode, setMode] = useState<'dashboard' | 'board'>(() => (isBoardOpen() ? 'board' : 'dashboard'));
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const board = useApi(api.getBoard); // ApiState<Board>
  const me = useApi(api.getMe);       // ApiState<Me>

  function changeMode(next: 'dashboard' | 'board'): void {
    setBoardOpen(next === 'board');
    setMode(next);
  }

  function changeSettings(next: Settings): void {
    saveSettings(next);
    setSettings(next);
  }

  // Zaboravljen PIN: odjava ga briše, a ponovna prijava traži lozinku zaposlenika
  function forgotPin(): void {
    changeSettings({ ...settings, pin: null });
    setBoardOpen(false);
    void signOut(auth);
  }

  if (mode === 'board') {
    return (
      <BoardScreen
        board={board}
        settings={settings}
        onExit={() => changeMode('dashboard')}
        onForgotPin={forgotPin}
      />
    );
  }
  return (
    <Dashboard
      me={me}
      board={board}
      settings={settings}
      onSettingsChange={changeSettings}
      onStartBoard={() => changeMode('board')}
    />
  );
}
