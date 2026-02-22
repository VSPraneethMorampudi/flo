

export enum Priority {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
  CRITICAL = 'Critical'
}

/** Jira-like task/issue type */
export enum TaskType {
  TASK = 'Task',
  STORY = 'Story',
  BUG = 'Bug',
  EPIC = 'Epic',
  CHANGE_REQUEST = 'Change Request',
  INCIDENT = 'Incident',
  SUPPORT = 'Support Ticket',
  PHASE_GATE = 'Phase Gate Approval Item'
}

/** Project delivery model */
export type DeliveryModel = 'Waterfall' | 'Agile' | 'Hybrid';

/** Governance levels per CHiPS product doc */
export const GOVERNANCE_LEVEL = {
  EXECUTIVE: 1,    // CEO, COO, ACEO, JCEO
  DEPT_HEAD: 2,   // Sr Managers, Directors
  PM: 3,          // Project Manager, Project Head, Technical Manager
  TEAM_LEAD: 4,   // Team Lead, QA Lead
  EXECUTION: 5,   // Sr Dev, Programmer, UI/UX, PRO, etc.
  HR: 6           // Sr Manager HR
} as const;

export type GovernanceLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Map role/designation to governance level */
export function getGovernanceLevel(user: { role?: string; designation?: string }): GovernanceLevel {
  const r = (user.role || '').toLowerCase();
  const d = (user.designation || '').toLowerCase();
  if (['super admin', 'admin'].some(x => r.includes(x)) && (d.includes('ceo') || d.includes('coo') || d.includes('aceo') || d.includes('jceo')))
    return 1;
  if (r === 'super admin' || r === 'admin') return 1;
  if (d.includes('manager hr') || d.includes('sr manager hr') || d.includes('senior manager hr')) return 6;
  if (['manager', 'admin'].some(x => r.includes(x)) && (d.includes('director') || d.includes('sr manager') || d.includes('senior manager')))
    return 2;
  if (['project manager', 'manager'].some(x => r.includes(x)) && (d.includes('project') || d.includes('technical') || d.includes('swan') || d.includes('eprocurement')))
    return 3;
  if (r.includes('team lead') || d.includes('qa lead')) return 4;
  return 5;
}

export type Status = string;
export const Status = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  REVIEW: 'Review',
  DONE: 'Done'
} as const;

export enum UserRole {
  SUPER_ADMIN = 'Super Admin',
  ADMIN = 'Admin',
  MANAGER = 'Manager',
  PROJECT_MANAGER = 'Project Manager',
  TEAM_LEAD = 'Team Lead',
  EMPLOYEE = 'Employee'
}

/** Organizational hierarchy: Leadership → Management → Employee | Vendor */
export type UserArchetype = 'Leadership' | 'Management' | 'Employee' | 'Vendor';

/** Leadership: Org-wide, Command Center */
export const LEADERSHIP_ROLES = ['Super Admin', 'Admin'];
/** Management: Dept/Team, Operational Hub */
export const MANAGEMENT_ROLES = ['Manager', 'Project Manager', 'Team Lead'];
/** Internal org names (CHiPS). Vendors have different payroll_type (e.g. RamTech). */
export const INTERNAL_ORG_NAMES = ['CHiPS', 'Chhattisgarh Infotech Promotion Society (CHiPS)'];

export function getUserArchetype(user: { role?: string; payroll_type?: string | null }): UserArchetype {
  const role = String(user.role || '');
  if (LEADERSHIP_ROLES.some(r => role.includes(r))) return 'Leadership';
  if (MANAGEMENT_ROLES.some(r => role.includes(r))) return 'Management';
  if (user.payroll_type && !INTERNAL_ORG_NAMES.some(org => (user.payroll_type || '').toLowerCase().includes(org.toLowerCase())))
    return 'Vendor';
  return 'Employee';
}

