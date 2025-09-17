// FIX: Removed self-import of `GroupType` which was causing a conflict with its local declaration.
export enum Role {
  Student = 'Student',
  Teacher = 'Teacher',
  Parent = 'Parent',
}

export interface User {
  id: string;
  name: string; // Permanent e.g., "Student #1"
  displayName: string; // Editable name
  avatarUrl?: string;
  role: Role;
  groupIds: string[];
  blockedUserIds: string[];
  unreadMentions?: { [groupId: string]: number };
}

export enum GroupType {
  Assignments = 'Assignments Chain',
  Tutoring = 'Tutoring',
  Reading = 'Reading',
  GuideUs = 'Guide Us',
  Advice = 'Advice',
  System = 'System', // For special groups
  DirectMessage = 'Direct Message',
}

export enum GroupMemberRole {
    Owner = 'Owner',
    Admin = 'Admin',
    Moderator = 'Moderator',
    Member = 'Member'
}

export interface GroupMember {
    userId: string;
    role: GroupMemberRole;
    mutedUntil?: number; // Timestamp until which the user is muted
}

export interface Message {
  id: string;
  authorId: string;
  authorName: string; // This will be the displayName at the time of sending
  text: string;
  imageUrl?: string;
  timestamp: number;
  isSystemMessage?: boolean;
  lastEditedAt?: number;
  readBy: string[];
  reactions?: { [emoji: string]: string[] };
  mentionedUserIds?: string[];
}

export interface Group {
  id: string;
  name: string;
  type: GroupType;
  ownerId: string;
  members: GroupMember[];
  bannedUserIds: string[];
  messages: Message[];
  joinCode: string;
  isPrivate: boolean; 
}