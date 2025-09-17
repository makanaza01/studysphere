import { GroupType } from './types';

export const GROUP_TYPES: GroupType[] = [
  GroupType.Assignments,
  GroupType.Tutoring,
  GroupType.Reading,
  GroupType.GuideUs,
  GroupType.Advice,
];

export const TEACHERS_LOUNGE_ID = 'system-teacher-lounge';
export const PARENT_TEACHER_CONNECT_ID = 'system-parent-teacher-connect';

export const COMMANDS = [
    { cmd: '/kick', desc: 'Remove a user from the group.', permission: 'Admin' },
    { cmd: '/ban', desc: 'Permanently ban a user from the group.', permission: 'Admin' },
    { cmd: '/timeout', desc: 'Mute a user for 60 seconds.', permission: 'Moderator' },
    { cmd: '/op', desc: 'Promote a user to Admin.', permission: 'Owner' },
    { cmd: '/deop', desc: 'Demote an Admin to Member.', permission: 'Owner' },
    { cmd: '/clear', desc: 'Delete the last X messages. Usage: /clear <number>', permission: 'Moderator' },
];