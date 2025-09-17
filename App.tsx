import React from 'react';
import { useAppContext } from './context/AppContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  const { state } = useAppContext();

  return (
    <div className="h-screen w-screen font-sans bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">
      {state.currentUser ? <Dashboard /> : <Login />}
    </div>
  );
};

export default App;