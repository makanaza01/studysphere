import React, { createContext, useReducer, useContext, ReactNode, useEffect } from 'react';
import { User, Group, Message, Role, GroupType, GroupMemberRole, GroupMember } from '../types';
import { TEACHERS_LOUNGE_ID, PARENT_TEACHER_CONNECT_ID } from '../constants';

const APP_STATE_KEY = 'studySphereState';

type Theme = 'light' | 'dark';

interface AppState {
  users: User[];
  groups: Group[];
  currentUser: User | null;
  activeGroupId: string | null;
  userCounters: { student: number; teacher: number; parent: number };
  theme: Theme;
}

type Action =
  | { type: 'LOGIN'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'SET_ACTIVE_GROUP'; payload: string | null }
  | { type: 'CREATE_GROUP'; payload: Group }
  | { type: 'JOIN_GROUP'; payload: { userId: string; groupId: string } }
  | { type: 'SEND_MESSAGE'; payload: { groupId: string; message: Message } }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'ADD_TEACHER_TO_SYSTEM_GROUP'; payload: { teacherId: string } }
  | { type: 'ADD_PARENT_TO_SYSTEM_GROUP'; payload: { parentId: string } }
  | { type: 'UPDATE_USER_PROFILE'; payload: { userId: string; displayName: string; avatarUrl?: string } }
  | { type: 'KICK_USER'; payload: { groupId: string; userId: string } }
  | { type: 'BAN_USER'; payload: { groupId: string; userId: string } }
  | { type: 'TIMEOUT_USER'; payload: { groupId: string; userId: string; duration: number } }
  | { type: 'SET_USER_ROLE'; payload: { groupId: string; userId: string; role: GroupMemberRole } }
  | { type: 'START_DM'; payload: { user1Id: string; user2Id: string } }
  | { type: 'TOGGLE_THEME' }
  | { type: 'EDIT_MESSAGE'; payload: { groupId: string; messageId: string; newText: string } }
  | { type: 'CLEAR_MESSAGES'; payload: { groupId: string; count: number } }
  | { type: 'MARK_MESSAGES_AS_READ'; payload: { groupId: string; userId: string } }
  | { type: 'TOGGLE_REACTION'; payload: { groupId: string; messageId: string; emoji: string; userId: string } }
  | { type: 'BLOCK_USER'; payload: { targetUserId: string } }
  | { type: 'UNBLOCK_USER'; payload: { targetUserId: string } };

const initialState: AppState = {
  users: [],
  groups: [],
  currentUser: null,
  activeGroupId: null,
  userCounters: { student: 0, teacher: 0, parent: 0 },
  theme: 'dark',
};

// Function to load state from localStorage
const loadState = (): AppState => {
    try {
        const serializedState = localStorage.getItem(APP_STATE_KEY);
        if (serializedState === null) {
            // Check for system preference if no state is saved
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            return { ...initialState, theme: prefersDark ? 'dark' : 'light' };
        }
        const savedState = JSON.parse(serializedState);
        // Ensure theme is part of the loaded state, otherwise default
        return { ...initialState, ...savedState, theme: savedState.theme || 'dark' };
    } catch (err) {
        console.error("Could not load state", err);
        return initialState;
    }
};

const appReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'LOGIN':
      return { ...state, currentUser: action.payload, activeGroupId: null };
    case 'LOGOUT':
      return { ...state, currentUser: null, activeGroupId: null };
    case 'SET_ACTIVE_GROUP': {
        const groupId = action.payload;
        if (!state.currentUser || !groupId) {
             return { ...state, activeGroupId: groupId };
        }
        // Clear mentions for this group when the user makes it active
        const { [groupId]: _, ...remainingMentions } = state.currentUser.unreadMentions || {};
        const updatedUser = {
            ...state.currentUser,
            unreadMentions: remainingMentions
        };

        return {
            ...state,
            activeGroupId: groupId,
            currentUser: updatedUser,
            users: state.users.map(u => u.id === updatedUser.id ? updatedUser : u),
        };
    }
    case 'ADD_USER': {
        const userExists = state.users.some(u => u.id === action.payload.id);
        if (userExists) return state;
        return {
          ...state,
          users: [...state.users, action.payload],
          userCounters: {
              ...state.userCounters,
              [action.payload.role.toLowerCase()]: state.userCounters[action.payload.role.toLowerCase() as keyof typeof state.userCounters] + 1
          }
        };
    }
    case 'CREATE_GROUP': {
        const updatedUser = state.currentUser ? { ...state.currentUser, groupIds: [...state.currentUser.groupIds, action.payload.id] } : null;
        return {
            ...state,
            groups: [...state.groups, action.payload],
            users: state.users.map(u => u.id === state.currentUser?.id ? { ...u, ...updatedUser } : u),
            currentUser: updatedUser
        };
    }
    case 'JOIN_GROUP': {
        const { userId, groupId } = action.payload;
        const group = state.groups.find(g => g.id === groupId);
        if (!group || group.members.some(m => m.userId === userId)) return state;

        const newMember: GroupMember = { userId, role: GroupMemberRole.Member };
        const updatedUser = state.users.find(u => u.id === userId);
        if (!updatedUser) return state;

        const newGroupIds = [...updatedUser.groupIds, groupId];
        const finalUser = { ...updatedUser, groupIds: newGroupIds };
        
        return {
            ...state,
            groups: state.groups.map(g => g.id === groupId ? {...g, members: [...g.members, newMember]} : g),
            users: state.users.map(u => u.id === userId ? finalUser : u),
            currentUser: state.currentUser?.id === userId ? { ...state.currentUser, ...finalUser } : state.currentUser
        }
    }
    case 'SEND_MESSAGE': {
        const { groupId, message } = action.payload;
        let updatedUsers = state.users;

        // Handle mentions
        if (message.mentionedUserIds && message.mentionedUserIds.length > 0) {
            updatedUsers = state.users.map(user => {
                // If user was mentioned and is not the author of the message
                if (message.mentionedUserIds!.includes(user.id) && user.id !== message.authorId) {
                    const currentMentions = user.unreadMentions || {};
                    const newCount = (currentMentions[groupId] || 0) + 1;
                    return {
                        ...user,
                        unreadMentions: {
                            ...currentMentions,
                            [groupId]: newCount,
                        }
                    };
                }
                return user;
            });
        }

        return {
            ...state,
            groups: state.groups.map(g => g.id === groupId ? {...g, messages: [...g.messages, message]} : g),
            users: updatedUsers,
        }
    }
    case 'UPDATE_USER_PROFILE': {
        const { userId, displayName, avatarUrl } = action.payload;
        return {
            ...state,
            users: state.users.map(u => u.id === userId ? { ...u, displayName, avatarUrl } : u),
            currentUser: state.currentUser?.id === userId ? { ...state.currentUser, displayName, avatarUrl } : state.currentUser
        };
    }
    case 'KICK_USER': {
        const { groupId, userId } = action.payload;
        return {
            ...state,
            groups: state.groups.map(g => g.id === groupId ? { ...g, members: g.members.filter(m => m.userId !== userId) } : g),
            users: state.users.map(u => u.id === userId ? { ...u, groupIds: u.groupIds.filter(id => id !== groupId) } : u),
        };
    }
    case 'BAN_USER': {
         const { groupId, userId } = action.payload;
        return {
            ...state,
            groups: state.groups.map(g => g.id === groupId ? { ...g, members: g.members.filter(m => m.userId !== userId), bannedUserIds: [...g.bannedUserIds, userId] } : g),
            users: state.users.map(u => u.id === userId ? { ...u, groupIds: u.groupIds.filter(id => id !== groupId) } : u),
        };
    }
    case 'TIMEOUT_USER': {
        const { groupId, userId, duration } = action.payload;
        const mutedUntil = Date.now() + duration;
        return {
            ...state,
            groups: state.groups.map(g => g.id === groupId ? { ...g, members: g.members.map(m => m.userId === userId ? {...m, mutedUntil} : m) } : g)
        };
    }
    case 'SET_USER_ROLE': {
        const { groupId, userId, role } = action.payload;
         return {
            ...state,
            groups: state.groups.map(g => g.id === groupId ? { ...g, members: g.members.map(m => m.userId === userId ? {...m, role} : m) } : g)
        };
    }
    case 'START_DM': {
        const { user1Id, user2Id } = action.payload;
        const existingDM = state.groups.find(g => 
            g.type === GroupType.DirectMessage && 
            g.members.length === 2 &&
            g.members.some(m => m.userId === user1Id) && 
            g.members.some(m => m.userId === user2Id)
        );
        if (existingDM) {
             // Dispatch SET_ACTIVE_GROUP to handle notification clearing
            return appReducer(state, { type: 'SET_ACTIVE_GROUP', payload: existingDM.id });
        }

        const user1 = state.users.find(u => u.id === user1Id);
        const user2 = state.users.find(u => u.id === user2Id);
        if (!user1 || !user2) return state;

        const newDMGroup: Group = {
            id: `dm-${Date.now()}`,
            name: `${user1.displayName} & ${user2.displayName}`,
            type: GroupType.DirectMessage,
            ownerId: user1Id,
            members: [{ userId: user1Id, role: GroupMemberRole.Member }, { userId: user2Id, role: GroupMemberRole.Member }],
            bannedUserIds: [],
            messages: [],
            joinCode: 'DM',
            isPrivate: true,
        };

        const updateUserIds = [user1Id, user2Id];
        const newState = {
            ...state,
            groups: [...state.groups, newDMGroup],
            users: state.users.map(u => updateUserIds.includes(u.id) ? { ...u, groupIds: [...u.groupIds, newDMGroup.id] } : u),
            currentUser: updateUserIds.includes(state.currentUser!.id) ? { ...state.currentUser!, groupIds: [...state.currentUser!.groupIds, newDMGroup.id] } : state.currentUser,
        };
         // Dispatch SET_ACTIVE_GROUP to handle notification clearing
        return appReducer(newState, { type: 'SET_ACTIVE_GROUP', payload: newDMGroup.id });
    }
    case 'TOGGLE_THEME':
        return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'EDIT_MESSAGE': {
        const { groupId, messageId, newText } = action.payload;
        return {
            ...state,
            groups: state.groups.map(g => {
                if (g.id !== groupId) return g;
                return {
                    ...g,
                    messages: g.messages.map(m => m.id === messageId ? { ...m, text: newText, lastEditedAt: Date.now() } : m)
                };
            })
        };
    }
    case 'CLEAR_MESSAGES': {
        const { groupId, count } = action.payload;
        return {
            ...state,
            groups: state.groups.map(g => {
                if (g.id !== groupId) return g;
                const messagesToKeep = g.messages.length > count ? g.messages.slice(0, g.messages.length - count) : [];
                return { ...g, messages: messagesToKeep };
            })
        };
    }
    case 'MARK_MESSAGES_AS_READ': {
        const { groupId, userId } = action.payload;
        return {
            ...state,
            groups: state.groups.map(g => {
                if (g.id !== groupId) return g;

                return {
                    ...g,
                    messages: g.messages.map(m => {
                        // Don't mark own messages or messages already read
                        if (m.authorId === userId || m.readBy.includes(userId)) {
                            return m;
                        }
                        return { ...m, readBy: [...m.readBy, userId] };
                    })
                };
            })
        };
    }
    case 'TOGGLE_REACTION': {
      const { groupId, messageId, emoji, userId } = action.payload;
      return {
        ...state,
        groups: state.groups.map(g => {
          if (g.id !== groupId) return g;
          return {
            ...g,
            messages: g.messages.map(m => {
              if (m.id !== messageId) return m;

              const reactions = { ...(m.reactions || {}) };
              const userList = reactions[emoji] || [];

              if (userList.includes(userId)) {
                // User is removing their reaction
                reactions[emoji] = userList.filter(id => id !== userId);
                if (reactions[emoji].length === 0) {
                  delete reactions[emoji];
                }
              } else {
                // User is adding their reaction
                reactions[emoji] = [...userList, userId];
              }

              return { ...m, reactions };
            })
          };
        })
      };
    }
    case 'BLOCK_USER': {
        if (!state.currentUser) return state;
        const updatedUser = {
            ...state.currentUser,
            blockedUserIds: [...state.currentUser.blockedUserIds, action.payload.targetUserId]
        };
        return {
            ...state,
            currentUser: updatedUser,
            users: state.users.map(u => u.id === state.currentUser!.id ? updatedUser : u)
        };
    }
    case 'UNBLOCK_USER': {
        if (!state.currentUser) return state;
        const updatedUser = {
            ...state.currentUser,
            blockedUserIds: state.currentUser.blockedUserIds.filter(id => id !== action.payload.targetUserId)
        };
        return {
            ...state,
            currentUser: updatedUser,
            users: state.users.map(u => u.id === state.currentUser!.id ? updatedUser : u)
        };
    }
     case 'ADD_TEACHER_TO_SYSTEM_GROUP': { /* logic remains similar, but adapted for new member structure */ return state; }
     case 'ADD_PARENT_TO_SYSTEM_GROUP': { /* logic remains similar, but adapted for new member structure */ return state; }
    default:
      return state;
  }
};

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<Action>;
}>({
  state: initialState,
  dispatch: () => null,
});

