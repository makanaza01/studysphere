import React, { useState } from 'react';
import Modal from './Modal';
import { useAppContext } from '../../context/AppContext';
import { Role, User } from '../../types';

interface InviteUserModalProps {
  onClose: () => void;
}

const InviteUserModal: React.FC<InviteUserModalProps> = ({ onClose }) => {
  const { state, dispatch } = useAppContext();
  const [roleToInvite, setRoleToInvite] = useState<Role>(Role.Teacher);
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let newUser: User;
    let name: string;

    if (roleToInvite === Role.Teacher) {
      const newTeacherId = state.userCounters.teacher + 1;
      name = `Teacher #${newTeacherId}`;
      newUser = {
        id: `teacher-${newTeacherId}`,
        name: name,
        displayName: name,
        avatarUrl: '',
        role: Role.Teacher,
        groupIds: [],
        blockedUserIds: [],
        unreadMentions: {},
      };
      dispatch({ type: 'ADD_USER', payload: newUser });
      dispatch({ type: 'ADD_TEACHER_TO_SYSTEM_GROUP', payload: { teacherId: newUser.id }});
    } else { // Parent
      const newParentId = state.userCounters.parent + 1;
      name = `Parent #${newParentId}`;
      newUser = {
        id: `parent-${newParentId}`,
        name: name,
        displayName: name,
        avatarUrl: '',
        role: Role.Parent,
        groupIds: [],
        blockedUserIds: [],
        unreadMentions: {},
      };
      dispatch({ type: 'ADD_USER', payload: newUser });
      dispatch({ type: 'ADD_PARENT_TO_SYSTEM_GROUP', payload: { parentId: newUser.id }});
    }

    setMessage(`${newUser.name} has been created. They can now log in.`);
    setTimeout(() => {
        onClose();
    }, 2000);
  };

  return (
    <Modal title="Invite a User" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-zinc-500 dark:text-zinc-400 text-sm">This will create a new profile for a Teacher or Parent, allowing them to log in.</p>
        <div>
          <label htmlFor="roleType" className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1">Role to Invite</label>
          <select
            id="roleType"
            value={roleToInvite}
            onChange={(e) => setRoleToInvite(e.target.value as Role)}
            className="w-full bg-zinc-100 dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
          >
            <option value={Role.Teacher}>Teacher</option>
            {state.currentUser?.role !== Role.Teacher && <option value={Role.Parent}>Parent</option>}
          </select>
        </div>
        {message && <p className="text-green-500 dark:text-green-400 text-sm">{message}</p>}
        <div className="flex justify-end pt-2">
          <button type="submit" disabled={!!message} className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-colors disabled:bg-zinc-400 dark:disabled:bg-zinc-500">
            Create Profile
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default InviteUserModal;