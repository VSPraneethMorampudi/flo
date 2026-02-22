
import React, { useState, useRef, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ProjectsView from './components/ProjectsView';
import ProjectDashboard from './components/ProjectDashboard';
import AttendanceModule from './components/AttendanceModule';
import ChatModule from './components/ChatModule';
import CalendarView from './components/CalendarView';
import TaskModal from './components/TaskModal';
import TaskDetailModal from './components/TaskDetailModal';
import AuthPage from './components/AuthPage';
import SettingsView from './components/SettingsView';
import ReportsView from './components/ReportsView';
import DirectoryView from './components/DirectoryView';
import UserDetailModal from './components/UserDetailModal';
import GlobalSearchPanel from './components/GlobalSearchPanel';
import { Task, Status, User, AttendanceRecord, Tag, Channel, LeaveRequest, AuditLog, Notification, Project, Priority } from './types';
import { api, clearToken } from './lib/api';
import { Search, Bell, Settings, LogOut, User as UserIcon, Menu, Plus, MessageCircle, StickyNote, Calendar, FolderKanban, Layers, X } from 'lucide-react';

const App = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem('flowqet_activeTab') || 'dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => localStorage.getItem('flowqet_selectedProjectId') || null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [modalStatus, setModalStatus] = useState<Status>(Status.TODO);
  const [modalDate, setModalDate] = useState<string>('');
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<number | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>('general');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('flowqet_sidebarCollapsed') === '1');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedUserForDetail, setSelectedUserForDetail] = useState<User | null>(null);
  const [projectsPriorityFilter, setProjectsPriorityFilter] = useState<Priority | null>(null);
  const [searchAssignee, setSearchAssignee] = useState('');
  const [searchStatus, setSearchStatus] = useState('');
  const [searchProject, setSearchProject] = useState('');
  const [searchPriority, setSearchPriority] = useState('');
  const [showSearchPanel, setShowSearchPanel] = useState(false);
  const [showChatPanel, setShowChatPanel] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLDivElement>(null);
  const quickAddRef = useRef<HTMLDivElement>(null);

  // Restore session from token
  useEffect(() => {
    const token = localStorage.getItem('flowqet_token');
    if (!token) {
      setAuthLoading(false);
      return;
    }
    api.get<User>('/auth/me')
      .then(setCurrentUser)
      .catch(() => { clearToken(); setAuthLoading(false); })
      .finally(() => setAuthLoading(false));
  }, []);

  // Fetch all data when user is set
  useEffect(() => {
    if (!currentUser) return;
    const load = async () => {
      try {
        const [users, tasksData, tagsData, attendance, leavesData, channelsData, audit, notifs, projectsData] = await Promise.all([
          api.get<User[]>('/users'),
          api.get<Task[]>('/tasks'),
          api.get<Tag[]>('/tags'),
          api.get<AttendanceRecord[]>('/attendance'),
          api.get<LeaveRequest[]>('/leaves'),
          api.get<Channel[]>('/chat/channels'),
          api.get<AuditLog[]>('/audit'),
          api.get<Notification[]>('/notifications'),
          api.get<Project[]>('/projects').catch(() => [])
        ]);
        setAllUsers(users);
        setTasks(tasksData);
        setTags(tagsData);
        setAttendanceRecords(attendance);
        setLeaves(leavesData);
        setChannels(channelsData.map((c: any) => ({ ...c, members: c.members || [] })));
        setAuditLogs(audit);
        setNotifications(notifs);
        setProjects(Array.isArray(projectsData) ? projectsData : []);
        const myActive = attendance.find((r: any) => r.userId === currentUser.id && !r.checkOut);
        if (myActive) {
          setIsCheckedIn(true);
          const today = new Date().toLocaleDateString();
          const start = new Date(`${myActive.date} ${myActive.checkIn}`);
          setCheckInTime(isNaN(start.getTime()) ? Date.now() : start.getTime());
        }
      } catch (err) {
        console.error('Failed to load data:', err);
      }
    };
    load();
  }, [currentUser]);

  // Fetch messages when chat tab is active and activeChatId changes
  useEffect(() => {
    if (activeTab !== 'chat' || !activeChatId || activeChatId === 'ai') return;
    const fetchMessages = async () => {
      try {
        const isChannel = channels.some(c => c.id === activeChatId);
        const url = isChannel
          ? `/chat/messages?channelId=${activeChatId}`
          : `/chat/messages?recipientId=${activeChatId}`;
        const msgs = await api.get<any[]>(url);
        setMessages(msgs);
      } catch (_) {
        setMessages([]);
      }
    };
    fetchMessages();
  }, [activeTab, activeChatId, channels]);

  useEffect(() => {
    localStorage.setItem('flowqet_sidebarCollapsed', sidebarCollapsed ? '1' : '0');
  }, [sidebarCollapsed]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setShowUserMenu(false);
      if (notifMenuRef.current && !notifMenuRef.current.contains(event.target as Node)) setShowNotifications(false);
      if (fabRef.current && !fabRef.current.contains(event.target as Node)) setShowFabMenu(false);
      if (quickAddRef.current && !quickAddRef.current.contains(event.target as Node)) setShowQuickAdd(false);
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) setShowSearchPanel(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addAuditLog = async (action: string, details: string, entityType: AuditLog['entityType']) => {
    if (!currentUser) return;
    try {
      await api.post('/audit', { action, details, entityType });
      setAuditLogs(prev => [...prev, { id: `log-${Date.now()}`, action, userId: currentUser.id, userName: currentUser.name, details, timestamp: new Date().toLocaleString(), entityType }]);
    } catch (_) {}
  };

  const handleToggleCheckIn = async () => {
    if (!currentUser) return;
    try {
      if (!isCheckedIn) {
        await api.post('/attendance/check-in');
        setIsCheckedIn(true);
        setCheckInTime(Date.now());
        const recs = await api.get<AttendanceRecord[]>('/attendance');
        setAttendanceRecords(recs);
        addAuditLog('Check In', 'User checked in', 'Attendance');
      } else {
        await api.post('/attendance/check-out');
        setIsCheckedIn(false);
        setCheckInTime(null);
        const recs = await api.get<AttendanceRecord[]>('/attendance');
        setAttendanceRecords(recs);
        addAuditLog('Check Out', 'User checked out', 'Attendance');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddLeave = async (leave: LeaveRequest) => {
    try {
      await api.post('/leaves', { startDate: leave.startDate, endDate: leave.endDate, type: leave.type, reason: leave.reason, duration: leave.duration || 'full' });
      const data = await api.get<LeaveRequest[]>('/leaves');
      setLeaves(data);
      addAuditLog('Leave Request', `Requested ${leave.type} leave from ${leave.startDate}`, 'Attendance');
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: Status) => {
    const task = tasks.find(t => t.id === taskId);
    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
      if (selectedTask?.id === taskId) setSelectedTask(prev => prev ? { ...prev, status: newStatus } : null);
      if (task) addAuditLog('Task Status Update', `Task "${task.title}" moved to ${newStatus}`, 'Task');
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
    const task = tasks.find(t => t.id === taskId);
    try {
      if (updates.comments && updates.comments.length > (task?.comments?.length || 0)) {
        const newComment = updates.comments[updates.comments.length - 1];
        await api.post(`/tasks/${taskId}/comments`, { text: newComment.text });
      }
      if (updates.subtasks) {
        const prev = task?.subtasks || [];
        if (updates.subtasks.length > prev.length) {
          const newSubtask = updates.subtasks[updates.subtasks.length - 1];
          await api.post(`/tasks/${taskId}/subtasks`, { title: newSubtask.title, completed: newSubtask.completed });
        } else {
          for (let i = 0; i < updates.subtasks.length; i++) {
            const s = updates.subtasks[i];
            const p = prev[i];
            if (p && s.completed !== p.completed) {
              await api.put(`/tasks/${taskId}/subtasks/${s.id}`, { completed: s.completed });
            }
          }
        }
      }
      const payload: any = { ...updates };
      delete payload.comments;
      delete payload.subtasks;
      delete payload.attachments;
      if (updates.assignee !== undefined) payload.assigneeId = updates.assignee?.id ?? null;
      await api.put(`/tasks/${taskId}`, payload);
      const updated = { ...task, ...updates } as Task;
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      if (selectedTask?.id === taskId) setSelectedTask(updated);
      if (updates.status || updates.assignee || updates.priority) addAuditLog('Task Updated', `Updated "${task?.title}"`, 'Task');
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenTaskModal = (status: Status = Status.TODO, date?: string) => {
    setModalStatus(status);
    setModalDate(date || '');
    setIsTaskModalOpen(true);
  };

  const handleCreateTask = async (newTask: Partial<Task>) => {
    if (!currentUser) return;
    try {
      const task = await api.post<Task>('/tasks', {
        title: newTask.title,
        description: newTask.description,
        status: newTask.status || Status.TODO,
        priority: newTask.priority,
        taskType: newTask.taskType,
        dueDate: newTask.dueDate,
        department: newTask.department,
        tags: newTask.tags,
        assigneeId: newTask.assignee?.id,
        subtasks: newTask.subtasks
      });
      setTasks(prev => [...prev, task]);
      addAuditLog('Task Created', `Created task "${task.title}"`, 'Task');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSetSelectedProjectId = (id: string | null) => {
    setSelectedProjectId(id);
    if (id) localStorage.setItem('flowqet_selectedProjectId', id);
    else localStorage.removeItem('flowqet_selectedProjectId');
  };

  const handleSetActiveTab = (tab: string) => {
    if (tab !== 'projects') {
      handleSetSelectedProjectId(null);
      setProjectsPriorityFilter(null);
    }
    setActiveTab(tab);
    localStorage.setItem('flowqet_activeTab', tab);
  };

  const handleUpdateUser = async (updatedUser: User) => {
    try {
      await api.put(`/users/${updatedUser.id}`, updatedUser);
      setAllUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
      if (currentUser?.id === updatedUser.id) setCurrentUser(updatedUser);
      addAuditLog('User Updated', `Updated profile for ${updatedUser.name}`, 'User');
    } catch (err) {
      console.error(err);
    }
  };

  const handleLeaveApprove = async (leave: LeaveRequest, comment?: string) => {
    try {
      await api.put(`/leaves/${leave.id}`, { status: 'Approved', reviewComment: comment });
      const updated = await api.get<LeaveRequest[]>('/leaves');
      setLeaves(updated);
      const updatedAudit = await api.get<AuditLog[]>('/audit');
      setAuditLogs(updatedAudit);
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const handleLeaveReject = async (leave: LeaveRequest, reason: string) => {
    try {
      await api.put(`/leaves/${leave.id}`, { status: 'Rejected', reviewComment: reason });
      const updated = await api.get<LeaveRequest[]>('/leaves');
      setLeaves(updated);
      const updatedAudit = await api.get<AuditLog[]>('/audit');
      setAuditLogs(updatedAudit);
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const refreshLeaves = async () => {
    try {
      const updated = await api.get<LeaveRequest[]>('/leaves');
      setLeaves(updated);
    } catch (_) {}
  };

  const handleBulkLeaveApprove = async (ids: string[]) => {
    try {
      await api.post('/leaves/bulk-action', { ids, status: 'Approved' });
      const updated = await api.get<LeaveRequest[]>('/leaves');
      setLeaves(updated);
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const refreshAudit = async () => {
    try {
      const updated = await api.get<AuditLog[]>('/audit');
      setAuditLogs(updated);
    } catch (_) {}
  };

  const handleAddUser = async (newUser: User & { password?: string }) => {
    try {
      const created = await api.post<User>('/users', {
        name: newUser.name,
        email: newUser.email,
        password: (newUser as any).password || 'password123',
        role: newUser.role,
        designation: newUser.designation,
        department: newUser.department,
        avatar: newUser.avatar
      });
      setAllUsers(prev => [...prev, created]);
      addAuditLog('User Added', `Added user ${created.name}`, 'User');
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (_) {}
    clearToken();
    setCurrentUser(null);
    setShowUserMenu(false);
    setActiveTab('dashboard');
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.read) {
      try {
        await api.patch(`/notifications/${notif.id}/read`);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
      } catch (_) {}
    }
  };

  const refreshMessages = async () => {
    if (!activeChatId || activeChatId === 'ai') return;
    try {
      const isChannel = channels.some(c => c.id === activeChatId);
      const url = isChannel
        ? `/chat/messages?channelId=${activeChatId}`
        : `/chat/messages?recipientId=${activeChatId}`;
      const msgs = await api.get<any[]>(url);
      setMessages(msgs);
    } catch (_) {}
  };

  const handleSetMessages = (updater: React.SetStateAction<any[]>) => {
    setMessages(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return next;
    });
  };

  const handleSetChannels = (updater: React.SetStateAction<Channel[]>) => {
    setChannels(prev => typeof updater === 'function' ? updater(prev) : updater);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F2F7]">
        <div className="animate-pulse text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthPage onLogin={handleLogin} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard
            tasks={tasks}
            currentUser={currentUser}
            users={allUsers}
            tags={tags}
            onNavigate={handleSetActiveTab}
            onNavigateToProjectsWithPriority={(priority) => { setProjectsPriorityFilter(priority); handleSetActiveTab('projects'); }}
            onTaskClick={(task) => setSelectedTask(task)}
            onUpdateTask={handleUpdateTask}
            isCheckedIn={isCheckedIn}
            currentSessionStartTime={checkInTime}
            onToggleCheckIn={handleToggleCheckIn}
            projects={projects}
            auditLogs={auditLogs}
            attendanceRecords={attendanceRecords}
            leaves={leaves}
            onLeaveApprove={handleLeaveApprove}
            onLeaveReject={handleLeaveReject}
            onBulkLeaveApprove={handleBulkLeaveApprove}
            onRefreshLeaves={refreshLeaves}
          />
        );
      case 'projects':
        return selectedProjectId ? (
          <ProjectDashboard
            projectId={selectedProjectId}
            currentUser={currentUser}
            users={allUsers}
            tags={tags}
            onBack={() => handleSetSelectedProjectId(null)}
            onSwitchProject={(id) => handleSetSelectedProjectId(id)}
            initialPriorityFilter={projectsPriorityFilter}
          />
        ) : (
          <ProjectsView
            currentUser={currentUser}
            onSelectProject={(id) => handleSetSelectedProjectId(id)}
            priorityFilter={projectsPriorityFilter}
          />
        );
      case 'attendance':
        return (
          <AttendanceModule
            currentUser={currentUser}
            users={allUsers}
            records={attendanceRecords}
            leaves={leaves}
            isCheckedIn={isCheckedIn}
            currentSessionStartTime={checkInTime}
            onToggleCheckIn={handleToggleCheckIn}
            onAddLeave={handleAddLeave}
            reportingManagerName={
              currentUser.reporting_to_user?.name
              ?? allUsers.find(u => u.id === (currentUser as User & { reportingToId?: string }).reportingToId)?.name
              ?? 'Nodal Officer'
            }
          />
        );
      case 'reports':
        return (
          <ReportsView
            currentUser={currentUser}
            tasks={tasks}
            attendanceRecords={attendanceRecords}
            leaves={leaves}
            users={allUsers}
          />
        );
      case 'chat':
        return (
          <ChatModule
            currentUser={currentUser}
            users={allUsers}
            messages={messages}
            setMessages={handleSetMessages}
            activeChatId={activeChatId}
            setActiveChatId={setActiveChatId}
            channels={channels}
            setChannels={handleSetChannels}
            onRefreshMessages={refreshMessages}
            onAuditChat={(action, details) => addAuditLog(action, details, 'Chat')}
          />
        );
      case 'calendar':
        return (
          <CalendarView
            tasks={tasks}
            onTaskClick={(task) => setSelectedTask(task)}
            onAddTask={(date) => handleOpenTaskModal(Status.TODO, date)}
          />
        );
      case 'settings':
        return (
          <SettingsView
            currentUser={currentUser}
            users={allUsers}
            tags={tags}
            setTags={setTags}
            onUpdateUser={handleUpdateUser}
            onAddUser={handleAddUser}
            auditLogs={auditLogs}
            onRefreshAudit={refreshAudit}
          />
        );
      case 'directory':
        return (
          <DirectoryView
            currentUser={currentUser}
            users={allUsers}
            onNavigate={handleSetActiveTab}
            onUserClick={(user) => setSelectedUserForDetail(user)}
          />
        );
      default:
        return (
          <Dashboard
            tasks={tasks}
            currentUser={currentUser}
            users={allUsers}
            tags={tags}
            onNavigate={handleSetActiveTab}
            onNavigateToProjectsWithPriority={(priority) => { setProjectsPriorityFilter(priority); handleSetActiveTab('projects'); }}
            onTaskClick={(task) => setSelectedTask(task)}
            onUpdateTask={handleUpdateTask}
            isCheckedIn={isCheckedIn}
            currentSessionStartTime={checkInTime}
            onToggleCheckIn={handleToggleCheckIn}
            projects={projects}
            auditLogs={auditLogs}
            attendanceRecords={attendanceRecords}
            leaves={leaves}
            onLeaveApprove={handleLeaveApprove}
            onLeaveReject={handleLeaveReject}
            onBulkLeaveApprove={handleBulkLeaveApprove}
            onRefreshLeaves={refreshLeaves}
          />
        );
    }
  };

  const handleQuickAdd = (action: 'task' | 'project' | 'leave') => {
    setShowQuickAdd(false);
    if (action === 'task') handleOpenTaskModal();
    else if (action === 'project') handleSetActiveTab('projects');
    else if (action === 'leave') handleSetActiveTab('attendance');
  };

  return (
    <div className="flex h-[100dvh] w-full bg-[#F2F2F7] font-sans overflow-hidden">
      <Sidebar activeTab={activeTab} setActiveTab={handleSetActiveTab} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} />

      <main className="flex-1 flex flex-col h-full overflow-hidden relative w-full">
        <header className="h-16 md:h-20 bg-white/80 backdrop-blur-md flex justify-between items-center px-4 md:px-8 border-b border-gray-200 z-30 shrink-0">
          <div className="flex items-center gap-4 flex-1">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-lg">
              <Menu size={24} />
            </button>
            <div ref={searchContainerRef} className="hidden md:block relative w-full max-w-sm">
              <div className="flex items-center bg-gray-100 rounded-full px-4 py-2 transition-all focus-within:ring-2 focus-within:ring-indigo-100 focus-within:bg-white group">
                <Search className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                <input
                  type="text"
                  placeholder="Search Projects, Action Items, or Personnel..."
                  value={globalSearch}
                  onChange={e => setGlobalSearch(e.target.value)}
                  onFocus={() => setShowSearchPanel(true)}
                  className="bg-transparent border-none outline-none ml-2 w-full text-sm text-gray-700 placeholder-gray-400"
                />
              </div>
              {showSearchPanel && (
                <GlobalSearchPanel
                  isOpen={showSearchPanel}
                  query={globalSearch}
                  assigneeId={searchAssignee}
                  status={searchStatus}
                  projectId={searchProject}
                  priority={searchPriority}
                  onAssigneeChange={setSearchAssignee}
                  onStatusChange={setSearchStatus}
                  onProjectChange={(id) => { setSearchProject(id); handleSetActiveTab('projects'); handleSetSelectedProjectId(id); setShowSearchPanel(false); }}
                  onPriorityChange={setSearchPriority}
                  tasks={tasks}
                  projects={projects}
                  users={allUsers}
                  onTaskClick={(task) => { setSelectedTask(task); setShowSearchPanel(false); }}
                  onProjectClick={(id) => { handleSetActiveTab('projects'); handleSetSelectedProjectId(id); setShowSearchPanel(false); }}
                  onUserClick={(user) => { setSelectedUserForDetail(user); setShowSearchPanel(false); }}
                  onClose={() => setShowSearchPanel(false)}
                />
              )}
            </div>
            <div ref={quickAddRef} className="relative hidden md:block">
              <button onClick={() => setShowQuickAdd(!showQuickAdd)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors">
                <Plus size={18} /> Quick Add
              </button>
              {showQuickAdd && (
                <div className="absolute left-0 top-12 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-fade-in-up">
                  <button onClick={() => handleQuickAdd('task')} className="w-full text-left px-4 py-2.5 hover:bg-gray-50 flex items-center gap-2 text-gray-700">
                    <FolderKanban size={18} /> New Action Item
                  </button>
                  <button onClick={() => handleQuickAdd('project')} className="w-full text-left px-4 py-2.5 hover:bg-gray-50 flex items-center gap-2 text-gray-700">
                    <Layers size={18} /> New Project
                  </button>
                  <button onClick={() => handleQuickAdd('leave')} className="w-full text-left px-4 py-2.5 hover:bg-gray-50 flex items-center gap-2 text-gray-700">
                    <Calendar size={18} /> Request Leave
                  </button>
                </div>
              )}
            </div>
            <button onClick={() => setShowQuickAdd(!showQuickAdd)} className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
              <Plus size={24} />
            </button>
            <span className="md:hidden font-bold text-lg text-gray-900 truncate">Flowqet</span>
          </div>

          <div className="flex items-center space-x-2 md:space-x-6 relative">
            <button className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-full">
              <Search size={22} />
            </button>

            <div className="relative" ref={notifMenuRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`relative p-2 rounded-full hover:bg-gray-100 transition-colors ${showNotifications ? 'bg-gray-100 text-indigo-600' : 'text-gray-600'}`}
              >
                <Bell size={22} />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1 right-2 w-2.5 h-2.5 bg-google-red rounded-full border-2 border-white animate-pulse"></span>
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 top-12 w-72 md:w-80 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-fade-in-up origin-top-right">
                  <div className="px-4 py-2 border-b border-gray-50 flex justify-between items-center">
                    <h3 className="font-bold text-gray-900">Notifications</h3>
                    {notifications.some(n => !n.read) && (
                      <button onClick={async () => { try { await api.patch('/notifications/mark-all-read'); setNotifications(prev => prev.map(x => ({ ...x, read: true }))); } catch (_) {} }} className="text-xs font-bold text-indigo-600 hover:text-indigo-700">Mark all read</button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto scroll-mask-bottom">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-sm text-gray-500 text-center">No notifications</p>
                    ) : (
                      notifications.map(notif => (
                        <div key={notif.id} onClick={() => handleNotificationClick(notif)} className="px-4 py-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-50 last:border-0">
                          <div className="flex items-start">
                            {!notif.read && <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 mr-2 flex-shrink-0"></div>}
                            <div>
                              <p className={`text-sm ${notif.read ? 'text-gray-600' : 'text-gray-900 font-semibold'}`}>{notif.title}</p>
                              <p className="text-xs text-gray-500 mt-0.5">{notif.description}</p>
                              <p className="text-[10px] text-gray-400 mt-1">{notif.time}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={userMenuRef}>
              <div className="flex items-center space-x-3 md:pl-6 md:border-l border-gray-200 cursor-pointer" onClick={() => setShowUserMenu(!showUserMenu)}>
                <div className="text-right hidden md:block">
                  <p className="text-sm font-bold text-gray-900">{currentUser.name}</p>
                  <p className="text-xs text-gray-500">{currentUser.designation}</p>
                </div>
                <div className="relative">
                  <img src={currentUser.avatar} alt="Profile" className="w-9 h-9 md:w-10 md:h-10 rounded-full border-2 border-white shadow-sm hover:ring-2 hover:ring-offset-2 hover:ring-indigo-500 transition-all" />
                  <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                    currentUser.status === 'online' ? 'bg-green-500' :
                    currentUser.status === 'away' ? 'bg-yellow-500' :
                    currentUser.status === 'busy' ? 'bg-red-500' :
                    currentUser.status === 'vacation' ? 'bg-purple-500' :
                    currentUser.status === 'out_of_office' ? 'bg-blue-400' : 'bg-gray-300'
                  }`} title={currentUser.status?.replace(/_/g, ' ') || 'Offline'} />
                </div>
              </div>
              {showUserMenu && (
                <div className="absolute right-0 top-14 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-fade-in-up origin-top-right">
                  <div className="px-4 py-3 border-b border-gray-50 mb-2">
                    <p className="text-sm font-bold text-gray-900 truncate">{currentUser.name}</p>
                    <p className="text-xs text-gray-500 truncate">{currentUser.email}</p>
                    <div className="mt-2">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Status</label>
                      <select value={currentUser.status || 'offline'} onChange={async (e) => { const s = e.target.value as User['status']; try { const u = await api.patch<User>('/users/me/status', { status: s }); setCurrentUser(u); setAllUsers(prev => prev.map(x => x.id === u.id ? u : x)); } catch (_) {} }} onClick={e => e.stopPropagation()} className="w-full px-3 py-2 text-sm font-medium border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 outline-none">
                        <option value="online">Online</option>
                        <option value="away">Away</option>
                        <option value="busy">Busy</option>
                        <option value="vacation">Vacation</option>
                        <option value="out_of_office">Out of Office</option>
                        <option value="offline">Offline</option>
                      </select>
                    </div>
                  </div>
                  <button onClick={() => { handleSetActiveTab('settings'); setShowUserMenu(false); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-indigo-600 flex items-center transition-colors">
                    <Settings size={16} className="mr-2" /> Settings
                  </button>
                  <button onClick={() => { handleSetActiveTab('settings'); setShowUserMenu(false); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-indigo-600 flex items-center transition-colors">
                    <UserIcon size={16} className="mr-2" /> My Profile
                  </button>
                  <div className="my-1 border-t border-gray-50"></div>
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center transition-colors">
                    <LogOut size={16} className="mr-2" /> Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth scroll-mask-bottom w-full">
          {renderContent()}
        </div>

        {/* Floating Chat Button - Visible on all pages except chat tab */}
        {activeTab !== 'chat' && (
        <div className="fixed bottom-6 right-6 lg:bottom-8 lg:right-8 z-50 flex flex-col items-end gap-2">
          <button
            onClick={() => setShowChatPanel(!showChatPanel)}
            className={`p-3 md:p-4 rounded-full shadow-xl flex items-center justify-center transition-all hover:scale-110 ${showChatPanel ? 'bg-indigo-700 text-white shadow-indigo-400/50' : 'bg-white text-indigo-600 border-2 border-indigo-200 hover:bg-indigo-50 shadow-gray-200'}`}
            title="Team Sync"
          >
            <MessageCircle size={24} />
          </button>
          <div ref={fabRef} className="flex flex-col items-end gap-2">
            {showFabMenu && (
              <div className="flex flex-col gap-2 mb-2 animate-fade-in-up">
                {activeTab === 'dashboard' && (
                  <>
                    <button onClick={() => { handleOpenTaskModal(); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white shadow-lg rounded-xl px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-100">
                      <FolderKanban size={18} /> Add Task
                    </button>
                    <button onClick={() => { handleSetActiveTab('projects'); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white shadow-lg rounded-xl px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-100">
                      <Layers size={18} /> New Project
                    </button>
                    <button onClick={() => { handleSetActiveTab('chat'); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white shadow-lg rounded-xl px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-100">
                      <MessageCircle size={18} /> Start Chat
                    </button>
                    <button onClick={() => { handleSetActiveTab('dashboard'); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white shadow-lg rounded-xl px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-100">
                      <StickyNote size={18} /> Scratchpad
                    </button>
                  </>
                )}
                {activeTab === 'calendar' && (
                  <button onClick={() => { handleOpenTaskModal(Status.TODO, new Date().toISOString().slice(0, 10)); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white shadow-lg rounded-xl px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-100">
                    <Calendar size={18} /> Add Event
                  </button>
                )}
                {(activeTab === 'projects' || activeTab === 'attendance' || activeTab === 'reports' || activeTab === 'settings') && (
                  <>
                    <button onClick={() => { handleOpenTaskModal(); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white shadow-lg rounded-xl px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-100">
                      <Plus size={18} /> Add Task
                    </button>
                    <button onClick={() => { handleSetActiveTab('chat'); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white shadow-lg rounded-xl px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 border border-gray-100">
                      <MessageCircle size={18} /> Start Chat
                    </button>
                  </>
                )}
              </div>
            )}
            <button
              onClick={() => setShowFabMenu(!showFabMenu)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white p-3 md:p-4 rounded-full shadow-2xl shadow-indigo-400/50 transition-all hover:scale-110 flex items-center justify-center"
            >
              <Plus size={24} className={showFabMenu ? 'rotate-45' : ''} />
            </button>
          </div>
        </div>
        )}

        {/* Slide-over Chat Panel - Right corner, all pages */}
        {showChatPanel && (
          <div className="fixed inset-0 z-[60] pointer-events-none">
            <div className="absolute inset-0 bg-black/20 pointer-events-auto" onClick={() => setShowChatPanel(false)} aria-hidden="true" />
            <div className="absolute top-0 right-0 bottom-0 w-full max-w-md md:max-w-lg bg-white shadow-2xl pointer-events-auto animate-slide-in-right flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-gray-100 shrink-0">
                <h2 className="text-lg font-bold text-gray-900">Team Sync</h2>
                <button onClick={() => setShowChatPanel(false)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                <ChatModule
                  currentUser={currentUser}
                  users={allUsers}
                  messages={messages}
                  setMessages={handleSetMessages}
                  activeChatId={activeChatId}
                  setActiveChatId={setActiveChatId}
                  channels={channels}
                  setChannels={handleSetChannels}
                  onRefreshMessages={refreshMessages}
                  onAuditChat={(action, details) => addAuditLog(action, details, 'Chat')}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleCreateTask}
        initialStatus={modalStatus}
        initialDate={modalDate}
        currentUser={currentUser}
        users={allUsers}
        tags={tags}
      />

      <TaskDetailModal
        task={selectedTask}
        isOpen={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        users={allUsers}
        tasks={tasks}
        currentUser={currentUser}
        onUpdate={handleUpdateTask}
        tags={tags}
        onOpenUserDetail={(user) => setSelectedUserForDetail(user)}
      />

      <UserDetailModal
        user={selectedUserForDetail}
        isOpen={!!selectedUserForDetail}
        onClose={() => setSelectedUserForDetail(null)}
        currentUser={currentUser}
        tasks={tasks}
        onNavigate={handleSetActiveTab}
      />
    </div>
  );
};

export default App;