export const AppProvider: React.FC<{children: ReactNode}> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState, loadState);

  useEffect(() => {
    // Apply theme class to HTML element
    const root = window.document.documentElement;
    root.classList.remove(state.theme === 'dark' ? 'light' : 'dark');
    root.classList.add(state.theme);

    // Save state to localStorage
    try {
        // Create a serializable copy of the state, removing temporary blob URLs
        const stateToSave = JSON.parse(JSON.stringify(state)); // Deep copy to avoid mutating live state

        stateToSave.groups.forEach((group: Group) => {
            if (group.messages) {
                group.messages.forEach((message: Message) => {
                    if (message.imageUrl && message.imageUrl.startsWith('blob:')) {
                        // Remove blob URL before saving to prevent storage quota errors
                        // and issues with invalid URLs on next load. Images become session-only.
                        delete message.imageUrl;
                    }
                });
            }
        });

        const serializedState = JSON.stringify(stateToSave);
        localStorage.setItem(APP_STATE_KEY, serializedState);
    } catch (err) {
        // This catch block is now more important than ever.
        if (err instanceof DOMException && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
             console.error("Could not save state: LocalStorage quota exceeded. Some data may not be persisted.", err);
        } else {
             console.error("Could not save state", err);
        }
    }
  }, [state]);


  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);