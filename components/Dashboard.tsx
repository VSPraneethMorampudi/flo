
import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, CartesianGrid, LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';
import { Task, Status, User, UserRole, Priority, Tag, Project, AuditLog, AttendanceRecord, LeaveRequest } from '../types';
import { getUserArchetype, getGovernanceLevel, GOVERNANCE_LEVEL } from '../types';
import { 
  CheckCircle2, Clock, AlertCircle, Activity, Users, Briefcase, 
  TrendingUp, ShieldCheck, Calendar, ArrowUpRight, Zap, AlertTriangle, Layers, Target, LogIn, LogOut, Sun, Moon, StickyNote, Save, FileText, MessageCircle, UserCheck, Palmtree 
} from 'lucide-react';

interface DashboardProps {
  tasks: Task[];
  currentUser: User;
  users?: User[];
  tags: Tag[];
  onNavigate: (tab: string) => void;
  /** When provided, Critical Flags card navigates to Projects with this priority filter applied */
  onNavigateToProjectsWithPriority?: (priority: Priority) => void;
  onTaskClick: (task: Task) => void;
  isCheckedIn: boolean;
  currentSessionStartTime: number | null;
  onToggleCheckIn: () => void;
  projects?: Project[];
  auditLogs?: AuditLog[];
  attendanceRecords?: AttendanceRecord[];
  leaves?: LeaveRequest[];
  onLeaveApprove?: (leave: LeaveRequest, comment?: string) => Promise<void>;
  onLeaveReject?: (leave: LeaveRequest, reason: string) => Promise<void>;
  onBulkLeaveApprove?: (ids: string[]) => Promise<void>;
  onRefreshLeaves?: () => Promise<void>;
  onUpdateTask?: (taskId: string, updates: Partial<import('../types').Task>) => void;
}

