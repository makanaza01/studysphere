import React, { useState } from 'react';
import Modal from './Modal';
import { useAppContext } from '../../context/AppContext';
import { GroupType, Group, GroupMemberRole } from '../../types';
import { GROUP_TYPES } from '../../constants';

interface CreateGroupModalProps {
  onClose: () => void;
}

const CreateGroupModal: React.FC<CreateGroupModalProps> = ({ onClose }) => {
  const { state, dispatch } = useAppContext();
  const [groupName, setGroupName] = useState('');
  const [groupType, setGroupType] = useState<GroupType>(GroupType.Assignments);

  const generateJoinCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || !state.currentUser) return;

    const newGroup: Group = {
      id: `group-${Date.now()}`,
      name: groupName.trim(),
      type: groupType,
      ownerId: state.currentUser.id,
      members: [{ userId: state.currentUser.id, role: GroupMemberRole.Owner }],
      bannedUserIds: [],
      messages: [],
      joinCode: generateJoinCode(),
      isPrivate: true,
    };

    dispatch({ type: 'CREATE_GROUP', payload: newGroup });
    onClose();
  };

  return (
    <Modal title="Create a New Group" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="groupName" className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1">Group Name</label>
          <input
            type="text"
            id="groupName"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="w-full bg-zinc-100 dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
            placeholder="e.g., Physics Midterm Prep"
            required
          />
        </div>
        <div>
          <label htmlFor="groupType" className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1">Group Type</label>
          <select
            id="groupType"
            value={groupType}
            onChange={(e) => setGroupType(e.target.value as GroupType)}
            className="w-full bg-zinc-100 dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
          >
            {GROUP_TYPES.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-colors">
            Create
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateGroupModal;