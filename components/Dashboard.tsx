import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import Sidebar from './Sidebar';
import GroupChat from './GroupChat';

const Dashboard: React.FC = () => {
    const { state } = useAppContext();
    const activeGroup = state.groups.find(g => g.id === state.activeGroupId);
    const [isSidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="flex h-screen w-screen bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 relative">
            <Sidebar isOpen={isSidebarOpen} onClose={() => setSidebarOpen(false)} />
            <main className="flex-1 flex flex-col w-full overflow-hidden">
                {/* Mobile Header */}
                <header className="md:hidden flex items-center justify-between p-3 bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-700/50 flex-shrink-0">
                    <button onClick={() => setSidebarOpen(true)} className="p-2 text-zinc-600 dark:text-zinc-300">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
                    </button>
                    <div className="text-lg font-semibold truncate">
                        {activeGroup ? `${activeGroup.name}` : 'StudySphere'}
                    </div>
                    <div className="w-10"></div> {/* Placeholder to balance the header */}
                </header>

                {activeGroup ? (
                    <GroupChat group={activeGroup} />
                ) : (
                    <div className="flex-1 flex items-center justify-center bg-zinc-50 dark:bg-zinc-900">
                        <div className="text-center p-4">
                            <h2 className="text-2xl font-semibold text-zinc-800 dark:text-zinc-300">Welcome, {state.currentUser?.displayName}!</h2>
                            <p className="text-zinc-500 dark:text-zinc-500 mt-2">Select a group or user to start chatting.</p>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Dashboard;