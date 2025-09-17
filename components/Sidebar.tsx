import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import CreateGroupModal from './modals/CreateGroupModal';
import JoinGroupModal from './modals/JoinGroupModal';
import InviteUserModal from './modals/InviteUserModal';
import EditProfileModal from './modals/EditProfileModal';
import { Role, GroupType, User, Group } from '../types';

const UserAvatar: React.FC<{ user: User }> = ({ user }) => {
    if (user.avatarUrl) {
        return <img src={user.avatarUrl} alt={user.displayName} className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-700 object-cover" />;
    }
    return (
        <div className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center font-bold text-cyan-600 dark:text-cyan-400">
           {user.displayName.charAt(0)}{user.name.split('#')[1] || ''}
        </div>
    );
}

const NotificationBadge: React.FC<{group: Group; currentUser: User}> = ({ group, currentUser }) => {
    const mentionCount = currentUser.unreadMentions?.[group.id] || 0;

    if (mentionCount > 0) {
        return (
            <div className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                {mentionCount > 9 ? '9+' : mentionCount}
            </div>
        )
    }

    const lastMessage = group.messages.length > 0 ? group.messages[group.messages.length - 1] : null;
    const isUnread = lastMessage && lastMessage.authorId !== currentUser.id && !lastMessage.readBy.includes(currentUser.id);

    if (isUnread) {
        return (
            <div className="ml-auto bg-white dark:bg-zinc-300 h-2 w-2 rounded-full"></div>
        );
    }
    
    return null;
}

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
    const { state, dispatch } = useAppContext();
    const { currentUser, users, groups, activeGroupId, theme } = state;

    const [isCreateGroupModalOpen, setCreateGroupModalOpen] = useState(false);
    const [isJoinGroupModalOpen, setJoinGroupModalOpen] = useState(false);
    const [isInviteUserModalOpen, setInviteUserModalOpen] = useState(false);
    const [isEditProfileModalOpen, setEditProfileModalOpen] = useState(false);
    const [dmSearch, setDmSearch] = useState('');

    if (!currentUser) return null;

    const userGroups = groups.filter(g => g.type !== GroupType.DirectMessage && g.members.some(m => m.userId === currentUser.id));
    const directMessages = groups.filter(g => g.type === GroupType.DirectMessage && g.members.some(m => m.userId === currentUser.id));
    const otherUsers = users.filter(u => u.id !== currentUser.id && !currentUser.blockedUserIds.includes(u.id));

    const filteredOtherUsers = otherUsers.filter(user => 
        !dmSearch ||
        user.displayName.toLowerCase().includes(dmSearch.toLowerCase()) ||
        user.name.toLowerCase().includes(dmSearch.toLowerCase())
    );

    const handleLogout = () => {
        dispatch({ type: 'LOGOUT' });
    };
    
    const handleThemeToggle = () => {
        dispatch({ type: 'TOGGLE_THEME' });
    };

    const handleStartDM = (userId: string) => {
        dispatch({ type: 'START_DM', payload: { user1Id: currentUser.id, user2Id: userId } });
        setDmSearch('');
        onClose();
    };
    
    const handleGroupSelect = (groupId: string) => {
        dispatch({ type: 'SET_ACTIVE_GROUP', payload: groupId });
        onClose();
    }

    const getRoleColor = (role: Role) => {
        switch (role) {
            case Role.Student: return 'text-blue-500 dark:text-blue-400 bg-blue-500/20';
            case Role.Teacher: return 'text-green-600 dark:text-green-400 bg-green-500/20';
            case Role.Parent: return 'text-purple-500 dark:text-purple-400 bg-purple-500/20';
            default: return 'text-zinc-500 dark:text-zinc-400 bg-zinc-500/20';
        }
    };
    
    return (
        <>
            <div 
                className={`fixed inset-0 bg-black bg-opacity-60 z-30 md:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
            ></div>
            <div className={`fixed inset-y-0 left-0 z-40 w-80 bg-zinc-100 dark:bg-zinc-900 flex flex-col p-3 border-r border-zinc-200 dark:border-zinc-700/50 transform transition-transform md:relative md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex items-center justify-between p-3 mb-4">
                    <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">StudySphere</h1>
                     <button onClick={onClose} className="md:hidden text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                    <div>
                        <h2 className="text-xs font-bold uppercase text-zinc-500 dark:text-zinc-500 px-3 mb-2">Groups</h2>
                        <nav className="flex flex-col gap-1">
                            {userGroups.map(group => (
                                <a key={group.id} href="#" onClick={(e) => { e.preventDefault(); handleGroupSelect(group.id); }}
                                    className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeGroupId === group.id ? 'bg-cyan-500/20 text-cyan-500 dark:text-cyan-300' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700/50 hover:text-zinc-800 dark:hover:text-zinc-200'}`}>
                                    <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500"></span>{group.name}
                                    <NotificationBadge group={group} currentUser={currentUser} />
                                </a>
                            ))}
                        </nav>
                    </div>
                    <div>
                        <h2 className="text-xs font-bold uppercase text-zinc-500 dark:text-zinc-500 px-3 mb-2">Direct Messages</h2>
                        <div className="relative px-2 mb-2">
                             <svg className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                            <input
                                type="text"
                                placeholder="Find a user"
                                value={dmSearch}
                                onChange={(e) => setDmSearch(e.target.value)}
                                className="w-full bg-zinc-200 dark:bg-zinc-700/50 border-none rounded-md pl-8 pr-3 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-cyan-500 focus:outline-none placeholder-zinc-500 dark:placeholder-zinc-400"
                            />
                        </div>
                        <nav className="flex flex-col gap-1">
                             {directMessages.map(dm => {
                                 const otherMemberId = dm.members.find(m => m.userId !== currentUser.id)?.userId;
                                 if (otherMemberId && currentUser.blockedUserIds.includes(otherMemberId)) return null; // Hide blocked user DMs
                                 const otherMember = users.find(u => u.id === otherMemberId);
                                 return (
                                    <a key={dm.id} href="#" onClick={(e) => { e.preventDefault(); handleGroupSelect(dm.id); }}
                                        className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeGroupId === dm.id ? 'bg-cyan-500/20 text-cyan-500 dark:text-cyan-300' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700/50 hover:text-zinc-800 dark:hover:text-zinc-200'}`}>
                                        <span className="w-2 h-2 rounded-full bg-green-500"></span>{otherMember?.displayName || 'User'}
                                         <NotificationBadge group={dm} currentUser={currentUser} />
                                    </a>
                                 );
                             })}
                             {filteredOtherUsers.map(user => {
                                 const hasDM = directMessages.some(dm => dm.members.some(m => m.userId === user.id));
                                 if (hasDM) return null;
                                 return (
                                    <a key={user.id} href="#" onClick={(e) => { e.preventDefault(); handleStartDM(user.id); }}
                                    className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-zinc-400 dark:text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700/50 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors">
                                    <span className="w-2 h-2 rounded-full bg-green-500"></span>{user.displayName}
                                </a>
                                 )
                             })}
                        </nav>
                    </div>
                </div>
                
                <div className="mt-auto space-y-2">
                     {currentUser.role === Role.Student &&
                        <button onClick={() => setCreateGroupModalOpen(true)} className="w-full text-sm flex items-center justify-center gap-2 py-2 px-4 bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 rounded-md transition-colors text-zinc-800 dark:text-zinc-200">
                           <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>Create Group
                        </button>
                    }
                    <button onClick={() => setJoinGroupModalOpen(true)} className="w-full text-sm flex items-center justify-center gap-2 py-2 px-4 bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 rounded-md transition-colors text-zinc-800 dark:text-zinc-200">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.72"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.72-1.72"></path></svg>Join with Code
                    </button>
                    {currentUser.role !== Role.Parent && 
                        <button onClick={() => setInviteUserModalOpen(true)} className="w-full text-sm flex items-center justify-center gap-2 py-2 px-4 bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 rounded-md transition-colors text-zinc-800 dark:text-zinc-200">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="17" y1="11" x2="23" y2="11"></line></svg>Invite User
                        </button>
                    }
                </div>

                <div className="border-t border-zinc-200 dark:border-zinc-700/50 mt-4 pt-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <UserAvatar user={currentUser} />
                        <div>
                            <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{currentUser.displayName}</p>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400">{currentUser.name}</span>
                            <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${getRoleColor(currentUser.role)}`}>{currentUser.role}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={handleThemeToggle} className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors" title="Toggle Theme">
                            {theme === 'dark' ? 
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg> :
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                             }
                        </button>
                        <button onClick={() => setEditProfileModalOpen(true)} className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors" title="Edit Profile">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                        </button>
                        <button onClick={handleLogout} className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors" title="Logout">
                             <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                        </button>
                    </div>
                </div>
            </div>
            {isCreateGroupModalOpen && <CreateGroupModal onClose={() => setCreateGroupModalOpen(false)} />}
            {isJoinGroupModalOpen && <JoinGroupModal onClose={() => setJoinGroupModalOpen(false)} />}
            {isInviteUserModalOpen && <InviteUserModal onClose={() => setInviteUserModalOpen(false)} />}
            {isEditProfileModalOpen && <EditProfileModal onClose={() => setEditProfileModalOpen(false)} />}
        </>
    );
};

export default Sidebar;