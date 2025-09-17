import React, { useMemo, useEffect, useState } from 'react';
import { User } from '../types';

interface MentionPopoverProps {
    input: string;
    onSelect: (value: string) => void;
    members: User[];
}

const MentionPopover: React.FC<MentionPopoverProps> = ({ input, onSelect, members }) => {
    const [active, setActive] = useState(false);
    const [query, setQuery] = useState('');
    
    useEffect(() => {
        const mentionMatch = input.match(/@(\w*)$/);
        if (mentionMatch) {
            setActive(true);
            setQuery(mentionMatch[1].toLowerCase());
        } else {
            setActive(false);
            setQuery('');
        }
    }, [input]);

    const filteredMembers = useMemo(() => {
        if (!query) return members.slice(0, 10); // Show some members by default
        return members.filter(m => 
            m.displayName.toLowerCase().includes(query) || 
            m.name.toLowerCase().includes(query)
        ).slice(0, 10);
    }, [query, members]);

    const handleSelect = (user: User) => {
        const newText = input.replace(/@\w*$/, `@${user.name} `);
        onSelect(newText);
        setActive(false);
    };

    if (!active || filteredMembers.length === 0) {
        return null;
    }

    return (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto z-20">
            <div className="p-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 border-b dark:border-zinc-700">Mention a user</div>
            {filteredMembers.map(member => (
                 <div
                    key={member.id}
                    onClick={() => handleSelect(member)}
                    className="p-3 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer flex justify-between items-center"
                >
                    <p className="font-semibold text-zinc-900 dark:text-white">{member.displayName} <span className="text-zinc-500 dark:text-zinc-400">({member.name})</span></p>
                </div>
            ))}
        </div>
    );
};

export default MentionPopover;