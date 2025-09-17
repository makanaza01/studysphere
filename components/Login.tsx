import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Role, User } from '../types';

const Login: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string>('');

  const handleStudentLogin = () => {
    const newStudentId = state.userCounters.student + 1;
    const name = `Student #${newStudentId}`;
    const newUser: User = {
      id: `student-${newStudentId}`,
      name: name,
      displayName: name,
      avatarUrl: '',
      role: Role.Student,
      groupIds: [],
      blockedUserIds: [],
      unreadMentions: {},
    };
    dispatch({ type: 'ADD_USER', payload: newUser });
    dispatch({ type: 'LOGIN', payload: newUser });
  };
  
  const handleAdultLogin = () => {
      if (selectedUserId) {
          const userToLogin = state.users.find(u => u.id === selectedUserId);
          if (userToLogin) {
              dispatch({ type: 'LOGIN', payload: userToLogin });
          }
      }
  };

  const AdultLoginSelector = ({ role }: { role: Role }) => {
    const adults = state.users.filter(u => u.role === role);
    if (adults.length === 0) {
        return <p className="text-zinc-500 dark:text-zinc-400 mt-4 text-center">No {role.toLowerCase()} accounts exist. A student must invite you first.</p>;
    }
    return (
        <div className="mt-4 flex flex-col items-center gap-4">
            <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="bg-zinc-100 dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-md px-3 py-2 w-full max-w-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
            >
                <option value="">Select your profile</option>
                {adults.map(adult => (
                    <option key={adult.id} value={adult.id}>{adult.displayName}</option>
                ))}
            </select>
            <button
                onClick={handleAdultLogin}
                disabled={!selectedUserId}
                className="bg-cyan-600 hover:bg-cyan-700 disabled:bg-zinc-400 dark:disabled:bg-zinc-500 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-lg transition-colors"
            >
                Login as {role}
            </button>
        </div>
    )
  };

  return (
    <div className="flex items-center justify-center h-full bg-zinc-50 dark:bg-zinc-900">
      <div className="w-full max-w-md p-8 bg-white dark:bg-zinc-800 rounded-2xl shadow-lg border border-zinc-200 dark:border-zinc-700">
        <h1 className="text-4xl font-bold text-center text-zinc-900 dark:text-white mb-2">Welcome to StudySphere</h1>
        <p className="text-center text-zinc-500 dark:text-zinc-400 mb-8">Connect and study together.</p>
        
        <div className="space-y-4">
            <button
              onClick={() => {setSelectedRole(Role.Student); handleStudentLogin();}}
              className="w-full text-left p-4 bg-zinc-100 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-600 rounded-lg transition-all duration-200 flex items-center gap-4"
            >
                <div className="p-2 bg-blue-500/20 rounded-md"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-500 dark:text-blue-400"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg></div>
                <div>
                    <h2 className="font-semibold text-lg text-zinc-900 dark:text-zinc-100">I'm a Student</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Join groups, chat, and create new study sessions.</p>
                </div>
            </button>
             <button
              onClick={() => setSelectedRole(Role.Teacher)}
              className="w-full text-left p-4 bg-zinc-100 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-600 rounded-lg transition-all duration-200 flex items-center gap-4"
            >
                <div className="p-2 bg-green-500/20 rounded-md"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500 dark:text-green-400"><path d="M14 22v-4a2 2 0 1 0-4 0v4"/><path d="m18 18 4-4"/><path d="m6 18-4-4"/><path d="M12 2a5 5 0 0 0-5 5v5a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5Z"/></svg></div>
                <div>
                    <h2 className="font-semibold text-lg text-zinc-900 dark:text-zinc-100">I'm a Teacher</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Join by student invitation to guide and assist.</p>
                </div>
            </button>
            <button
              onClick={() => setSelectedRole(Role.Parent)}
              className="w-full text-left p-4 bg-zinc-100 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-600 rounded-lg transition-all duration-200 flex items-center gap-4"
            >
                <div className="p-2 bg-purple-500/20 rounded-md"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-500 dark:text-purple-400"><path d="M17 20a2 2 0 1 0 4 0"/><path d="M3 20a2 2 0 1 0 4 0"/><path d="M9.5 13.5c.6-.6.6-1.5 0-2.1l-3-3c-.6-.6-1.5-.6-2.1 0l-1 1c-.6.6-.6 1.5 0 2.1l3 3c.6.6 1.5.6 2.1 0Z"/><path d="M14.5 13.5c-.6-.6-.6-1.5 0-2.1l3-3c.6-.6 1.5-.6 2.1 0l1 1c.6.6.6 1.5 0 2.1l-3 3c-.6.6-1.5.6-2.1 0Z"/><path d="M16 20h-2a2 2 0 0 0-2 2v0a2 2 0 0 0 2 2h2"/><path d="M8 20h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2H8"/><path d="M12 15a6 6 0 0 0-6 6h12a6 6 0 0 0-6-6Z"/></svg></div>
                <div>
                    <h2 className="font-semibold text-lg text-zinc-900 dark:text-zinc-100">I'm a Parent</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Join by invitation to connect with teachers.</p>
                </div>
            </button>
        </div>

        {selectedRole === Role.Teacher && <AdultLoginSelector role={Role.Teacher} />}
        {selectedRole === Role.Parent && <AdultLoginSelector role={Role.Parent} />}

      </div>
    </div>
  );
};

export default Login;