export function isInternalUser(user: { payroll_type?: string | null }): boolean {
  if (!user.payroll_type) return true;
  return INTERNAL_ORG_NAMES.some(org => (user.payroll_type || '').toLowerCase().includes(org.toLowerCase()));
}

export interface ReportingToUser {
  id: string;
  name: string;
  designation: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  status: 'online' | 'away' | 'busy' | 'vacation' | 'out_of_office' | 'offline';
  role: UserRole;
  designation: string;
  department: string;
  payroll_type?: string | null;
  organization?: string | null;
  reporting_to_user?: ReportingToUser | null;
  /** CHiPS governance level 1-6 */
  governanceLevel?: number | null;
}

export interface Tag {
  id: string;
  name: string;
  color: string; // Hex code
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Comment {
  id: string;
  userId: string;
  text: string;
  timestamp: string;
  /** User IDs mentioned in this comment (e.g. @mention) */
  mentionIds?: string[];
}

export interface Attachment {
  id: string;
  type: 'image' | 'file';
  url: string;
  name: string;
  size?: string;
}

export interface Channel {
  id: string;
  name: string;
  type: 'group';
  members: string[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  deliveryModel?: 'Waterfall' | 'Agile' | 'Hybrid';
  taskCount?: number;
  columnCount?: number;
  /** ISO date strings for overview */
  startDate?: string;
  endDate?: string;
  status?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  projectId?: string;
  sprintId?: string;
  priority: Priority;
  taskType?: TaskType; // Story, Bug, Task, Epic – defaults to Task
  assignee?: User; // If undefined, it is unassigned
  department?: string; // For team-allocated unassigned tasks
  dueDate: string;
  tags: string[]; // Array of Tag names
  subtasks: Subtask[];
  comments: Comment[];
  attachments: Attachment[]; // Updated from string[]
  timeSpent?: number; // Total minutes logged
  storyPoints?: number; // For velocity/sprints
  timerStartedAt?: number; // Timestamp when active timer started
  /** For Gantt/timeline: optional start date (ISO string) */
  startDate?: string;
  /** Task IDs this task depends on (blocked by) for dependency tracking */
  blockedByIds?: string[];
}

export interface Sprint {
  id: string;
  name: string;
  projectId: string;
  startDate: string;
  endDate: string;
  status: 'planned' | 'active' | 'completed';
  goal?: string;
  tasks?: Task[];
}

export interface Message {
  id: string;
  userId: string;
  text: string;
  timestamp: string;
  isAi?: boolean;
  channelId?: string; // 'general', 'ai', or group ID
  recipientId?: string; // For DMs
  attachments?: Attachment[];
}

export interface AttendanceRecord {
  id: string;
  date: string;
  checkIn: string;
  checkOut?: string;
  duration?: string;
  userId?: string;
  user?: { id: string; name: string; avatar: string; department: string };
}

export interface LeaveRequest {
  id: string;
  userId: string;
  user?: { id: string; name: string; email?: string; avatar?: string; department?: string };
  startDate: string;
  endDate: string;
  type: string;
  reason: string;
  duration?: 'full' | 'half' | '2h';
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewComment?: string;
  reviewedById?: string;
  reviewedAt?: string;
}

export interface Notification {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  type: 'alert' | 'success' | 'info';
}

export interface NavItem {
  id: string;
  label: string;
  icon: any; // React Component type
}

export interface AuditLog {
  id: string;
  action: string;
  userId: string;
  userName: string;
  details: string;
  timestamp: string;
  entityType: 'User' | 'Task' | 'System' | 'Settings' | 'Auth' | 'Attendance' | 'Leave' | 'Chat' | 'PhaseGate' | 'BudgetEscalation' | 'VendorDeliverable' | 'Incident' | 'ChangeRequest';
  entityId?: string;
  department?: string;
  oldValue?: string | null;
  newValue?: string | null;
  ipAddress?: string | null;
  module?: string | null;
}

export interface KanbanColumn {
  id: string;
  title: string;
  color: string;
  text: string;
  projectId?: string;
}
