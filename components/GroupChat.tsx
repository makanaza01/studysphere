import React, { useState, useRef, useEffect, useMemo, useLayoutEffect } from 'react';
import { Group, Message, GroupMemberRole, User, GroupType, Role } from '../types';
import { useAppContext } from '../context/AppContext';
import SlashCommandPopover from './SlashCommandPopover';
import MentionPopover from './MentionPopover';

interface GroupChatProps {
    group: Group;
}

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const MESSAGES_PER_PAGE = 30;

const UserAvatar: React.FC<{ user?: User }> = ({ user }) => {
    if (user?.avatarUrl) {
        return <img src={user.avatarUrl} alt={user.displayName} className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-700 object-cover" />;
    }
    return (
        <div className={`w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-700 flex-shrink-0 flex items-center justify-center font-bold text-zinc-500 dark:text-zinc-300`}>
           {user ? `${user.displayName.charAt(0)}${user.name.split('#')[1] || ''}` : '?'}
        </div>
    );
}

const ReadReceipt: React.FC<{ message: Message; group: Group; currentUser: User }> = ({ message, group, currentUser }) => {
    const otherMembers = group.members.filter(m => m.userId !== currentUser.id);
    if (otherMembers.length === 0) return null; // No one else to read it

    let allRead = false;
    if (group.type === GroupType.DirectMessage) {
        const otherUser = otherMembers[0];
        allRead = otherUser ? message.readBy.includes(otherUser.userId) : false;
    } else {
        allRead = otherMembers.every(m => message.readBy.includes(m.userId));
    }
    
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={allRead ? 'text-cyan-400' : 'text-zinc-500'}>
            <path d="M7 13l3 3 7-7"/>
            <path d="M13 13l-3-3"/>
            <path d="M20 6l-3 3"/>
            <path d="M3 13l3 3 1-1"/>
        </svg>
    );
};


