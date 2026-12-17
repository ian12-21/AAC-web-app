import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { api } from './api';
import Login from './components/auth/Login';
import BoardScreen from './components/board/BoardScreen';
import Dashboard from './components/dashboard/Dashboard';
import { auth } from './firebase';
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
  const [mode, setMode] = useState<'dashboard' | 'board'>('dashboard');
  const board = useApi(api.getBoard); // ApiState<Board>
  const me = useApi(api.getMe);       // ApiState<Me>

  if (mode === 'board') {
    return <BoardScreen board={board} onExit={() => setMode('dashboard')} />;
  }
  return <Dashboard me={me} onStartBoard={() => setMode('board')} />;
}
