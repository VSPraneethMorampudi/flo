
import { User, Task, Status, Priority, Message, AttendanceRecord, Notification, UserRole, Tag, AuditLog } from './types';

export const MOCK_USERS: User[] = [
  { 
    id: 'u1', 
    name: 'Sandeep Tikaria', 
    email: 'sandeep.tikaria@chips.gov.in', 
    avatar: 'https://ui-avatars.com/api/?name=Sandeep+Tikaria&background=0D8ABC&color=fff', 
    status: 'online', 
    role: UserRole.SUPER_ADMIN,
    designation: 'Sr. Project Manager',
    department: 'CHiPS'
  },
  { 
    id: 'u2', 
    name: 'Harish Sinha', 
    email: 'harish.sinha@chips.gov.in', 
    avatar: 'https://ui-avatars.com/api/?name=Harish+Sinha&background=6366F1&color=fff', 
    status: 'away', 
    role: UserRole.PROJECT_MANAGER,
    designation: 'Project Manager',
    department: 'CHiPS'
  },
  { 
    id: 'u3', 
    name: 'Neha Agarwal', 
    email: 'neha.agarwal@ramtech.com', 
    avatar: 'https://ui-avatars.com/api/?name=Neha+Agarwal&background=EC4899&color=fff', 
    status: 'online', 
    role: UserRole.TEAM_LEAD,
    designation: 'Team Lead',
    department: 'RamTech'
  },
  { 
    id: 'u4', 
    name: 'Anudeep Lingala', 
    email: 'anudeep.lingala@ramtech.com', 
    avatar: 'https://ui-avatars.com/api/?name=Anudeep+Lingala&background=10B981&color=fff', 
    status: 'online', 
    role: UserRole.EMPLOYEE,
    designation: 'Sr. GIS Developer',
    department: 'RamTech'
  },
  { 
    id: 'u5', 
    name: 'Praneeth Morampudi', 
    email: 'praneeth.m@ramtech.com', 
    avatar: 'https://ui-avatars.com/api/?name=Praneeth+Morampudi&background=F59E0B&color=fff', 
    status: 'offline', 
    role: UserRole.EMPLOYEE,
    designation: 'UI/UX Designer',
    department: 'RamTech'
  },
];