const COLORS = {
  primary: '#4F46E5',
  secondary: '#E0E7FF',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  text: '#374151',
  grid: '#E5E7EB',
  chartColors: ['#4F46E5', '#10B981', '#F59E0B', '#EF4444']
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

// Scratchpad Component
const Scratchpad = () => {
    const [note, setNote] = useState(localStorage.getItem('flowqet_scratchpad') || '');
    const [saving, setSaving] = useState(false);

    const handleSave = () => {
        setSaving(true);
        localStorage.setItem('flowqet_scratchpad', note);
        setTimeout(() => setSaving(false), 800);
    };

    return (
        <div className="bg-yellow-50 rounded-[24px] p-6 shadow-sm border border-yellow-100 flex flex-col h-full">
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2 text-yellow-800">
                    <StickyNote size={18} />
                    <h3 className="font-bold text-sm uppercase tracking-wide">Scratchpad</h3>
                </div>
                <button onClick={handleSave} className="text-yellow-600 hover:text-yellow-800 transition-colors" title="Save">
                    <Save size={16} className={saving ? "animate-bounce" : ""} />
                </button>
            </div>
            <textarea 
                className="flex-1 bg-transparent border-none resize-none outline-none text-yellow-900 text-sm font-medium leading-relaxed placeholder-yellow-800/40"
                placeholder="Type quick notes here..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
            />
        </div>
    );
};

const StatCard = ({ title, value, icon: Icon, color, bg, trend, trendColor = 'text-green-600 bg-green-50', subtitle, onClick }: { title: string, value: string | number, icon: any, color: string, bg: string, trend?: string, trendColor?: string, subtitle?: string, onClick?: () => void }) => (
    <div 
        onClick={onClick}
        className={`bg-white rounded-[24px] p-6 shadow-sm border border-gray-100 flex items-start justify-between group transition-all duration-300 ${onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-1 active:scale-[0.98]' : ''}`}
    >
      <div>
        <p className="text-gray-500 text-xs sm:text-sm font-bold tracking-wide uppercase mb-2">{title}</p>
        <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">{value}</h3>
        {trend && (
            <div className={`flex items-center mt-3 text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full w-fit ${trendColor}`}>
                <ArrowUpRight size={12} className="mr-1" /> {trend}
            </div>
        )}
        {subtitle && (
            <div className="mt-3 text-xs font-medium text-gray-400">
                {subtitle}
            </div>
        )}
      </div>
      <div className={`p-4 rounded-2xl ${bg} group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
        <Icon size={24} className={color} />
      </div>
    </div>
);

const SectionHeader = ({ title, subtitle, badge }: { title: string, subtitle: string, badge?: string }) => (
    <div className="mb-6 md:mb-8">
        {badge && (
            <span className="bg-gradient-to-r from-indigo-50 to-blue-50 text-indigo-600 border border-indigo-100 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3 inline-block shadow-sm">
                {badge}
            </span>
        )}
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">{title}</h1>
        <p className="text-gray-500 mt-1 text-sm md:text-lg">{subtitle}</p>
    </div>
);

const TimeTrackerWidget = ({ isCheckedIn, currentSessionStartTime, onToggleCheckIn }: { isCheckedIn: boolean, currentSessionStartTime: number | null, onToggleCheckIn: () => void }) => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000); 
        return () => clearInterval(timer);
    }, []);

    const hour = currentTime.getHours();
    // Morning is 6:00 to 16:59 (4:59 PM). Evening starts at 17:00 (5 PM).
    const isEvening = hour >= 17 || hour < 6; 
    
    const sessionDisplay = useMemo(() => {
        if (!isCheckedIn || !currentSessionStartTime) return currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        const diff = Math.floor((Date.now() - currentSessionStartTime) / 1000);
        const hrs = Math.floor(diff / 3600);
        const mins = Math.floor((diff % 3600) / 60);
        const secs = diff % 60;
        return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }, [currentTime, isCheckedIn, currentSessionStartTime]);

    // Calendar logic
    const currentDay = currentTime.getDay(); // 0-6
    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const todayDate = currentTime.getDate();
    
    const renderWeekCalendar = () => {
        const startOfWeek = new Date(currentTime);
        startOfWeek.setDate(currentTime.getDate() - currentDay);
        
        return (
            <div className="flex justify-between items-center bg-black/10 rounded-xl p-1.5 mb-2 backdrop-blur-sm">
                {days.map((d, i) => {
                    const date = new Date(startOfWeek);
                    date.setDate(startOfWeek.getDate() + i);
                    const isToday = i === currentDay;
                    return (
                        <div key={i} className={`flex flex-col items-center justify-center w-5 sm:w-6 h-7 sm:h-8 rounded-lg ${isToday ? 'bg-white text-indigo-900 shadow-sm scale-105' : 'text-white/70'}`}>
                            <span className="text-[7px] font-bold">{d}</span>
                            <span className="text-[9px] sm:text-[10px] font-bold">{date.getDate()}</span>
                        </div>
                    )
                })}
            </div>
        );
    }

    return (
        <div className={`rounded-[24px] p-5 shadow-xl border border-gray-100 flex flex-col justify-between relative overflow-hidden transition-all duration-1000 group ${isEvening ? 'bg-slate-900 text-white' : 'bg-blue-400 text-white'}`}>
            {/* Background Animations */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                {isEvening ? (
                    // Night / Sunset Theme
                    <>
                        <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A] via-[#312E81] to-[#4338CA]"></div>
                        <div className="absolute top-8 left-12 w-0.5 h-0.5 bg-white rounded-full animate-pulse"></div>
                        <div className="absolute top-16 right-24 w-1 h-1 bg-white rounded-full animate-pulse delay-75"></div>
                        <div className="absolute top-6 right-6 w-14 h-14 rounded-full bg-yellow-100 shadow-[0_0_20px_rgba(255,255,255,0.3)] animate-pulse"></div>
                        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-orange-500/40 via-purple-500/20 to-transparent"></div>
                    </>
                ) : (
                    // Day / Sunrise Theme
                    <>
                        <div className="absolute inset-0 bg-gradient-to-b from-[#60A5FA] via-[#93C5FD] to-[#FFEDD5]"></div>
                        <div className="absolute top-8 right-8 w-16 h-16 bg-yellow-300 rounded-full shadow-[0_0_40px_rgba(253,224,71,0.8)] animate-[pulse_3s_ease-in-out_infinite]"></div>
                        <div className="absolute top-28 right-20 w-32 h-10 bg-white/20 rounded-full blur-md"></div>
                        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-orange-300 via-yellow-100/50 to-transparent"></div>
                    </>
                )}
            </div>

            {/* Content */}
            <div className="relative z-10 flex flex-col h-full justify-between gap-2">
                <div>
                    <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                            <div className={`p-1.5 rounded-lg backdrop-blur-md ${isEvening ? 'bg-indigo-900/50 text-indigo-200' : 'bg-white/20 text-white'}`}>
                            <Clock size={16} />
                            </div>
                            <div>
                                <h3 className="text-xs font-bold opacity-90 leading-tight">Time Tracker</h3>
                                <div className={`px-1.5 py-0.5 mt-0.5 rounded text-[9px] font-bold uppercase border w-fit backdrop-blur-md ${isCheckedIn ? 'bg-green-500/20 text-green-100 border-green-400/30' : 'bg-white/10 text-white border-white/20'}`}>
                                    {isCheckedIn ? 'Online' : 'Offline'}
                                </div>
                            </div>
                        </div>
                    </div>
                    {renderWeekCalendar()}
                </div>
                
                <div className="flex-1 flex flex-col items-center justify-center my-1">
                    <div className={`font-mono font-bold tracking-tighter drop-shadow-md ${isCheckedIn ? 'text-3xl' : 'text-4xl'}`}>
                        {sessionDisplay}
                    </div>
                    <div className="text-[10px] font-bold opacity-75 mt-0.5 tracking-widest uppercase flex items-center gap-1">
                        {isEvening ? <Moon size={10} /> : <Sun size={10} />}
                        {isCheckedIn ? 'Session Duration' : (isEvening ? 'Good Evening' : 'Good Morning')}
                    </div>
                </div>

                <button 
                    onClick={(e) => { e.stopPropagation(); onToggleCheckIn(); }}
                    className={`group w-full py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 backdrop-blur-sm ${
                        isCheckedIn 
                        ? 'bg-red-500/90 hover:bg-red-600 text-white shadow-red-900/20' 
                        : isEvening 
                            ? 'bg-white text-indigo-900 hover:bg-indigo-50 shadow-indigo-900/20' 
                            : 'bg-white text-blue-500 hover:bg-blue-50 shadow-blue-900/10'
                    }`}
                >
                    {isCheckedIn ? <LogOut size={14} /> : <LogIn size={14} />}
                    {isCheckedIn ? 'Clock Out' : 'Clock In'}
                </button>
            </div>
        </div>
    );
};

type DashboardContext = 'org' | 'team' | 'self';

// --- SELF DASHBOARD (Shared for Leadership & Manager) ---
const SelfDashboardView = ({ currentUser, tasks, leaves = [], onNavigate, onTaskClick, isCheckedIn, currentSessionStartTime, onToggleCheckIn }: {
  currentUser: User; tasks: Task[]; leaves?: LeaveRequest[];
  onNavigate: (tab: string) => void; onTaskClick?: (t: Task) => void;
  isCheckedIn: boolean; currentSessionStartTime: number | null; onToggleCheckIn: () => void;
}) => {
  const myTasks = tasks.filter(t => t.assignee?.id === currentUser.id);
  const todoCount = myTasks.filter(t => t.status === Status.TODO).length;
  const inProgressCount = myTasks.filter(t => t.status === Status.IN_PROGRESS).length;
  const doneCount = myTasks.filter(t => t.status === Status.DONE).length;
  const myLeaves = leaves.filter(l => l.userId === currentUser.id);
  const pendingLeaves = myLeaves.filter(l => l.status === 'Pending').length;
  const approvedThisMonth = myLeaves.filter(l => l.status === 'Approved' && new Date(l.startDate).getMonth() === new Date().getMonth()).length;
  const upcomingTasks = myTasks.filter(t => t.status !== Status.DONE).sort((a, b) => new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime()).slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      <header>
        <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-2 inline-block">My Workspace</span>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">{getGreeting()}, {currentUser.name.split(' ')[0]}</h1>
        <p className="text-gray-500 mt-1 text-sm md:text-base">{currentUser.designation || currentUser.role} · {currentUser.department}</p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div onClick={() => onNavigate('projects')} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm cursor-pointer hover:border-indigo-200 hover:shadow-md transition-all">
          <p className="text-xs font-bold text-gray-500 uppercase mb-1">My Tasks</p>
          <p className="text-2xl font-bold text-gray-900">{todoCount + inProgressCount}</p>
          <p className="text-xs text-gray-500 mt-1">{doneCount} done</p>
        </div>
        <div onClick={() => onNavigate('attendance')} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm cursor-pointer hover:border-indigo-200 hover:shadow-md transition-all">
          <p className="text-xs font-bold text-gray-500 uppercase mb-1">Status</p>
          <p className={`text-lg font-bold ${isCheckedIn ? 'text-green-600' : 'text-gray-500'}`}>{isCheckedIn ? 'Checked In' : 'Offline'}</p>
          <p className="text-xs text-gray-500 mt-1">Attendance</p>
        </div>
        <div onClick={() => onNavigate('attendance')} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm cursor-pointer hover:border-indigo-200 hover:shadow-md transition-all">
          <p className="text-xs font-bold text-gray-500 uppercase mb-1">Leave</p>
          <p className="text-2xl font-bold text-gray-900">{pendingLeaves > 0 ? `${pendingLeaves} pending` : '—'}</p>
          <p className="text-xs text-gray-500 mt-1">{approvedThisMonth} approved this month</p>
        </div>
        <div onClick={() => onNavigate('chat')} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm cursor-pointer hover:border-indigo-200 hover:shadow-md transition-all flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600"><MessageCircle size={20} /></div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase">Quick</p>
            <p className="text-sm font-bold text-gray-900">Team Sync</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900">My Tasks</h2>
              <button onClick={() => onNavigate('projects')} className="text-sm font-bold text-indigo-600 hover:text-indigo-700">View all →</button>
            </div>
            {upcomingTasks.length > 0 ? (
              <div className="space-y-2">
                {upcomingTasks.map(t => (
                  <div key={t.id} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick?.(t); }} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:bg-indigo-50/50 hover:border-indigo-100 cursor-pointer transition-all group">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 truncate group-hover:text-indigo-700">{t.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${t.priority === Priority.CRITICAL ? 'bg-red-100 text-red-700' : t.priority === Priority.HIGH ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-600'}`}>{t.priority}</span>
                        <span className="text-xs text-gray-500">{t.dueDate || '—'}</span>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-gray-400 shrink-0">{t.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center">
                <CheckCircle2 size={40} className="mx-auto text-green-400 mb-2" />
                <p className="text-gray-500 font-medium">All caught up!</p>
                <p className="text-sm text-gray-400 mt-1">No active tasks assigned to you.</p>
                <button onClick={() => onNavigate('projects')} className="mt-3 text-sm font-bold text-indigo-600 hover:text-indigo-700">Browse projects</button>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-6">
          <TimeTrackerWidget isCheckedIn={isCheckedIn} currentSessionStartTime={currentSessionStartTime} onToggleCheckIn={onToggleCheckIn} />
          <Scratchpad />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button onClick={() => onNavigate('projects')} className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors">Projects</button>
        <button onClick={() => onNavigate('attendance')} className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors">Attendance</button>
        <button onClick={() => onNavigate('chat')} className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors">Team Sync</button>
        <button onClick={() => onNavigate('calendar')} className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors">Calendar</button>
      </div>
    </div>
  );
};

