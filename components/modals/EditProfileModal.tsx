import React, { useState } from 'react';
import Modal from './Modal';
import { useAppContext } from '../../context/AppContext';

interface EditProfileModalProps {
  onClose: () => void;
}

const EditProfileModal: React.FC<EditProfileModalProps> = ({ onClose }) => {
  const { state, dispatch } = useAppContext();
  const { currentUser, users } = state;
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    dispatch({ 
        type: 'UPDATE_USER_PROFILE', 
        payload: {
            userId: currentUser.id,
            displayName: displayName.trim(),
            avatarUrl: avatarUrl.trim()
        }
    });
    onClose();
  };
  
  const handleUnblock = (targetUserId: string) => {
      dispatch({ type: 'UNBLOCK_USER', payload: { targetUserId } });
  }

  const blockedUsers = currentUser ? users.filter(u => currentUser.blockedUserIds.includes(u.id)) : [];

  return (
    <Modal title="Edit Your Profile" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="displayName" className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1">Display Name</label>
          <input
            type="text"
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full bg-zinc-100 dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
            placeholder="Enter your display name"
            required
          />
        </div>
        <div>
          <label htmlFor="avatarUrl" className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1">Avatar URL</label>
           <input
            type="text"
            id="avatarUrl"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            className="w-full bg-zinc-100 dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
            placeholder="https://example.com/image.png"
          />
          <p className="text-xs text-zinc-500 mt-1">Your permanent ID is <span className="font-semibold">{currentUser?.name}</span>.</p>
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-colors">
            Save Changes
          </button>
        </div>
      </form>
      
       <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-700">
          <h3 className="text-lg font-semibold text-zinc-800 dark:text-zinc-200 mb-2">Blocked Users</h3>
          {blockedUsers.length > 0 ? (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {blockedUsers.map(user => (
                <div key={user.id} className="flex items-center justify-between p-2 bg-zinc-100 dark:bg-zinc-700/50 rounded-md">
                  <span>{user.displayName} ({user.name})</span>
                  <button onClick={() => handleUnblock(user.id)} className="text-sm text-cyan-600 dark:text-cyan-400 hover:underline">
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">You haven't blocked any users.</p>
          )}
        </div>
    </Modal>
  );
};

export default EditProfileModal;