export const INITIAL_TAGS: Tag[] = [
    { id: 'tag1', name: 'Design', color: '#EC4899' }, // Pink
    { id: 'tag2', name: 'UI/UX', color: '#8B5CF6' }, // Purple
    { id: 'tag3', name: 'Backend', color: '#3B82F6' }, // Blue
    { id: 'tag4', name: 'Frontend', color: '#10B981' }, // Green
    { id: 'tag5', name: 'AI', color: '#F59E0B' }, // Amber
    { id: 'tag6', name: 'Bug', color: '#EF4444' }, // Red
    { id: 'tag7', name: 'Maintenance', color: '#6B7280' }, // Gray
    { id: 'tag8', name: 'GIS', color: '#0EA5E9' }, // Sky
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 't1',
    title: 'State Geo Portal UI Refresh',
    description: 'Redesign the main dashboard for the State Geo Portal. Focus on accessibility and map layer visibility.',
    status: Status.IN_PROGRESS,
    priority: Priority.HIGH,
    assignee: MOCK_USERS[4], // Praneeth
    department: 'RamTech',
    dueDate: '2023-11-15',
    tags: ['Design', 'UI/UX', 'GIS'],
    subtasks: [
      { id: 'st1', title: 'Analyze user heatmaps', completed: true },
      { id: 'st2', title: 'Create wireframes for map controls', completed: true },
      { id: 'st3', title: 'High-fidelity mockups', completed: false },
    ],
    comments: [
      { id: 'c1', userId: 'u2', text: 'Ensure the legend is collapsible on mobile.', timestamp: '2 days ago' }
    ],
    attachments: [],
    timeSpent: 120
  },
  {
    id: 't2',
    title: 'Integrate Vector Tile Service',
    description: 'Optimize map loading speed by implementing vector tiles for the district boundaries layer.',
    status: Status.TODO,
    priority: Priority.CRITICAL,
    assignee: MOCK_USERS[3], // Anudeep
    department: 'RamTech',
    dueDate: '2023-11-20',
    tags: ['Backend', 'GIS'],
    subtasks: [
        { id: 'st1', title: 'Configure GeoServer', completed: false },
        { id: 'st2', title: 'Update frontend client', completed: false }
    ],
    comments: [],
    attachments: [],
    timeSpent: 0
  },
  {
    id: 't3',
    title: 'Fix Login Session Timeout',
    description: 'Users are being logged out prematurely when switching between map views.',
    status: Status.REVIEW,
    priority: Priority.MEDIUM,
    assignee: MOCK_USERS[3], // Anudeep
    department: 'RamTech',
    dueDate: '2023-11-12',
    tags: ['Bug', 'Frontend'],
    subtasks: [],
    comments: [
        { id: 'c1', userId: 'u3', text: 'I think it is related to the token refresh logic.', timestamp: '1 hour ago' }
    ],
    attachments: [],
    timeSpent: 45
  },
  {
    id: 't4',
    title: 'Vendor Performance Report',
    description: 'Prepare the monthly performance report for the GIS implementation project.',
    status: Status.DONE,
    priority: Priority.LOW,
    assignee: MOCK_USERS[2], // Neha
    department: 'RamTech',
    dueDate: '2023-11-10',
    tags: ['Maintenance'],
    subtasks: [
        { id: 'st1', title: 'Gather metrics', completed: true },
        { id: 'st2', title: 'Draft presentation', completed: true }
    ],
    comments: [],
    attachments: [],
    timeSpent: 30
  },
];

export const INITIAL_MESSAGES: Message[] = [
  { id: 'm1', userId: 'u1', text: 'Harish, can we get an update on the Geo Portal timeline?', timestamp: '10:30 AM', channelId: 'general' },
  { id: 'm2', userId: 'u2', text: 'Sure Sandeep, I will sync with Neha and get back to you.', timestamp: '10:32 AM', channelId: 'general' },
  { id: 'm3', userId: 'u3', text: 'We are on track for the beta release next week.', timestamp: '10:35 AM', channelId: 'general' },
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  { id: 'a1', date: '2023-11-01', checkIn: '09:00 AM', checkOut: '05:00 PM', duration: '8h' },
  { id: 'a2', date: '2023-11-02', checkIn: '09:15 AM', checkOut: '05:15 PM', duration: '8h' },
  { id: 'a3', date: '2023-11-03', checkIn: '08:55 AM', checkOut: '04:55 PM', duration: '8h' },
];

export const INITIAL_NOTIFICATIONS: Notification[] = [
  { id: 'n1', title: 'Task Assigned', description: 'Neha assigned you "Integrate Vector Tile Service"', time: '10 mins ago', read: false, type: 'info' },
  { id: 'n2', title: 'Deadline Warning', description: 'Task "State Geo Portal UI" is due soon', time: '1 hour ago', read: false, type: 'alert' },
  { id: 'n3', title: 'System Update', description: 'GeoServer patched successfully', time: '1 day ago', read: true, type: 'success' },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
    { id: 'log1', action: 'System Init', userId: 'system', userName: 'System', details: 'Flowqet Workspace Initialized', timestamp: new Date(Date.now() - 86400000).toLocaleString(), entityType: 'System' },
    { id: 'log2', action: 'User Login', userId: 'u1', userName: 'Sandeep Tikaria', details: 'Session started from 192.168.1.1', timestamp: new Date(Date.now() - 3600000).toLocaleString(), entityType: 'Auth' },
    { id: 'log3', action: 'Task Created', userId: 'u2', userName: 'Harish Sinha', details: 'Created task "GIS Data Migration"', timestamp: new Date(Date.now() - 1800000).toLocaleString(), entityType: 'Task' },
];