const GroupChat: React.FC<GroupChatProps> = ({ group }) => {
    const { state, dispatch } = useAppContext();
    const { currentUser, users } = state;

    const [newMessage, setNewMessage] = useState('');
    const [copied, setCopied] = useState(false);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [editingText, setEditingText] = useState('');
    const [pickerMessageId, setPickerMessageId] = useState<string | null>(null);
    const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
    const [isOptionsOpen, setOptionsOpen] = useState(false);
    const [visibleMessageCount, setVisibleMessageCount] = useState(MESSAGES_PER_PAGE);
    const [isRestoringScroll, setIsRestoringScroll] = useState(false);
    const [prevScrollHeight, setPrevScrollHeight] = useState<number | null>(null);
    const [imageToSend, setImageToSend] = useState<string | null>(null);
    const [imageName, setImageName] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const canUpload = currentUser?.role === Role.Student || currentUser?.role === Role.Teacher;
    
    useEffect(() => {
        // Clean up any existing blob URL when the group changes to prevent memory leaks
        if (imageToSend && imageToSend.startsWith('blob:')) {
            URL.revokeObjectURL(imageToSend);
        }
        setVisibleMessageCount(MESSAGES_PER_PAGE);
        setImageToSend(null);
        setImageName(null);
        setActiveMessageId(null);
        setPickerMessageId(null);
    }, [group.id]);

    // Cleanup effect for blob URLs when component unmounts or imageToSend changes
    useEffect(() => {
        return () => {
            if (imageToSend && imageToSend.startsWith('blob:')) {
                URL.revokeObjectURL(imageToSend);
            }
        };
    }, [imageToSend]);

    const displayedMessages = useMemo(() => {
        const messages = group.messages.filter(msg => {
            if (currentUser?.blockedUserIds.includes(msg.authorId)) return false;
            // Filter out messages that had blob images from a previous session
            if (msg.imageUrl && !msg.imageUrl.startsWith('blob:')) return false; 
            return true;
        });
        return messages.slice(Math.max(messages.length - visibleMessageCount, 0));
    }, [group.messages, visibleMessageCount, currentUser?.blockedUserIds]);
    
    const originalMessageCount = group.messages.length;
    const hasMoreMessages = visibleMessageCount < originalMessageCount;

    const handleLoadMore = () => {
        if (chatContainerRef.current) {
            setPrevScrollHeight(chatContainerRef.current.scrollHeight);
            setIsRestoringScroll(true);
            setVisibleMessageCount(prev => Math.min(prev + MESSAGES_PER_PAGE, originalMessageCount));
        }
    };

    useLayoutEffect(() => {
        if (isRestoringScroll && prevScrollHeight !== null && chatContainerRef.current) {
            const newScrollHeight = chatContainerRef.current.scrollHeight;
            chatContainerRef.current.scrollTop += (newScrollHeight - prevScrollHeight);
            setIsRestoringScroll(false);
            setPrevScrollHeight(null);
        }
    }, [displayedMessages, isRestoringScroll, prevScrollHeight]);


    const currentUserMemberInfo = useMemo(() => group.members.find(m => m.userId === currentUser?.id), [group.members, currentUser]);
    const isMuted = currentUserMemberInfo?.mutedUntil && currentUserMemberInfo.mutedUntil > Date.now();
    const muteTimeLeft = isMuted ? Math.ceil((currentUserMemberInfo.mutedUntil! - Date.now()) / 1000) : 0;

    const otherMember = useMemo(() => {
        if (group.type !== GroupType.DirectMessage || !currentUser) return null;
        const otherMemberId = group.members.find(m => m.userId !== currentUser.id)?.userId;
        return state.users.find(u => u.id === otherMemberId);
    }, [group, currentUser, state.users]);

    const isUserBlocked = currentUser && otherMember && currentUser.blockedUserIds.includes(otherMember.id);
    const amIBlocked = currentUser && otherMember && otherMember.blockedUserIds.includes(currentUser.id);


    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const lastMessage = group.messages.length > 0 ? group.messages[group.messages.length - 1] : null;
    useEffect(() => {
        if (!isRestoringScroll) {
            scrollToBottom();
        }
    }, [lastMessage?.id]); // Only runs when a new message is added

    useEffect(() => {
        scrollToBottom();
    }, [group.id]); // Runs when switching groups
    
    useEffect(() => {
        if (!editingMessageId) {
            const input = document.getElementById('message-input');
            input?.focus();
        }
    }, [editingMessageId]);

    useEffect(() => {
        if (!currentUser) return;
        const unreadMessagesExist = group.messages.some(m => m.authorId !== currentUser.id && !m.readBy.includes(currentUser.id));
        if (unreadMessagesExist) {
            dispatch({ type: 'MARK_MESSAGES_AS_READ', payload: { groupId: group.id, userId: currentUser.id } });
        }
    }, [group.id, group.messages, currentUser, dispatch]);

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && file.type.startsWith('image/') && file.size < 5 * 1024 * 1024) { // 5MB limit
            // Revoke the old URL if it exists to prevent memory leaks
            if (imageToSend && imageToSend.startsWith('blob:')) {
                URL.revokeObjectURL(imageToSend);
            }
            const blobUrl = URL.createObjectURL(file);
            setImageToSend(blobUrl);
            setImageName(file.name);
        } else if (file) {
            const message: Message = { id: `sys-${Date.now()}`, authorId: 'system', authorName: 'System', text: `Error: Image file size must be less than 5MB.`, timestamp: Date.now(), isSystemMessage: true, readBy: [] };
            dispatch({ type: 'SEND_MESSAGE', payload: { groupId: group.id, message } });
        }
        if (e.target) e.target.value = ''; // Allow re-selecting the same file
    };

    const members = useMemo(() => state.users.filter(u => group.members.some(m => m.userId === u.id)), [state.users, group.members]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if ((newMessage.trim() === '' && !imageToSend) || !currentUser || isMuted || isUserBlocked || amIBlocked) return;

        if (newMessage.startsWith('/')) {
            handleCommand(newMessage);
        } else {
            // Mention parsing
            const mentionRegex = /@([\w\s#]+)/g;
            const mentionedUserIds: string[] = [];
            let match;
            while((match = mentionRegex.exec(newMessage)) !== null) {
                const mentionText = match[1];
                const foundUser = members.find(m => m.name === mentionText || m.displayName === mentionText);
                if (foundUser && !mentionedUserIds.includes(foundUser.id)) {
                    mentionedUserIds.push(foundUser.id);
                }
            }

            const message: Message = {
                id: `msg-${Date.now()}`,
                authorId: currentUser.id,
                authorName: currentUser.displayName,
                text: newMessage.trim(),
                imageUrl: imageToSend || undefined,
                timestamp: Date.now(),
                readBy: [currentUser.id],
                mentionedUserIds,
            };
            dispatch({ type: 'SEND_MESSAGE', payload: { groupId: group.id, message } });
        }
        setNewMessage('');
        setImageToSend(null);
        setImageName(null);
    };

    const handleStartEdit = (message: Message) => {
        if (message.imageUrl) return; // Disallow editing messages with images for simplicity
        setEditingMessageId(message.id);
        setEditingText(message.text);
        setActiveMessageId(null);
    };

    const handleCancelEdit = () => {
        setEditingMessageId(null);
        setEditingText('');
    };

    const handleSaveEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingMessageId && editingText.trim()) {
            dispatch({ type: 'EDIT_MESSAGE', payload: { groupId: group.id, messageId: editingMessageId, newText: editingText.trim() }});
        }
        handleCancelEdit();
    };

    const handleCommand = (command: string) => {
        const [cmd, ...args] = command.trim().split(' ');
        const targetUserName = args.join(' ');
        const targetUser = state.users.find(u => u.name === targetUserName || u.displayName === targetUserName);
        
        const addSystemMessage = (text: string) => {
             const message: Message = { id: `sys-${Date.now()}`, authorId: 'system', authorName: 'System', text, timestamp: Date.now(), isSystemMessage: true, readBy: [] };
             dispatch({ type: 'SEND_MESSAGE', payload: { groupId: group.id, message } });
        }
        
        const addErrorMessage = (text: string) => addSystemMessage(`Error: ${text}`);

        const currentUserRole = currentUserMemberInfo?.role;
        if (!currentUserRole) return;
        const isOwner = currentUserRole === GroupMemberRole.Owner;
        const isAdmin = isOwner || currentUserRole === GroupMemberRole.Admin;
        const isMod = isAdmin || currentUserRole === GroupMemberRole.Moderator;

        switch (cmd) {
            case '/kick':
                if (!isAdmin) { addErrorMessage("You don't have permission to kick users."); return; }
                if (!targetUser) { addErrorMessage("User not found."); return; }
                dispatch({ type: 'KICK_USER', payload: { groupId: group.id, userId: targetUser.id }});
                addSystemMessage(`${targetUser.displayName} was kicked by ${currentUser?.displayName}.`);
                break;
            case '/ban':
                if (!isAdmin) { addErrorMessage("You don't have permission to ban users."); return; }
                if (!targetUser) { addErrorMessage("User not found."); return; }
                dispatch({ type: 'BAN_USER', payload: { groupId: group.id, userId: targetUser.id }});
                addSystemMessage(`${targetUser.displayName} was banned by ${currentUser?.displayName}.`);
                break;
            case '/timeout':
                if (!isMod) { addErrorMessage("You don't have permission to time out users."); return; }
                if (!targetUser) { addErrorMessage("User not found."); return; }
                dispatch({ type: 'TIMEOUT_USER', payload: { groupId: group.id, userId: targetUser.id, duration: 60000 }}); // 60 seconds
                addSystemMessage(`${targetUser.displayName} was timed out for 60 seconds by ${currentUser?.displayName}.`);
                break;
            case '/op':
                if (!isOwner) { addErrorMessage("Only the group owner can promote users."); return; }
                if (!targetUser) { addErrorMessage("User not found."); return; }
                dispatch({ type: 'SET_USER_ROLE', payload: { groupId: group.id, userId: targetUser.id, role: GroupMemberRole.Admin }});
                addSystemMessage(`${targetUser.displayName} was promoted to Admin by ${currentUser?.displayName}.`);
                break;
            case '/deop':
                if (!isOwner) { addErrorMessage("Only the group owner can demote users."); return; }
                if (!targetUser) { addErrorMessage("User not found."); return; }
                dispatch({ type: 'SET_USER_ROLE', payload: { groupId: group.id, userId: targetUser.id, role: GroupMemberRole.Member }});
                addSystemMessage(`${targetUser.displayName} was demoted to Member by ${currentUser?.displayName}.`);
                break;
            case '/clear':
                if (!isMod) { addErrorMessage("You don't have permission to clear messages."); return; }
                const count = parseInt(args[0], 10);
                if (isNaN(count) || count <= 0) {
                     addErrorMessage(`Invalid usage. Use /clear <number>`);
                     return;
                }
                dispatch({ type: 'CLEAR_MESSAGES', payload: { groupId: group.id, count }});
                addSystemMessage(`${count} messages were cleared by ${currentUser?.displayName}.`);
                break;
            default:
                addErrorMessage(`Unknown command: ${cmd}`);
                break;
        }
    }

    const handleCopyCode = () => {
        if (!group.joinCode) return;
        navigator.clipboard.writeText(group.joinCode).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };
    
    const handleReaction = (messageId: string, emoji: string) => {
        if (!currentUser) return;
        dispatch({
            type: 'TOGGLE_REACTION',
            payload: {
                groupId: group.id,
                messageId,
                emoji,
                userId: currentUser.id,
            },
        });
        setPickerMessageId(null);
    };

    const handleBlockUser = () => {
        if (!otherMember) return;
        dispatch({ type: 'BLOCK_USER', payload: { targetUserId: otherMember.id } });
        setOptionsOpen(false);
    }

    const renderMessageText = (message: Message) => {
        if (!message.text) return null;
        if (!message.mentionedUserIds || message.mentionedUserIds.length === 0) {
            return <p className={`whitespace-pre-wrap break-words ${message.imageUrl ? 'mt-2' : ''}`}>{message.text}</p>;
        }

        const mentionRegex = /@([\w\s#]+)/g;
        const parts = message.text.split(mentionRegex);

        return (
            <p className={`whitespace-pre-wrap break-words ${message.imageUrl ? 'mt-2' : ''}`}>
                {parts.map((part, index) => {
                    if (index % 2 === 1) { // It's a mention
                        const mentionedUser = members.find(m => m.name === part || m.displayName === part);
                        if (mentionedUser && message.mentionedUserIds?.includes(mentionedUser.id)) {
                             const isMe = mentionedUser.id === currentUser?.id;
                            return (
                                <span key={index} className={`font-semibold rounded px-1 ${isMe ? 'bg-yellow-400/50 text-yellow-800 dark:text-yellow-100' : 'text-cyan-600 dark:text-cyan-400'}`}>
                                    @{part}
                                </span>
                            );
                        }
                    }
                    return part;
                })}
            </p>
        );
    };

    const RoleBadge: React.FC<{ role: GroupMemberRole }> = ({ role }) => {
        const style = {
            [GroupMemberRole.Owner]: 'bg-yellow-500/30 text-yellow-400 dark:text-yellow-300',
            [GroupMemberRole.Admin]: 'bg-red-500/30 text-red-400 dark:text-red-300',
            [GroupMemberRole.Moderator]: 'bg-cyan-500/30 text-cyan-400 dark:text-cyan-300',
            [GroupMemberRole.Member]: '',
        }[role];
        if (!style) return null;
        return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ml-2 ${style}`}>{role}</span>
    };

    return (
        <div className="flex-1 flex flex-col bg-white dark:bg-zinc-800 h-full">
            <header className="hidden md:flex items-center justify-between p-4 bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-700/50">
                <div className="flex-1">
                    {group.type === GroupType.DirectMessage && otherMember ? (
                        <div className="flex items-center gap-3">
                            <UserAvatar user={otherMember} />
                            <div>
                                <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">{otherMember.displayName}</h2>
                                <div className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-green-500"></span>
                                    <span className="text-sm text-zinc-500 dark:text-zinc-400">Online</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-baseline gap-3">
                            <h2 className="text-xl font-semibold text-zinc-900 dark:text-white"># {group.name}</h2>
                            <span className="text-sm text-zinc-500 dark:text-zinc-400">{group.members.length} members</span>
                        </div>
                    )}
                </div>
                
                <div className="flex items-center gap-4">
                    {group.joinCode && group.joinCode !== 'SYSTEM' && group.joinCode !== 'DM' && (
                        <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                            <span>Join Code:</span>
                            <button onClick={handleCopyCode} className="font-mono bg-zinc-200 dark:bg-zinc-700 px-2 py-1 rounded-md text-cyan-600 dark:text-cyan-300 hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors flex items-center gap-2" title="Copy join code" aria-label="Copy join code">
                                {group.joinCode}
                                {copied ? <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                 : <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg> }
                            </button>
                        </div>
                    )}
                     {group.isPrivate && group.type !== GroupType.DirectMessage && <span className="text-xs font-semibold uppercase text-zinc-500 bg-zinc-200 dark:bg-zinc-700 px-2 py-1 rounded">Private</span>}
                    {group.type === GroupType.DirectMessage && !isUserBlocked && (
                        <div className="relative">
                            <button onClick={() => setOptionsOpen(o => !o)} className="p-2 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                            </button>
                            {isOptionsOpen && (
                                <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md shadow-lg z-10">
                                    <button onClick={handleBlockUser} className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-700">Block User</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </header>
            
            <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4" onClick={(e) => { e.stopPropagation(); setPickerMessageId(null); setActiveMessageId(null); }}>
                 {hasMoreMessages && (
                    <div className="text-center my-2">
                        <button
                            onClick={handleLoadMore}
                            className="bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 text-sm font-semibold px-4 py-1 rounded-full transition-colors"
                        >
                            Load More
                        </button>
                    </div>
                )}
                <div className="flex flex-col gap-1">
                    {displayedMessages.length === 0 && !isUserBlocked && !amIBlocked && <div className="text-center text-zinc-500 mt-8">No messages yet. Start the conversation!</div> }
                    {displayedMessages.flatMap((msg, index) => {
                        const elements = [];
                        const prevMessage = displayedMessages[index - 1];
                        const showDateSeparator = !prevMessage || new Date(msg.timestamp).toDateString() !== new Date(prevMessage.timestamp).toDateString();

                        if (showDateSeparator) {
                            elements.push(
                                <div key={`date-${msg.timestamp}`} className="flex items-center my-4">
                                    <div className="flex-grow border-t border-zinc-200 dark:border-zinc-700"></div>
                                    <span className="flex-shrink mx-4 text-xs font-semibold text-zinc-500">
                                        {new Date(msg.timestamp).toLocaleDateString(undefined, {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric',
                                        })}
                                    </span>
                                    <div className="flex-grow border-t border-zinc-200 dark:border-zinc-700"></div>
                                </div>
                            );
                        }
                        
                        if (msg.isSystemMessage) {
                             elements.push(<div key={msg.id} className="text-center text-sm text-zinc-500 italic py-2">{msg.text}</div>);
                             return elements;
                        }

                        const isCurrentUser = msg.authorId === currentUser?.id;
                        const author = state.users.find(u => u.id === msg.authorId);
                        const authorMemberInfo = group.members.find(m => m.userId === msg.authorId);

                        const isEditing = editingMessageId === msg.id;
                        
                        elements.push(
                             <div 
                                key={msg.id} 
                                onClick={(e) => { e.stopPropagation(); setActiveMessageId(msg.id === activeMessageId ? null : msg.id); }}
                                className={`group relative flex items-start gap-3 my-2 ${isCurrentUser ? 'flex-row-reverse' : ''}`}
                             >
                                {!isEditing && (
                                     <div className={`absolute top-0 transition-opacity flex gap-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-full shadow-sm p-1 ${isCurrentUser ? 'right-12' : 'left-12'} ${activeMessageId === msg.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                        <button onClick={(e) => { e.stopPropagation(); setPickerMessageId(msg.id); }} className="p-1 rounded-full bg-zinc-200 dark:bg-zinc-600 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-500">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>
                                        </button>
                                        {isCurrentUser && !msg.imageUrl && (
                                            <button onClick={(e) => { e.stopPropagation(); handleStartEdit(msg); }} className="p-1 rounded-full bg-zinc-200 dark:bg-zinc-600 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-500">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                                            </button>
                                        )}
                                     </div>
                                )}
                                <UserAvatar user={author} />
                                <div className={`flex flex-col w-full ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                                    <div className="flex items-center gap-2">
                                        {!isCurrentUser && <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{msg.authorName}</span>}
                                        {authorMemberInfo && <RoleBadge role={authorMemberInfo.role} />}
                                    </div>
                                    
                                    {isEditing ? (
                                        <form onSubmit={handleSaveEdit} className="w-full max-w-lg mt-1">
                                            <input
                                                type="text"
                                                value={editingText}
                                                onChange={(e) => setEditingText(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Escape' && handleCancelEdit()}
                                                className="w-full bg-zinc-200 dark:bg-zinc-600 border border-zinc-300 dark:border-zinc-500 rounded-md px-3 py-2 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                                autoFocus
                                            />
                                            <div className="text-xs mt-1">
                                                escape to <button type="button" onClick={handleCancelEdit} className="text-cyan-500 hover:underline">cancel</button> • enter to <button type="submit" className="text-cyan-500 hover:underline">save</button>
                                            </div>
                                        </form>
                                    ) : (
                                        <div className="relative">
                                             {pickerMessageId === msg.id && (
                                                <div className={`absolute z-10 -top-10 flex gap-1 p-1 bg-white dark:bg-zinc-800 border dark:border-zinc-700 rounded-full shadow-lg ${isCurrentUser ? 'right-0' : 'left-0'}`}>
                                                    {EMOJIS.map(emoji => (
                                                        <button key={emoji} onClick={() => handleReaction(msg.id, emoji)} className="text-2xl p-1 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-600 transition-transform transform hover:scale-125">
                                                            {emoji}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                            <div className="mt-1 max-w-lg">
                                                {msg.imageUrl && (
                                                    <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer" className="block">
                                                        <img src={msg.imageUrl} alt="Uploaded content" className="rounded-lg max-w-full h-auto max-h-80 object-contain bg-black/20" />
                                                    </a>
                                                )}
                                                {renderMessageText(msg)}
                                                <div className="text-right text-xs mt-1 flex items-center justify-end gap-1">
                                                    {msg.lastEditedAt && <span className="text-zinc-500 dark:text-zinc-400"> (edited) </span>}
                                                    {isCurrentUser && <ReadReceipt message={msg} group={group} currentUser={currentUser!} />}
                                                    <span className="text-zinc-500 dark:text-zinc-400">
                                                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                        <div className="mt-1 flex items-center gap-1">
                                            {Object.entries(msg.reactions).map(([emoji, userIds]) => {
                                                if (userIds.length === 0) return null;
                                                const userHasReacted = userIds.includes(currentUser!.id);
                                                return (
                                                    <button key={emoji} onClick={() => handleReaction(msg.id, emoji)}
                                                        className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-colors border ${userHasReacted ? 'bg-cyan-500/20 border-cyan-500/50' : 'bg-zinc-200 dark:bg-zinc-700/50 border-transparent hover:border-zinc-300 dark:hover:border-zinc-600'}`}
                                                    >
                                                        <span>{emoji}</span>
                                                        <span className={userHasReacted ? 'text-cyan-600 dark:text-cyan-300' : 'text-zinc-600 dark:text-zinc-300'}>{userIds.length}</span>
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    )}

                                </div>
                            </div>
                        );

                        return elements;
                    })}
                     <div ref={messagesEndRef} />
                </div>
            </div>

            <div className="relative p-4 bg-zinc-100 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-700/50">
                 {isUserBlocked && otherMember && (
                    <div className="text-center text-sm text-zinc-500 dark:text-zinc-400 p-2 bg-zinc-200 dark:bg-zinc-800 rounded-md mb-2">
                        You have blocked {otherMember.displayName}.
                    </div>
                 )}
                 {amIBlocked && (
                    <div className="text-center text-sm text-zinc-500 dark:text-zinc-400 p-2 bg-zinc-200 dark:bg-zinc-800 rounded-md mb-2">
                        You cannot reply to this conversation.
                    </div>
                 )}
                 {imageToSend && (
                    <div className="p-2 bg-zinc-200 dark:bg-zinc-800 rounded-md mb-2 flex items-center gap-3">
                        <img src={imageToSend} alt={imageName || 'Preview'} className="w-12 h-12 rounded object-cover" />
                        <div className="flex-1 text-sm text-zinc-600 dark:text-zinc-300 truncate">{imageName}</div>
                        <button onClick={() => { setImageToSend(null); setImageName(null); }} className="p-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-white" title="Remove image">
                           <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                    </div>
                 )}
                 {newMessage.startsWith('/') && <SlashCommandPopover input={newMessage} onSelect={setNewMessage} members={members} currentUserRole={currentUserMemberInfo?.role} />}
                 {newMessage.includes('@') && !newMessage.startsWith('/') && <MentionPopover input={newMessage} onSelect={setNewMessage} members={members} />}
                <form onSubmit={handleSendMessage} className="flex items-center gap-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg p-1">
                    <input type="file" ref={fileInputRef} onChange={handleImageSelect} accept="image/png, image/jpeg, image/gif" className="hidden" />
                    {canUpload && (
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2 text-zinc-500 hover:bg-zinc-300 dark:hover:bg-zinc-600 rounded-md transition-colors" title="Attach an image">
                           <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>
                        </button>
                    )}
                    <input type="text" id="message-input" value={newMessage} onChange={(e) => setNewMessage(e.target.value)}
                        placeholder={isMuted ? `You are muted for ${muteTimeLeft} more seconds.` : `Message #${group.name}`}
                        className="flex-1 bg-transparent focus:outline-none px-2 text-zinc-900 dark:text-zinc-100 placeholder-zinc-500" autoComplete="off" disabled={isMuted || isUserBlocked || amIBlocked} />
                    <button type="submit" className="bg-cyan-600 hover:bg-cyan-700 p-2 rounded-md text-white transition-colors disabled:bg-zinc-400 dark:disabled:bg-zinc-600" disabled={(!newMessage.trim() && !imageToSend) || isMuted || isUserBlocked || amIBlocked}>
                       <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 3 3 9-3 9 19-9Z"/><path d="M6 12h16"/></svg>
                    </button>
                </form>
            </div>
        </div>
    );
};

export default GroupChat;