// --- LEADERSHIP DASHBOARD (Command Center) ---
const LeadershipDashboard = ({ tasks, currentUser, users = [], projects = [], auditLogs = [], leaves = [], tags = [], onNavigate, onNavigateToProjectsWithPriority, onTaskClick, isCheckedIn, currentSessionStartTime, onToggleCheckIn, onLeaveApprove, onLeaveReject, onRefreshLeaves }: DashboardProps) => {
    const [context, setContext] = useState<DashboardContext>('org');
    const depts = useMemo(() => ['All', ...[...new Set(users.map(u => u.department).filter(Boolean))].sort()], [users]);
    const [selectedDept, setSelectedDept] = useState('All');
    const filteredUsers = useMemo(() => selectedDept === 'All' ? users : users.filter(u => u.department === selectedDept), [users, selectedDept]);
    const filteredTasks = useMemo(() => selectedDept === 'All' ? tasks : tasks.filter(t => t.assignee?.department === selectedDept || t.department === selectedDept), [tasks, selectedDept]);
    const totalUsers = filteredUsers.length;
    const totalTasks = filteredTasks.length;
    const criticalTasks = filteredTasks.filter(t => t.priority === Priority.CRITICAL).length;
    const overdueTasks = filteredTasks.filter(t => t.status !== Status.DONE && t.dueDate && new Date(t.dueDate) < new Date()).length;
    const projectCount = projects.length;
    const projectsWithCritical = new Set(filteredTasks.filter(t => t.priority === Priority.CRITICAL && t.status !== Status.DONE).map(t => t.projectId).filter(Boolean));
    const atRiskCount = projectsWithCritical.size;
    const onTrackCount = Math.max(0, projectCount - atRiskCount);
    const presentToday = filteredUsers.filter(u => u.status === 'online' || u.status === 'away').length;
    const attendancePct = filteredUsers.length > 0 ? Math.round((presentToday / filteredUsers.length) * 100) : 0;

    const deptData = useMemo(() => {
        const deptMap: Record<string, { active: number, completed: number }> = {};
        filteredTasks.forEach(t => {
            const dept = t.assignee?.department || t.department || 'Unassigned';
            if (!deptMap[dept]) deptMap[dept] = { active: 0, completed: 0 };
            if (t.status === Status.DONE) deptMap[dept].completed++;
            else deptMap[dept].active++;
        });
        return Object.keys(deptMap).map(key => ({
            name: key,
            active: deptMap[key].active,
            completed: deptMap[key].completed
        }));
    }, [filteredTasks]);

    const recentAudit = (auditLogs || []).slice(-5).reverse();
    const pendingLeavesOrg = selectedDept === 'All' ? (leaves || []).filter(l => l.status === 'Pending') : (leaves || []).filter(l => l.status === 'Pending' && users.find(u => u.id === l.userId)?.department === selectedDept);

    const heatmapData = useMemo(() => {
        const deptSet = new Set<string>();
        filteredTasks.forEach(t => { const d = t.assignee?.department || t.department || 'Unassigned'; if (d) deptSet.add(d); });
        const depts = [...deptSet].sort();
        return depts.map(dept => {
            const row: Record<string, string | number> = { dept };
            projects.forEach(p => {
                const count = filteredTasks.filter(t =>
                    (t.assignee?.department === dept || t.department === dept) &&
                    t.projectId === p.id &&
                    (t.priority === Priority.CRITICAL || (t.status !== Status.DONE && t.dueDate && new Date(t.dueDate) < new Date()))
                ).length;
                row[p.id] = count;
            });
            return row;
        });
    }, [filteredTasks, projects]);

    const orgHealthScore = useMemo(() => {
        const maxScore = 100;
        let score = maxScore;
        const criticalPenalty = Math.min(20, criticalTasks * 2);
        const overduePenalty = Math.min(25, overdueTasks * 1.5);
        const atRiskPenalty = Math.min(15, atRiskCount * 3);
        const attendancePenalty = attendancePct < 70 ? 15 : attendancePct < 85 ? 5 : 0;
        score = Math.max(0, score - criticalPenalty - overduePenalty - atRiskPenalty - attendancePenalty);
        return Math.round(score);
    }, [criticalTasks, overdueTasks, atRiskCount, attendancePct]);

    const burndownData = useMemo(() => {
        const weeks = 8;
        const now = new Date();
        let cumulativeDone = 0;
        return Array.from({ length: weeks }, (_, i) => {
            const d = new Date(now);
            d.setDate(d.getDate() - (weeks - 1 - i) * 7);
            const weekStart = new Date(d);
            weekStart.setHours(0, 0, 0, 0);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekEnd.getDate() + 7);
            const completed = filteredTasks.filter(t => {
                if (t.status !== Status.DONE) return false;
                const doneDate = (t as any).updatedAt || t.dueDate;
                if (!doneDate) return false;
                const dt = new Date(doneDate);
                return dt >= weekStart && dt < weekEnd;
            }).length;
            cumulativeDone += completed;
            const remaining = filteredTasks.filter(t => t.status !== Status.DONE).length;
            const ideal = Math.max(0, totalTasks - (i + 1) * (totalTasks / weeks));
            return {
                week: weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
                remaining: Math.max(0, totalTasks - cumulativeDone),
                ideal: Math.round(ideal),
            };
        });
    }, [filteredTasks, totalTasks]);

    const contextTabs = [
        { key: 'org' as const, label: 'Organization' },
        { key: 'self' as const, label: 'Self' },
    ];

    if (context === 'self') {
        return (
            <div className="space-y-6 animate-fade-in">
                <div className="flex gap-2 mb-4">
                    {contextTabs.map(t => (
                        <button key={t.key} onClick={() => setContext(t.key)}
                            className={`px-4 py-2 rounded-xl text-sm font-bold ${context === t.key ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                            {t.label}
                        </button>
                    ))}
                </div>
                <SelfDashboardView currentUser={currentUser} tasks={tasks} leaves={leaves} onNavigate={onNavigate} onTaskClick={onTaskClick} isCheckedIn={isCheckedIn} currentSessionStartTime={currentSessionStartTime} onToggleCheckIn={onToggleCheckIn} />
            </div>
        );
    }

    return (
        <div className="space-y-6 md:space-y-8 animate-fade-in">
            <div className="flex gap-2 flex-wrap items-center">
                {contextTabs.map(t => (
                    <button key={t.key} onClick={() => setContext(t.key)}
                        className={`px-4 py-2 rounded-xl text-sm font-bold ${context === t.key ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                        {t.label}
                    </button>
                ))}
                {depts.length > 1 && (
                    <select value={selectedDept} onChange={e => setSelectedDept(e.target.value)} className="ml-2 px-3 py-2 rounded-xl text-sm font-bold border border-gray-200 bg-white text-gray-700">
                        {depts.map(d => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
                    </select>
                )}
            </div>
            <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-[28px] p-6 md:p-8 text-white shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <span className="bg-white/20 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">Command Center</span>
                        <h1 className="text-2xl md:text-4xl font-bold mt-3 tracking-tight">
                            {atRiskCount} Projects at Risk, {onTrackCount} On Track
                        </h1>
                    </div>
                    <div className="flex flex-col items-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Org Health</span>
                        <div className={`text-4xl font-bold mt-1 ${orgHealthScore >= 80 ? 'text-green-300' : orgHealthScore >= 60 ? 'text-amber-200' : 'text-red-200'}`}>{orgHealthScore}</div>
                        <span className="text-xs opacity-75">/ 100</span>
                    </div>
                </div>
                <p className="text-indigo-100 mt-2 text-sm md:text-base">
                    {attendancePct}% workforce present today · {criticalTasks} critical tasks · {overdueTasks} overdue. {atRiskCount > 0 ? 'Review at-risk projects.' : 'All projects on track.'}
                </p>
                <div className="flex flex-wrap gap-4 mt-6">
                    <button onClick={() => onNavigate('projects')} className="bg-white text-indigo-600 px-4 py-2 rounded-xl font-bold text-sm hover:bg-indigo-50 transition-colors">
                        View All Projects
                    </button>
                    <button onClick={() => onNavigate('reports')} className="bg-white/20 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-white/30 transition-colors">
                        Executive Report
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
                <StatCard title="Total Staff" value={totalUsers} icon={Users} color="text-indigo-600" bg="bg-indigo-50" trend="Directory" onClick={() => onNavigate('directory')} />
                <StatCard title="Workforce Today" value={`${attendancePct}%`} icon={Activity} color="text-green-600" bg="bg-green-50" trend="Attendance" onClick={() => onNavigate('attendance')} />
                <StatCard title="Active Tasks" value={totalTasks} icon={Briefcase} color="text-blue-600" bg="bg-blue-50" trend="Across projects" onClick={() => onNavigate('projects')} />
                <StatCard title="Critical Flags" value={criticalTasks} icon={AlertTriangle} color="text-red-600" bg="bg-red-50" trend="Requires Action" trendColor="text-red-600 bg-red-50" onClick={() => onNavigateToProjectsWithPriority ? onNavigateToProjectsWithPriority(Priority.CRITICAL) : onNavigate('projects')} />
                <StatCard title="Overdue" value={overdueTasks} icon={Clock} color="text-amber-600" bg="bg-amber-50" trend="SLA" trendColor="text-amber-600 bg-amber-50" onClick={() => onNavigate('projects')} />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {deptData.map(d => (
                    <div key={d.name} onClick={() => onNavigate('projects')}
                        className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm cursor-pointer hover:border-indigo-200 hover:shadow-md transition-all">
                        <p className="text-xs font-bold text-gray-500 uppercase mb-1">{d.name}</p>
                        <p className="text-2xl font-bold text-gray-900">{d.active + d.completed}</p>
                        <p className="text-xs text-gray-500 mt-1">{d.active} active · {d.completed} done</p>
                    </div>
                ))}
            </div>

            {heatmapData.length > 0 && projects.length > 0 && (
                <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
                    <h2 className="text-lg font-bold text-gray-900 mb-4">Critical Issues Heatmap</h2>
                    <p className="text-sm text-gray-500 mb-4">Dept × Project — critical and overdue counts</p>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                            <thead>
                                <tr>
                                    <th className="text-left p-2 font-bold text-gray-600 border-b">Dept</th>
                                    {projects.slice(0, 8).map(p => (
                                        <th key={p.id} className="p-2 font-bold text-gray-600 border-b text-center max-w-[100px] truncate" title={p.name}>{p.name}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {heatmapData.map((row, i) => (
                                    <tr key={i} className="border-b border-gray-100 last:border-0">
                                        <td className="p-2 font-medium text-gray-700">{row.dept}</td>
                                        {projects.slice(0, 8).map(p => (
                                            <td key={p.id} className="p-2 text-center">
                                                <span className={`inline-block px-2 py-1 rounded font-bold text-xs ${
                                                    (row[p.id] || 0) >= 3 ? 'bg-red-100 text-red-700' :
                                                    (row[p.id] || 0) >= 1 ? 'bg-amber-100 text-amber-700' :
                                                    'bg-gray-50 text-gray-500'
                                                }`}>{row[p.id] || 0}</span>
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                <div className="lg:col-span-2 bg-white rounded-[32px] p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-lg md:text-xl font-bold text-gray-900">Department Performance</h2>
                        <button onClick={() => onNavigate('projects')} className="text-sm font-bold text-indigo-600 hover:text-indigo-700">View by project</button>
                    </div>
                    <div className="h-64 md:h-80 min-h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
                            <BarChart data={deptData} barSize={32}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={COLORS.grid} />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} />
                                <Tooltip cursor={{fill: '#F3F4F6'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} />
                                <Legend verticalAlign="top" height={36} iconType="circle" />
                                <Bar dataKey="active" name="Active Tasks" fill={COLORS.primary} radius={[4, 4, 0, 0]} stackId="a" />
                                <Bar dataKey="completed" name="Completed" fill={COLORS.success} radius={[4, 4, 0, 0]} stackId="a" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
                        <h2 className="text-lg font-bold text-gray-900 mb-4">Org Burndown</h2>
                        <div className="h-40 min-h-[120px] w-full">
                            <ResponsiveContainer width="100%" height="100%" minWidth={150} minHeight={120}>
                                <AreaChart data={burndownData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} />
                                    <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#6B7280' }} />
                                    <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} />
                                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                    <Area type="monotone" dataKey="ideal" stroke="#E5E7EB" fill="#F3F4F6" strokeWidth={2} name="Ideal" />
                                    <Area type="monotone" dataKey="remaining" stroke={COLORS.primary} fill={COLORS.primary} fillOpacity={0.3} strokeWidth={2} name="Remaining" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-gray-900">Activity Feed</h2>
                            <button onClick={() => onNavigate('reports')} className="text-xs font-bold text-indigo-600 hover:text-indigo-700">View report</button>
                        </div>
                        <div className="space-y-3 max-h-48 overflow-y-auto">
                            {recentAudit.length > 0 ? recentAudit.map(log => (
                                <div key={log.id} className="text-sm border-b border-gray-50 pb-2 last:border-0">
                                    <p className="font-medium text-gray-900 truncate">{log.action}</p>
                                    <p className="text-xs text-gray-500">{log.details} · {log.timestamp}</p>
                                </div>
                            )) : (
                                <p className="text-sm text-gray-500">No recent activity.</p>
                            )}
                        </div>
                    </div>
                    {pendingLeavesOrg.length > 0 && onLeaveApprove && onLeaveReject && (
                    <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-gray-900">Pending Leaves</h2>
                            <span className="bg-amber-100 text-amber-700 px-2.5 py-1 rounded-lg text-xs font-bold">{pendingLeavesOrg.length}</span>
                        </div>
                        <div className="space-y-2 max-h-32 overflow-y-auto">
                            {pendingLeavesOrg.slice(0, 5).map(l => (
                                <div key={l.id} className="flex justify-between items-center p-2 rounded-lg bg-gray-50">
                                    <span className="text-sm truncate">{l.type} · {(l.user as any)?.name || 'Unknown'} ({l.startDate}–{l.endDate})</span>
                                    <div className="flex gap-1 shrink-0">
                                        <button onClick={() => onLeaveApprove(l).then(() => onRefreshLeaves?.())} className="px-2 py-1 text-xs font-bold text-green-600 bg-green-50 rounded-lg hover:bg-green-100">Approve</button>
                                        <button onClick={() => { const r = prompt('Rejection reason:'); if (r) onLeaveReject(l, r).then(() => onRefreshLeaves?.()); }} className="px-2 py-1 text-xs font-bold text-red-600 bg-red-50 rounded-lg hover:bg-red-100">Reject</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <button onClick={() => onNavigate('reports')} className="mt-3 text-xs font-bold text-indigo-600 hover:text-indigo-700">View all →</button>
                    </div>
                    )}
                    <TimeTrackerWidget isCheckedIn={isCheckedIn} currentSessionStartTime={currentSessionStartTime} onToggleCheckIn={onToggleCheckIn} />
                </div>
            </div>
        </div>
    );
};

// --- SUPER ADMIN / ADMIN (fallback) ---
const AdminDashboard = LeadershipDashboard;

// --- MANAGER VIEW ---
const ManagerDashboard = ({ tasks, currentUser, users = [], leaves = [], onNavigate, onTaskClick, onUpdateTask, isCheckedIn, currentSessionStartTime, onToggleCheckIn, onLeaveApprove, onLeaveReject, onBulkLeaveApprove, onRefreshLeaves }: DashboardProps) => {
    const directReports = useMemo(() =>
        users.filter(u => (u as any).reporting_to_user?.id === currentUser.id || (u as any).reportingTo?.id === currentUser.id),
        [users, currentUser.id]
    );
    const deptTasks = tasks.filter(t =>
        t.department === currentUser.department ||
        t.assignee?.department === currentUser.department ||
        directReports.some(dr => t.assignee?.id === dr.id)
    );
    const pendingReviews = deptTasks.filter(t => t.status === Status.REVIEW);
    const criticalBlockers = deptTasks.filter(t => t.priority === Priority.CRITICAL && t.status !== Status.DONE);
    const pendingLeaves = (leaves || []).filter(l => l.status === 'Pending' && directReports.some(dr => l.userId === dr.id));
    const teamPresentToday = directReports.filter(u => u.status === 'online' || u.status === 'away').length;

    const teamWorkload = useMemo(() => {
        const workload: Record<string, number> = {};
        deptTasks.forEach(t => {
            if (t.status !== Status.DONE && t.assignee) {
                workload[t.assignee.name] = (workload[t.assignee.name] || 0) + 1;
            }
        });
        return Object.keys(workload).map(name => ({ name, tasks: workload[name] }));
    }, [deptTasks]);

    const [context, setContext] = useState<DashboardContext>('team');
    const [rejectingLeave, setRejectingLeave] = useState<LeaveRequest | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [leaveActionLoading, setLeaveActionLoading] = useState<string | null>(null);
    const [selectedLeaveIds, setSelectedLeaveIds] = useState<Set<string>>(new Set());
    const toggleLeaveSelection = (id: string) => setSelectedLeaveIds(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    const approvalItems = [
        ...pendingReviews.slice(0, 5).map(t => ({ type: 'task' as const, id: t.id, title: t.title, meta: t.assignee?.name, leave: null as LeaveRequest | null })),
        ...pendingLeaves.slice(0, 5).map(l => {
            const u = l.user || users.find(u => u.id === l.userId);
            return { type: 'leave' as const, id: l.id, title: `${l.type} Leave (${l.startDate}–${l.endDate})`, meta: u?.name, leave: l };
        }),
    ];

    return (
      <div className="space-y-6 md:space-y-8 animate-fade-in">
          <div className="flex gap-2 flex-wrap">
              <button onClick={() => setContext('team')} className={`px-4 py-2 rounded-xl text-sm font-bold ${context === 'team' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>My Team</button>
              <button onClick={() => setContext('self')} className={`px-4 py-2 rounded-xl text-sm font-bold ${context === 'self' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Self</button>
          </div>
          {context === 'self' && (
              <SelfDashboardView currentUser={currentUser} tasks={tasks} leaves={leaves} onNavigate={onNavigate} onTaskClick={onTaskClick} isCheckedIn={isCheckedIn} currentSessionStartTime={currentSessionStartTime} onToggleCheckIn={onToggleCheckIn} />
          )}
          {context === 'team' && <>
          <SectionHeader 
              badge={currentUser.role === UserRole.TEAM_LEAD ? "Team Lead Dashboard" : "Management Dashboard"}
              title={`${currentUser.department} Overview`}
              subtitle={`Overview of ${currentUser.department} performance and deliverables.`}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              <StatCard 
                  title="Sprint Velocity" 
                  value="24 pts" 
                  icon={Zap} 
                  color="text-yellow-600" 
                  bg="bg-yellow-50" 
                  trend="On Track" 
                  onClick={() => onNavigate('projects')}
              />
              <StatCard 
                  title="Pending Reviews" 
                  value={pendingReviews.length} 
                  icon={AlertCircle} 
                  color="text-indigo-600" 
                  bg="bg-indigo-50" 
                  subtitle="Requires Approval" 
                  onClick={() => onNavigate('projects')}
              />
              <StatCard 
                  title="Team Today" 
                  value={`${teamPresentToday}/${directReports.length}`} 
                  icon={UserCheck} 
                  color="text-green-600" 
                  bg="bg-green-50" 
                  subtitle="Present" 
                  onClick={() => onNavigate('attendance')}
              />
              <StatCard 
                  title="Pending Leaves" 
                  value={pendingLeaves.length} 
                  icon={Calendar} 
                  color="text-amber-600" 
                  bg="bg-amber-50" 
                  subtitle="Awaiting approval" 
                  onClick={() => onNavigate('reports')}
              />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
              <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-sm border border-gray-100">
                      <div className="flex justify-between items-center mb-4">
                          <h2 className="text-lg md:text-xl font-bold text-gray-900">Team Roster (Today)</h2>
                          <button onClick={() => onNavigate('directory')} className="text-sm font-bold text-indigo-600 hover:text-indigo-700">View Directory</button>
                      </div>
                      <div className="flex flex-wrap gap-3">
                          {directReports.length > 0 ? directReports.map(m => (
                              <div key={m.id} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-100 bg-gray-50/50">
                                  <img src={m.avatar} alt="" className="w-8 h-8 rounded-lg object-cover" />
                                  <div>
                                      <p className="text-sm font-bold text-gray-900">{m.name.split(' ')[0]}</p>
                                      <p className={`text-[10px] font-bold ${m.status === 'online' ? 'text-green-600' : m.status === 'away' ? 'text-amber-600' : 'text-gray-400'}`}>
                                          {m.status === 'online' ? 'Present' : m.status === 'away' ? 'Away' : 'Offline'}
                                      </p>
                                  </div>
                              </div>
                          )) : (
                              <p className="text-sm text-gray-500">No direct reports. Tasks filtered by department.</p>
                          )}
                      </div>
                  </div>
                  <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-sm border border-gray-100">
                  <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-6">Team Workload</h2>
                  <div className="h-64 md:h-80 min-h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
                          <BarChart data={teamWorkload} layout="vertical" margin={{ left: 0, right: 30 }}>
                              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke={COLORS.grid} />
                              <XAxis type="number" hide />
                              <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 11, fill: '#374151', fontWeight: 600}} axisLine={false} tickLine={false} />
                              <Tooltip cursor={{fill: '#F9FAFB'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                              <Bar dataKey="tasks" fill={COLORS.primary} radius={[0, 4, 4, 0]} barSize={24} name="Active Tasks" />
                          </BarChart>
                      </ResponsiveContainer>
                  </div>
              </div>

              <div className="space-y-6">
                  <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
                      <div className="flex justify-between items-center mb-4">
                          <h2 className="text-lg font-bold text-gray-900">Approval Queue</h2>
                          <span className="bg-amber-100 text-amber-700 px-2.5 py-1 rounded-lg text-xs font-bold">{approvalItems.length}</span>
                      </div>
                      {selectedLeaveIds.size > 0 && onBulkLeaveApprove && (
                          <div className="mb-3 flex gap-2">
                              <button onClick={async () => { setLeaveActionLoading('bulk'); try { await onBulkLeaveApprove(Array.from(selectedLeaveIds)); setSelectedLeaveIds(new Set()); onRefreshLeaves?.(); } catch (_) {} setLeaveActionLoading(null); }} disabled={!!leaveActionLoading} className="px-3 py-1.5 text-xs font-bold text-green-600 bg-green-50 rounded-lg hover:bg-green-100">Bulk Approve ({selectedLeaveIds.size})</button>
                              <button onClick={() => setSelectedLeaveIds(new Set())} className="px-3 py-1.5 text-xs font-bold text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200">Clear</button>
                          </div>
                      )}
                      {approvalItems.length > 0 ? (
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                              {approvalItems.map((item) => (
                                  <div key={`${item.type}-${item.id}`}
                                      className="flex justify-between items-center gap-2 p-2 rounded-lg bg-gray-50 hover:bg-indigo-50/50 group">
                                      {item.type === 'leave' && item.leave && onLeaveApprove && (
                                          <input type="checkbox" checked={selectedLeaveIds.has(item.id)} onChange={() => toggleLeaveSelection(item.id)} className="shrink-0" onClick={e => e.stopPropagation()} />
                                      )}
                                      <div onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (item.type === 'task') { const t = tasks.find(t => t.id === item.id); if (t) onTaskClick(t); } else onNavigate('reports'); }} className="flex-1 min-w-0 cursor-pointer">
                                          <span className="text-sm font-medium truncate block">{item.title}</span>
                                          <span className="text-xs text-gray-500">{item.meta}</span>
                                      </div>
                                      {item.type === 'task' && onUpdateTask && (
                                          <select value={tasks.find(t => t.id === item.id)?.assignee?.id ?? ''} onChange={e => { const uid = e.target.value; onUpdateTask(item.id, { assignee: uid ? users.find(u => u.id === uid) ?? undefined : undefined }); }} onClick={e => e.stopPropagation()} className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white shrink-0">
                                              <option value="">Quick assign</option>
                                              {[currentUser, ...directReports].map(u => <option key={u.id} value={u.id}>{u.name.split(' ')[0]}</option>)}
                                          </select>
                                      )}
                                      {item.type === 'leave' && item.leave && onLeaveApprove && onLeaveReject && (
                                          <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                              <button
                                                  onClick={() => { setLeaveActionLoading(item.id); onLeaveApprove(item.leave!).then(() => { setLeaveActionLoading(null); onRefreshLeaves?.(); }).catch(() => setLeaveActionLoading(null)); }}
                                                  disabled={!!leaveActionLoading}
                                                  className="px-2 py-1 text-xs font-bold text-green-600 bg-green-50 rounded-lg hover:bg-green-100 disabled:opacity-50"
                                              >Approve</button>
                                              <button
                                                  onClick={() => setRejectingLeave(item.leave)}
                                                  disabled={!!leaveActionLoading}
                                                  className="px-2 py-1 text-xs font-bold text-red-600 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50"
                                              >Reject</button>
                                          </div>
                                      )}
                                  </div>
                              ))}
                          </div>
                      ) : (
                          <p className="text-sm text-gray-500">No pending approvals</p>
                      )}
                      <button onClick={() => onNavigate('reports')} className="mt-3 text-xs font-bold text-indigo-600 hover:text-indigo-700">View all →</button>
                  </div>
                  {rejectingLeave && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setRejectingLeave(null)}>
                          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl" onClick={e => e.stopPropagation()}>
                              <h3 className="font-bold text-gray-900 mb-2">Reject Leave</h3>
                              <p className="text-sm text-gray-500 mb-4">{rejectingLeave.type} Leave by {rejectingLeave.user?.name || 'Unknown'} ({rejectingLeave.startDate}–{rejectingLeave.endDate})</p>
                              <label className="block text-xs font-bold text-gray-500 mb-2">Reason (required)</label>
                              <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Provide reason for rejection..."
                                  className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none h-24" />
                              <div className="flex gap-2 mt-4">
                                  <button onClick={() => { setRejectingLeave(null); setRejectReason(''); }} className="flex-1 py-2 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200">Cancel</button>
                                  <button onClick={() => {
                                      if (!rejectReason.trim()) return;
                                      setLeaveActionLoading(rejectingLeave.id);
                                      onLeaveReject!(rejectingLeave, rejectReason).then(() => { setRejectingLeave(null); setRejectReason(''); setLeaveActionLoading(null); onRefreshLeaves?.(); }).catch(() => setLeaveActionLoading(null));
                                  }} disabled={!rejectReason.trim() || !!leaveActionLoading}
                                      className="flex-1 py-2 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50">Reject</button>
                              </div>
                          </div>
                      </div>
                  )}
                  <TimeTrackerWidget 
                      isCheckedIn={isCheckedIn}
                      currentSessionStartTime={currentSessionStartTime}
                      onToggleCheckIn={onToggleCheckIn}
                  />

                  <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-sm border border-gray-100 flex flex-col h-auto">
                      <div className="flex justify-between items-center mb-6">
                          <h2 className="text-lg md:text-xl font-bold text-gray-900">Blockers</h2>
                          <span className="bg-red-100 text-red-600 px-2.5 py-1 rounded-lg text-xs font-bold">{criticalBlockers.length}</span>
                      </div>
                      
                      {criticalBlockers.length > 0 ? (
                          <div className="flex-1 overflow-y-auto pr-2 space-y-3 max-h-[300px]">
                              {criticalBlockers.map(task => (
                                  <div key={task.id} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick(task); }} className="p-4 border border-red-100 bg-red-50/30 rounded-2xl hover:bg-red-50 transition-colors cursor-pointer group">
                                      <div className="flex justify-between items-start mb-2">
                                          <h4 className="font-bold text-gray-900 text-sm group-hover:text-red-700 transition-colors line-clamp-1">{task.title}</h4>
                                          <span className="text-[10px] font-mono bg-white border border-red-100 text-red-500 px-1.5 py-0.5 rounded whitespace-nowrap">{task.dueDate}</span>
                                      </div>
                                      <div className="flex items-center justify-between gap-2">
                                          <div className="flex items-center gap-2">
                                              <img src={task.assignee?.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(task.assignee?.name || 'U')} className="w-5 h-5 rounded-full border border-white shadow-sm" alt="assignee" />
                                              <span className="text-xs text-gray-500 font-medium">{task.assignee?.name?.split(' ')[0] || 'Unassigned'}</span>
                                          </div>
                                          {onUpdateTask && (
                                              <select value={task.assignee?.id ?? ''} onChange={e => { e.stopPropagation(); const uid = e.target.value; onUpdateTask(task.id, { assignee: uid ? users.find(u => u.id === uid) ?? undefined : undefined }); }} onClick={e => e.stopPropagation()} className="text-[10px] border border-red-200 rounded-lg px-2 py-1 bg-white shrink-0">
                                                  <option value="">Assign</option>
                                                  {[currentUser, ...directReports].map(u => <option key={u.id} value={u.id}>{u.name.split(' ')[0]}</option>)}
                                              </select>
                                          )}
                                      </div>
                                  </div>
                              ))}
                          </div>
                      ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 py-8">
                              <ShieldCheck size={48} className="mb-4 text-green-500 opacity-50" />
                              <p className="text-sm font-medium">All systems go. No critical issues.</p>
                          </div>
                      )}
                  </div>
              </div>
          </div>
          </div>
      </>}
      </div>
    );
};

// --- EMPLOYEE VIEW ---
const EmployeeDashboard = ({ tasks, currentUser, onNavigate, onTaskClick, isCheckedIn, currentSessionStartTime, onToggleCheckIn, tags, leaves = [] }: DashboardProps) => {
    const [employeeView, setEmployeeView] = useState<'overview' | 'week' | 'focus'>('overview');
    const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
    const myTasks = tasks.filter(t => t.assignee?.id === currentUser.id);
    const todoTasks = myTasks.filter(t => t.status === Status.TODO);
    const inProgressTasks = myTasks.filter(t => t.status === Status.IN_PROGRESS);
    const doneTasks = myTasks.filter(t => t.status === Status.DONE);
    const myLeaves = leaves.filter(l => l.userId === currentUser.id);
    const pendingLeaves = myLeaves.filter(l => l.status === 'Pending').length;
    const approvedThisMonth = myLeaves.filter(l => {
        if (l.status !== 'Approved') return false;
        const d = new Date(l.startDate);
        return d.getMonth() === new Date().getMonth() && d.getFullYear() === new Date().getFullYear();
    }).length;

    const upcomingDeadlines = myTasks
        .filter(t => t.status !== Status.DONE)
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
        .slice(0, 5);

    const productivityData = [
        { day: 'Mon', hours: 6.5 },
        { day: 'Tue', hours: 7.2 },
        { day: 'Wed', hours: 5.8 },
        { day: 'Thu', hours: 8.0 },
        { day: 'Fri', hours: 6.0 },
    ];

    const getTagColor = (name: string) => {
        const tagDef = tags.find(t => t.name === name);
        return tagDef ? { bg: tagDef.color + '20', text: tagDef.color, border: tagDef.color + '40' } : { bg: '#fff', text: '#9CA3AF', border: '#E5E7EB' };
    };

    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const getWeekDates = () => {
        const d = new Date();
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        return weekDays.map((_, i) => {
            const date = new Date(d);
            date.setDate(diff + i);
            return { label: weekDays[i], date: date.toISOString().slice(0, 10), key: weekDays[i] };
        });
    };
    const weekDates = getWeekDates();
    const tasksByDay = weekDates.map(w => ({
        ...w,
        tasks: myTasks.filter(t => t.dueDate && t.dueDate.startsWith(w.date) && t.status !== Status.DONE)
    }));
    const focusTask = focusTaskId ? myTasks.find(t => t.id === focusTaskId) : myTasks.filter(t => t.status !== Status.DONE)[0];

    if (employeeView === 'focus') {
        if (!focusTask) {
            return (
                <div className="space-y-6 animate-fade-in">
                    <button onClick={() => setEmployeeView('overview')} className="text-sm font-bold text-indigo-600 hover:text-indigo-700">← Back to Overview</button>
                    <div className="bg-white rounded-[32px] p-12 text-center">
                        <Target size={48} className="mx-auto mb-4 text-green-500" />
                        <h2 className="text-xl font-bold text-gray-900">All caught up!</h2>
                        <p className="text-gray-500 mt-2">No active tasks to focus on.</p>
                    </div>
                </div>
            );
        }
        return (
            <div className="space-y-6 animate-fade-in">
                <div className="flex justify-between items-center">
                    <button onClick={() => setEmployeeView('overview')} className="text-sm font-bold text-indigo-600 hover:text-indigo-700">← Back to Overview</button>
                    <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold">Focus Mode</span>
                </div>
                <div className="bg-white rounded-[32px] p-8 shadow-sm border border-gray-100">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">{focusTask.title}</h2>
                    <p className="text-sm text-gray-500 mb-4">{focusTask.dueDate} · {focusTask.priority}</p>
                    <p className="text-gray-600 text-sm mb-6">{focusTask.description || 'No description'}</p>
                    <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-500">Time logged: {(focusTask.timeSpent || 0) / 60}h</span>
                        <button type="button" onClick={(e) => { e.preventDefault(); onTaskClick(focusTask); }} className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700">Open Task</button>
                    </div>
                    <div className="mt-6 flex gap-2">
                        {myTasks.filter(t => t.status !== Status.DONE && t.id !== focusTask.id).slice(0, 4).map(t => (
                            <button key={t.id} onClick={() => setFocusTaskId(t.id)} className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium hover:bg-gray-50">{t.title.slice(0, 20)}…</button>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (employeeView === 'week') {
        return (
            <div className="space-y-6 animate-fade-in">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-gray-900">My Week</h1>
                    <button onClick={() => setEmployeeView('overview')} className="text-sm font-bold text-indigo-600 hover:text-indigo-700">← Overview</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    {tasksByDay.map(day => (
                        <div key={day.key} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                            <p className="text-xs font-bold text-gray-500 uppercase mb-2">{day.label}</p>
                            <p className="text-sm text-gray-400 mb-3">{day.date}</p>
                            <div className="space-y-2">
                                {day.tasks.length === 0 ? <p className="text-xs text-gray-400">No tasks</p> : day.tasks.map(t => (
                                    <div key={t.id} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick(t); }} className="p-2 rounded-lg bg-gray-50 hover:bg-indigo-50 cursor-pointer">
                                        <p className="text-sm font-medium truncate">{t.title}</p>
                                        <p className="text-[10px] text-gray-500">{t.status}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 md:space-y-8 animate-fade-in">
             <div className="flex gap-2 mb-4">
                <button onClick={() => setEmployeeView('overview')} className={`px-4 py-2 rounded-xl text-sm font-bold ${employeeView === 'overview' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Overview</button>
                <button onClick={() => setEmployeeView('week')} className={`px-4 py-2 rounded-xl text-sm font-bold ${employeeView === 'week' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>My Week</button>
                <button onClick={() => { setFocusTaskId(null); setEmployeeView('focus'); }} className={`px-4 py-2 rounded-xl text-sm font-bold ${employeeView === 'focus' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Focus Mode</button>
             </div>
             <header className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                <div>
                    <span className="bg-gray-100 text-gray-600 border border-gray-200 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-2 inline-block">My Workspace</span>
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight">{getGreeting()}, {currentUser.name.split(' ')[0]}</h1>
                    <p className="text-gray-500 mt-2 text-base md:text-lg">You have <span className="text-indigo-600 font-bold">{todoTasks.length + inProgressTasks.length} active tasks</span> today.</p>
                </div>
                <div className="flex gap-3">
                    <div className="text-right px-4 py-3 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center gap-3">
                        <div className="bg-green-100 p-2 rounded-xl text-green-600">
                             <Target size={20} />
                        </div>
                        <div>
                             <p className="text-xs text-gray-400 font-bold uppercase">Focus Score</p>
                             <p className="text-xl font-bold text-green-600 leading-none">88/100</p>
                        </div>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                <div 
                    onClick={() => onNavigate('projects')}
                    className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[24px] p-6 text-white shadow-lg shadow-indigo-200 relative overflow-hidden group hover:scale-[1.02] transition-transform cursor-pointer"
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-500"></div>
                    <div className="relative z-10">
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-2 bg-white/20 rounded-xl"><Briefcase size={20} /></div>
                            <span className="text-xs font-bold bg-white/20 px-2 py-1 rounded-lg">To Do</span>
                        </div>
                        <h3 className="text-3xl md:text-4xl font-bold">{todoTasks.length}</h3>
                        <p className="text-indigo-100 text-sm mt-1">Tasks waiting</p>
                    </div>
                </div>

                <div 
                    onClick={() => onNavigate('projects')}
                    className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm hover:border-blue-200 transition-all group hover:scale-[1.02] cursor-pointer"
                >
                     <div className="flex justify-between items-start mb-4">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors"><Clock size={20} /></div>
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">In Progress</span>
                    </div>
                    <h3 className="text-3xl md:text-4xl font-bold text-gray-900">{inProgressTasks.length}</h3>
                    <p className="text-gray-400 text-sm mt-1">Currently working on</p>
                </div>

                <div 
                    onClick={() => onNavigate('projects')}
                    className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm hover:border-green-200 transition-all group hover:scale-[1.02] cursor-pointer"
                >
                     <div className="flex justify-between items-start mb-4">
                        <div className="p-2 bg-green-50 text-green-600 rounded-xl group-hover:bg-green-600 group-hover:text-white transition-colors"><CheckCircle2 size={20} /></div>
                        <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-lg">Done</span>
                    </div>
                    <h3 className="text-3xl md:text-4xl font-bold text-gray-900">{doneTasks.length}</h3>
                    <p className="text-gray-400 text-sm mt-1">Completed this week</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                {/* Agenda List */}
                <div className="lg:col-span-2 bg-white rounded-[32px] p-6 md:p-8 shadow-sm border border-gray-100 flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-lg md:text-xl font-bold text-gray-900">Today's Agenda</h2>
                        <button onClick={() => onNavigate('calendar')} className="text-sm font-bold text-gray-400 hover:text-indigo-600 transition-colors">View Calendar</button>
                    </div>

                    <div className="space-y-3 flex-1 overflow-y-auto max-h-[400px]">
                        {upcomingDeadlines.length > 0 ? upcomingDeadlines.map(task => (
                            <div key={task.id} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick(task); }} className="flex items-center p-4 bg-gray-50 border border-gray-100 rounded-2xl hover:bg-white hover:shadow-md hover:border-indigo-100 transition-all cursor-pointer group">
                                <div className={`w-3 h-3 rounded-full mr-4 shadow-sm shrink-0 ${task.priority === Priority.CRITICAL ? 'bg-red-500 shadow-red-200' : task.priority === Priority.HIGH ? 'bg-orange-500 shadow-orange-200' : 'bg-blue-500 shadow-blue-200'}`}></div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-gray-900 text-sm line-clamp-1 group-hover:text-indigo-600 transition-colors">{task.title}</h4>
                                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                                        <span className="text-xs text-gray-500 flex items-center font-medium shrink-0"><Calendar size={12} className="mr-1"/> {task.dueDate}</span>
                                        {task.tags.slice(0, 2).map(tagName => {
                                            const colors = getTagColor(tagName);
                                            return (
                                                <span 
                                                    key={tagName}
                                                    style={{ backgroundColor: colors.bg, color: colors.text, borderColor: colors.border }}
                                                    className="text-[10px] font-medium px-2 py-0.5 rounded border whitespace-nowrap"
                                                >
                                                    {tagName}
                                                </span>
                                            )
                                        })}
                                        {task.tags.length > 2 && <span className="text-[10px] text-gray-400">+{task.tags.length - 2}</span>}
                                    </div>
                                </div>
                                <div className={`ml-2 px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                                    task.status === Status.IN_PROGRESS ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-600'
                                }`}>
                                    {task.status}
                                </div>
                            </div>
                        )) : (
                            <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-200">
                                <CheckCircle2 size={48} className="text-green-400 mb-3" />
                                <p className="text-gray-700 font-bold">You're all caught up!</p>
                                <p className="text-sm text-gray-500 mt-1">Browse projects or start a chat.</p>
                                <div className="flex gap-2 mt-4">
                                    <button onClick={() => onNavigate('projects')} className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700">Browse Projects</button>
                                    <button onClick={() => onNavigate('chat')} className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">Start Chat</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                
                <div className="space-y-6">
                    <TimeTrackerWidget 
                        isCheckedIn={isCheckedIn}
                        currentSessionStartTime={currentSessionStartTime}
                        onToggleCheckIn={onToggleCheckIn}
                    />
                    <div 
                        onClick={() => onNavigate('attendance')}
                        className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 cursor-pointer hover:border-indigo-200 hover:shadow-md transition-all"
                    >
                        <div className="flex items-center gap-2 text-indigo-600 mb-3">
                            <Palmtree size={18} />
                            <h3 className="font-bold text-sm uppercase tracking-wide">Leave Balance</h3>
                        </div>
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Pending requests</span>
                                <span className="font-bold text-amber-600">{pendingLeaves}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Approved this month</span>
                                <span className="font-bold text-green-600">{approvedThisMonth}</span>
                            </div>
                        </div>
                        <button className="mt-3 w-full py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                            Request Leave →
                        </button>
                    </div>
                    <div className="h-56 md:h-64">
                        <Scratchpad />
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- HR DASHBOARD (Level 6) ---
const HRDashboard = ({ leaves = [], attendanceRecords = [], currentUser, onNavigate, onLeaveApprove, onLeaveReject, onBulkLeaveApprove, onRefreshLeaves }: DashboardProps) => {
  const pendingLeaves = (leaves || []).filter(l => l.status === 'Pending');
  const approvedThisMonth = (leaves || []).filter(l => l.status === 'Approved' && new Date(l.startDate).getMonth() === new Date().getMonth()).length;
  const rejectedThisMonth = (leaves || []).filter(l => l.status === 'Rejected' && new Date(l.startDate).getMonth() === new Date().getMonth()).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <header>
        <span className="bg-rose-50 text-rose-600 border border-rose-100 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-2 inline-block">HR Dashboard</span>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">{getGreeting()}, {currentUser.name.split(' ')[0]}</h1>
        <p className="text-gray-500 mt-1 text-sm md:text-base">Attendance & Leave Management · {currentUser.department}</p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard title="Leave Approval Queue" value={pendingLeaves.length} icon={UserCheck} color="text-amber-600" bg="bg-amber-50" onClick={() => onNavigate('attendance')} />
        <StatCard title="Approved This Month" value={approvedThisMonth} icon={CheckCircle2} color="text-green-600" bg="bg-green-50" />
        <StatCard title="Rejected This Month" value={rejectedThisMonth} icon={AlertCircle} color="text-red-600" bg="bg-red-50" />
        <StatCard title="Attendance Records" value={attendanceRecords?.length ?? 0} icon={Activity} color="text-indigo-600" bg="bg-indigo-50" onClick={() => onNavigate('attendance')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Leave Approval Queue</h2>
          {pendingLeaves.length > 0 ? (
            <div className="space-y-3">
              {pendingLeaves.slice(0, 5).map(l => (
                <div key={l.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100">
                  <div>
                    <p className="font-medium text-gray-900">{l.user?.name || 'Unknown'}</p>
                    <p className="text-xs text-gray-500">{l.startDate} – {l.endDate} · {l.type}</p>
                  </div>
                  <div className="flex gap-2">
                    {onLeaveApprove && <button onClick={() => onLeaveApprove(l)} className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-bold hover:bg-green-200">Approve</button>}
                    {onLeaveReject && <button onClick={() => onLeaveReject(l, '')} className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-bold hover:bg-red-200">Reject</button>}
                  </div>
                </div>
              ))}
              {onNavigate && <button onClick={() => onNavigate('attendance')} className="mt-2 text-sm font-bold text-indigo-600">View all →</button>}
            </div>
          ) : (
            <div className="py-8 text-center text-gray-500">
              <UserCheck size={40} className="mx-auto mb-2 opacity-50" />
              <p>No pending leave requests</p>
            </div>
          )}
        </div>
        <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button onClick={() => onNavigate('attendance')} className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 flex items-center justify-center gap-2">
              <Activity size={18} /> View Attendance
            </button>
            <button onClick={() => onNavigate('reports')} className="w-full py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 flex items-center justify-center gap-2">
              <FileText size={18} /> Export Reports
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- VENDOR DASHBOARD (Walled Garden) ---
const VendorDashboard = ({ tasks, currentUser, onNavigate, onTaskClick }: DashboardProps) => {
  const vendorTasks = tasks.filter(t => t.assignee?.id === currentUser.id || t.projectId);
  const myTasks = vendorTasks.filter(t => t.assignee?.id === currentUser.id);
  const upcoming = myTasks.filter(t => t.status !== Status.DONE).slice(0, 5);
  const orgName = currentUser.organization || currentUser.payroll_type || 'Vendor';

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in">
      <div className="bg-gradient-to-br from-slate-700 to-slate-900 rounded-[28px] p-6 md:p-8 text-white shadow-xl">
        <span className="bg-white/20 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">Walled Garden</span>
        <h1 className="text-2xl md:text-4xl font-bold mt-3 tracking-tight">{getGreeting()}, {currentUser.name.split(' ')[0]}</h1>
        <p className="text-slate-300 mt-2 text-sm">Project-scoped access · {orgName}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <StatCard title="My Tasks" value={myTasks.length} icon={Briefcase} color="text-blue-600" bg="bg-blue-50" onClick={() => onNavigate('projects')} />
        <StatCard title="In Progress" value={myTasks.filter(t => t.status === Status.IN_PROGRESS).length} icon={Clock} color="text-amber-600" bg="bg-amber-50" onClick={() => onNavigate('projects')} />
        <StatCard title="Pending Review" value={myTasks.filter(t => t.status === Status.REVIEW).length} icon={AlertCircle} color="text-indigo-600" bg="bg-indigo-50" onClick={() => onNavigate('projects')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
        <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Upcoming Deliverables</h2>
          {upcoming.length > 0 ? (
            <div className="space-y-3">
              {upcoming.map(task => (
                <div key={task.id} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick(task); }} className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 cursor-pointer">
                  <p className="font-medium text-gray-900 truncate">{task.title}</p>
                  <p className="text-xs text-gray-500 mt-1">{task.dueDate} · {task.status}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Briefcase size={40} className="mx-auto mb-2 opacity-50" />
              <p>No upcoming tasks. Browse projects or contact your Nodal Officer.</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-4">MPR Portal</h2>
            <p className="text-sm text-gray-500 mb-4">Upload monthly progress reports or invoices for management review.</p>
            <button onClick={() => onNavigate('reports')} className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 flex items-center justify-center gap-2">
              <FileText size={18} /> Submit MPR
            </button>
          </div>
          <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Project Channels</h2>
            <p className="text-sm text-gray-500 mb-4">Direct link to shared project chat channels.</p>
            <button onClick={() => onNavigate('chat')} className="w-full py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 flex items-center justify-center gap-2">
              <MessageCircle size={18} /> Open Chat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const Dashboard: React.FC<DashboardProps> = (props) => {
  const { currentUser } = props;
  const archetype = getUserArchetype(currentUser);
  const govLevel = currentUser.governanceLevel ?? getGovernanceLevel(currentUser);

  if (archetype === 'Leadership') return <LeadershipDashboard {...props} />;
  if (archetype === 'Vendor') return <VendorDashboard {...props} />;
  if (govLevel === GOVERNANCE_LEVEL.HR) return <HRDashboard {...props} />;
  if (currentUser.role === UserRole.SUPER_ADMIN || currentUser.role === UserRole.ADMIN) return <AdminDashboard {...props} />;
  if (currentUser.role === UserRole.MANAGER || currentUser.role === UserRole.PROJECT_MANAGER || currentUser.role === UserRole.TEAM_LEAD) return <ManagerDashboard {...props} />;
  return <EmployeeDashboard {...props} />;
};

export default Dashboard;
