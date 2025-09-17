import React, { useMemo } from 'react';
import { COMMANDS } from '../constants';
import { User, GroupMemberRole } from '../types';

interface SlashCommandPopoverProps {
    input: string;
    onSelect: (command: string) => void;
    members: User[];
    currentUserRole?: GroupMemberRole;
}

const SlashCommandPopover: React.FC<SlashCommandPopoverProps> = ({ input, onSelect, members, currentUserRole }) => {
    const [command, ...args] = input.split(' ');
    const arg = args.join(' ').toLowerCase();

    const availableCommands = useMemo(() => {
        if (!currentUserRole) return [];
        const isAdmin = currentUserRole === GroupMemberRole.Admin || currentUserRole === GroupMemberRole.Owner;
        const isOwner = currentUserRole === GroupMemberRole.Owner;
        return COMMANDS.filter(c => {
            if (c.permission === 'Owner' && isOwner) return true;
            if (c.permission === 'Admin' && isAdmin) return true;
            if (c.permission === 'Moderator' && (isAdmin || currentUserRole === GroupMemberRole.Moderator)) return true;
            return false;
        });
    }, [currentUserRole]);

    const filteredCommands = useMemo(() => {
        if (command === '/') return availableCommands;
        return availableCommands.filter(c => c.cmd.startsWith(command));
    }, [command, availableCommands]);

    const filteredMembers = useMemo(() => {
        if (!arg) return members;
        return members.filter(m => m.displayName.toLowerCase().includes(arg) || m.name.toLowerCase().includes(arg));
    }, [arg, members]);

    const showUsers = filteredCommands.length === 1 && command !== input && command !== '/clear';

    return (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto">
            {!showUsers && filteredCommands.map(c => (
                <div
                    key={c.cmd}
                    onClick={() => onSelect(`${c.cmd} `)}
                    className="p-3 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer flex justify-between items-center"
                >
                    <div>
                        <p className="font-semibold text-zinc-900 dark:text-white">{c.cmd}</p>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">{c.desc}</p>
                    </div>
                </div>
            ))}
            {showUsers && filteredMembers.map(member => (
                 <div
                    key={member.id}
                    onClick={() => onSelect(`${command} ${member.name}`)}
                    className="p-3 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer flex justify-between items-center"
                >
                    <p className="font-semibold text-zinc-900 dark:text-white">{member.displayName} <span className="text-zinc-500 dark:text-zinc-400">({member.name})</span></p>
                </div>
            ))}
             {showUsers && filteredMembers.length === 0 && <div className="p-3 text-center text-zinc-500">No users found</div>}
        </div>
    );
};

export default SlashCommandPopover;