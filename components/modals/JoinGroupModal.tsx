import React, { useState } from 'react';
import Modal from './Modal';
import { useAppContext } from '../../context/AppContext';

interface JoinGroupModalProps {
  onClose: () => void;
}

const JoinGroupModal: React.FC<JoinGroupModalProps> = ({ onClose }) => {
  const { state, dispatch } = useAppContext();
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!joinCode.trim() || !state.currentUser) return;

    const groupToJoin = state.groups.find(g => g.joinCode === joinCode.trim().toUpperCase());
    
    if (groupToJoin) {
        if (groupToJoin.bannedUserIds.includes(state.currentUser.id)) {
            setError("You are banned from this group.");
            return;
        }
        if (groupToJoin.members.some(m => m.userId === state.currentUser.id)) {
            setError("You are already a member of this group.");
        } else {
            dispatch({ type: 'JOIN_GROUP', payload: { userId: state.currentUser.id, groupId: groupToJoin.id } });
            onClose();
        }
    } else {
        setError('Invalid join code. Please try again.');
    }
  };

  return (
    <Modal title="Join Group with Code" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="joinCode" className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1">Enter Join Code</label>
          <input
            type="text"
            id="joinCode"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            className="w-full bg-zinc-100 dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
            placeholder="e.g., AB12CD"
            required
          />
        </div>
        {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}
        <div className="flex justify-end pt-2">
          <button type="submit" className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-colors">
            Join
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default JoinGroupModal;