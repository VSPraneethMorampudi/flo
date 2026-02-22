
import React, { useState, useEffect } from 'react';
import { User, Bell, Lock, Shield, Moon, ChevronRight, Users, Building2, BadgeCheck, X, Check, Eye, EyeOff, AlertTriangle, Tag as TagIcon, Plus, Trash2, FileText, Search, GitBranch } from 'lucide-react';
import { User as UserType, UserRole, Tag, AuditLog } from '../types';
import { api } from '../lib/api';
import WorkflowConfigSection from './WorkflowConfigSection';

interface SettingsViewProps {
  currentUser: UserType;
  users: UserType[];
  tags: Tag[];
  setTags: React.Dispatch<React.SetStateAction<Tag[]>>;
  onUpdateUser: (user: UserType) => void;
  onAddUser: (user: UserType) => void;
  auditLogs: AuditLog[];
  onRefreshAudit?: () => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ currentUser, users, tags, setTags, onUpdateUser, onAddUser, auditLogs, onRefreshAudit }) => {
  const [activeSection, setActiveSection] = useState('profile');
  
  // Permission Logic
  const isSuperAdmin = currentUser.role === UserRole.SUPER_ADMIN;
  // Allow Managers, Project Managers, and Team Leads to manage team and tags
  const canManageSettings = [
    UserRole.SUPER_ADMIN, 
    UserRole.ADMIN, 
    UserRole.MANAGER, 
    UserRole.PROJECT_MANAGER, 
    UserRole.TEAM_LEAD
  ].includes(currentUser.role);
  
  // Profile State
  const [profileForm, setProfileForm] = useState(currentUser);
  const [profileSaved, setProfileSaved] = useState(false);

  // Security State
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [securitySaved, setSecuritySaved] = useState(false);

  // Organization State (User Management)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [userForm, setUserForm] = useState<Partial<UserType>>({});
  
  // Tags State
  const [newTagInput, setNewTagInput] = useState('');
  const [newTagColor, setNewTagColor] = useState('#6366F1'); // Default Indigo

  // Appearance
  const [darkMode, setDarkMode] = useState(false);

  // Audit Search & Filters
  const [auditSearch, setAuditSearch] = useState('');
  const [auditEntityType, setAuditEntityType] = useState<string>('');
  const [auditDepartment, setAuditDepartment] = useState<string>('');
  const [auditUserId, setAuditUserId] = useState<string>('');
  const [auditFromDate, setAuditFromDate] = useState<string>('');
  const [auditToDate, setAuditToDate] = useState<string>('');
  const [auditLogsFiltered, setAuditLogsFiltered] = useState<AuditLog[]>([]);
  const isLeadership = [UserRole.SUPER_ADMIN, UserRole.ADMIN].includes(currentUser.role);

  useEffect(() => {
    setProfileForm(currentUser);
  }, [currentUser]);

  // Fetch audit logs with filters (Leadership/Admin)
  useEffect(() => {
    if (activeSection !== 'audit' || !canManageSettings) return;
    const params = new URLSearchParams();
    if (auditEntityType) params.set('entityType', auditEntityType);
    if (auditDepartment) params.set('department', auditDepartment);
    if (auditUserId) params.set('userId', auditUserId);
    if (auditFromDate) params.set('fromDate', auditFromDate);
    if (auditToDate) params.set('toDate', auditToDate);
    params.set('limit', '200');
    api.get<AuditLog[]>(`/audit?${params}`)
      .then(setAuditLogsFiltered)
      .catch(() => setAuditLogsFiltered([]));
  }, [activeSection, canManageSettings, auditEntityType, auditDepartment, auditUserId, auditFromDate, auditToDate]);

  // -- Profile Handlers --
  const handleProfileSave = () => {
      onUpdateUser(profileForm);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
  };

  // -- Organization Handlers --
  const openAddUserModal = () => {
      setEditingUser(null);
      setUserForm({
          id: `u${Date.now()}`,
          name: '',
          email: '',
          role: UserRole.EMPLOYEE,
          designation: '',
          department: 'Engineering',
          status: 'offline',
          avatar: `https://picsum.photos/100/100?random=${Date.now()}`
      });
      setIsUserModalOpen(true);
  };

  const openEditUserModal = (user: UserType) => {
      setEditingUser(user);
      setUserForm({ ...user });
      setIsUserModalOpen(true);
  };

  const handleInitiateSave = () => {
      if (!userForm.name || !userForm.email) return;
      setShowConfirmDialog(true);
  };

  const handleConfirmSave = () => {
      const newUser = userForm as UserType;
      
      if (editingUser) {
          onUpdateUser(newUser);
      } else {
          onAddUser(newUser);
      }
      setShowConfirmDialog(false);
      setIsUserModalOpen(false);
  };

  // -- Tag Handlers --
  const handleAddTag = async () => {
      if (!newTagInput.trim()) return;
      try {
        const newTag = await api.post<Tag>('/tags', { name: newTagInput.trim(), color: newTagColor });
        setTags([...tags, newTag]);
        setNewTagInput('');
        setNewTagColor('#6366F1');
      } catch (_) {}
  };

  const handleDeleteTag = async (id: string) => {
      try {
        await api.delete(`/tags/${id}`);
        setTags(tags.filter(t => t.id !== id));
      } catch (_) {}
  };

  // -- Security Handlers --
  const handleSecuritySave = (e: React.FormEvent) => {
      e.preventDefault();
      // Mock validation
      if (passwordForm.new !== passwordForm.confirm) {
          alert("Passwords do not match");
          return;
      }
      setPasswordForm({ current: '', new: '', confirm: '' });
      setSecuritySaved(true);
      setTimeout(() => setSecuritySaved(false), 3000);
  };


  const menuItems = [
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'organization', label: 'Team & Hierarchy', icon: Users, hidden: false }, 
    { id: 'tags', label: 'Tags & Priorities', icon: TagIcon },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Moon },
    ...(canManageSettings ? [{ id: 'workflow', label: 'Workflow', icon: GitBranch }, { id: 'audit', label: 'Audit Logs', icon: FileText }] : [])
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 animate-fade-in relative lg:h-full">
        <div className="w-full lg:w-72 flex-shrink-0">
             <h1 className="text-3xl font-bold text-gray-900 mb-6 tracking-tight">Settings</h1>
             <nav className="space-y-1">
                 {menuItems.map(item => (
                     <button
                        key={item.id}
                        onClick={() => setActiveSection(item.id)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                            activeSection === item.id 
                            ? 'bg-white shadow-sm border border-gray-100 text-indigo-600 font-bold' 
                            : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900 font-medium'
                        }`}
                     >
                         <div className="flex items-center">
                             <item.icon size={20} className={`mr-3 ${activeSection === item.id ? 'text-indigo-600' : 'text-gray-400'}`} />
                             <span>{item.label}</span>
                         </div>
                         {activeSection === item.id && <ChevronRight size={16} />}
                     </button>
                 ))}
             </nav>
        </div>

        <div className="flex-1 bg-white rounded-[32px] border border-gray-100 shadow-sm p-6 lg:p-8 lg:overflow-y-auto lg:scroll-mask-bottom">
            {activeSection === 'profile' && (
                <div className="space-y-8 max-w-3xl">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-8 border-b border-gray-100">
                        <div className="relative group">
                             <img src={currentUser.avatar} alt="Profile" className="w-28 h-28 rounded-full border-4 border-white shadow-lg object-cover group-hover:opacity-90 transition-opacity" />
                             <button className="absolute bottom-1 right-1 bg-indigo-600 text-white p-2.5 rounded-full shadow-md hover:bg-indigo-700 transition-all hover:scale-105">
                                 <User size={16} />
                             </button>
                        </div>
                        <div className="text-center sm:text-left">
                            <h2 className="text-2xl font-bold text-gray-900">{currentUser.name}</h2>
                            <p className="text-gray-500 font-medium text-lg">{currentUser.designation}</p>
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border
                                    ${currentUser.role === UserRole.SUPER_ADMIN ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                      currentUser.role === UserRole.MANAGER ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                      'bg-gray-50 text-gray-600 border-gray-200'}`}>
                                    {currentUser.role}
                                </span>
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gray-50 text-gray-600 border border-gray-200">
                                    <Building2 size={12} className="mr-1.5" />
                                    {currentUser.department}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
                            <input 
                                type="text" 
                                value={profileForm.name}
                                onChange={(e) => setProfileForm({...profileForm, name: e.target.value})}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Designation</label>
                            <input 
                                type="text" 
                                value={profileForm.designation}
                                onChange={(e) => setProfileForm({...profileForm, designation: e.target.value})}
                                disabled={!isSuperAdmin}
                                className={`w-full border border-gray-200 rounded-xl px-4 py-3 font-medium outline-none transition-all ${!isSuperAdmin ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-gray-50 text-gray-900 focus:ring-2 focus:ring-indigo-100'}`}
                            />
                        </div>
                         <div className="md:col-span-2">
                            <label className="block text-sm font-bold text-gray-700 mb-2">Company Email</label>
                            <input 
                                type="email" 
                                value={profileForm.email}
                                onChange={(e) => setProfileForm({...profileForm, email: e.target.value})}
                                disabled
                                className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-3 text-gray-500 font-medium cursor-not-allowed outline-none"
                            />
                        </div>
                        <div className="md:col-span-2 mt-2">
                             <div className="p-5 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl border border-yellow-100 flex items-start gap-4">
                                 <div className="bg-yellow-100 p-2 rounded-lg text-yellow-700">
                                    <Shield size={20} />
                                 </div>
                                 <div>
                                     <p className="text-sm font-bold text-yellow-900 uppercase tracking-wide">Permission Level: {currentUser.role}</p>
                                     <p className="text-sm text-yellow-800 mt-1 leading-relaxed">
                                        {currentUser.role === UserRole.SUPER_ADMIN && 'You have unrestricted access to all system settings, user management, and sensitive data.'}
                                        {canManageSettings && currentUser.role !== UserRole.SUPER_ADMIN && 'You have management access for team organization and workspace tags.'}
                                        {!canManageSettings && 'You have standard access to view tasks assigned to you and collaborate within your department channels.'}
                                     </p>
                                 </div>
                             </div>
                        </div>
                    </div>

                    <div className="pt-6 border-t border-gray-100 flex justify-end items-center gap-4">
                        {profileSaved && <span className="text-green-600 text-sm font-bold animate-fade-in flex items-center"><Check size={16} className="mr-1" /> Saved Successfully</span>}
                        <button 
                            onClick={handleProfileSave}
                            className="bg-gray-900 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-gray-800 transition-all hover:-translate-y-0.5 active:translate-y-0"
                        >
                            Save Changes
                        </button>
                    </div>
                </div>
            )}
            
            {activeSection === 'organization' && (
                <div className="space-y-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Organization Hierarchy</h2>
                            <p className="text-gray-500 mt-1">Directory of all active personnel and their roles.</p>
                        </div>
                        {canManageSettings && (
                            <button 
                                onClick={openAddUserModal}
                                className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center"
                            >
                                <Users size={18} className="mr-2" /> Add Employee
                            </button>
                        )}
                    </div>

                    <div className="space-y-6">
                        {[UserRole.SUPER_ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE].map((roleGroup) => {
                            const usersInRole = users.filter(u => 
                                roleGroup === UserRole.MANAGER 
                                ? (u.role === UserRole.MANAGER || u.role === UserRole.ADMIN || u.role === UserRole.PROJECT_MANAGER || u.role === UserRole.TEAM_LEAD) 
                                : u.role === roleGroup
                            );
                            if (usersInRole.length === 0) return null;

                            return (
                                <div key={roleGroup} className="space-y-3">
                                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">{roleGroup === UserRole.MANAGER ? 'Management & Leads' : roleGroup + 's'}</h3>
                                    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                                        {usersInRole.map((user, idx) => (
                                            <div key={user.id} className={`p-4 flex items-center justify-between hover:bg-gray-50 transition-colors ${idx !== usersInRole.length - 1 ? 'border-b border-gray-100' : ''}`}>
                                                <div className="flex items-center gap-4">
                                                    <img src={user.avatar} className="w-12 h-12 rounded-full border border-gray-100 object-cover" alt={user.name} />
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <p className="font-bold text-gray-900">{user.name}</p>
                                                            {user.id === currentUser.id && <span className="text-[10px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-bold border border-indigo-100">YOU</span>}
                                                        </div>
                                                        <p className="text-xs text-gray-500 font-medium">{user.designation} • {user.department} • <span className="uppercase">{user.role}</span></p>
                                                    </div>
                                                </div>
                                                
                                                <div className="flex items-center gap-4">
                                                     <div className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                                         user.status === 'online' ? 'bg-green-50 text-green-700 border-green-200' :
                                                         user.status === 'away' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                                         user.status === 'busy' ? 'bg-red-50 text-red-700 border-red-200' :
                                                         user.status === 'vacation' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                                         user.status === 'out_of_office' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                         'bg-gray-50 text-gray-500 border-gray-200'
                                                     }`}>
                                                         {(user.status || 'offline').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                                     </div>
                                                     {canManageSettings && (
                                                         <button 
                                                            onClick={() => openEditUserModal(user)}
                                                            className="text-gray-400 hover:text-indigo-600 font-medium text-sm transition-colors"
                                                         >
                                                             Edit
                                                         </button>
                                                     )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {activeSection === 'tags' && (
                <div className="space-y-8 max-w-3xl">
                     <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Task Tags</h2>
                            <p className="text-gray-500 mt-1">Manage tags used to categorize tasks across the workspace.</p>
                        </div>
                    </div>

                    {canManageSettings && (
                        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 flex gap-4 items-center">
                            <input 
                                type="text" 
                                placeholder="New Tag Name"
                                value={newTagInput}
                                onChange={(e) => setNewTagInput(e.target.value)}
                                className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                            />
                            <input 
                                type="color" 
                                value={newTagColor}
                                onChange={(e) => setNewTagColor(e.target.value)}
                                className="w-12 h-11 bg-white border border-gray-200 rounded-xl cursor-pointer p-1"
                            />
                            <button 
                                onClick={handleAddTag}
                                disabled={!newTagInput.trim()}
                                className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold shadow-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                            >
                                <Plus size={18} className="mr-2" /> Add Tag
                            </button>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {tags.map(tag => (
                            <div key={tag.id} className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-2xl shadow-sm group">
                                <div className="flex items-center gap-3">
                                    <div 
                                        className="w-6 h-6 rounded-full border border-gray-100 shadow-sm"
                                        style={{ backgroundColor: tag.color }}
                                    ></div>
                                    <span className="font-bold text-gray-900">{tag.name}</span>
                                </div>
                                {canManageSettings && (
                                    <button 
                                        onClick={() => handleDeleteTag(tag.id)}
                                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeSection === 'notifications' && (
                <div className="space-y-6 max-w-2xl">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Notification Preferences</h2>
                    <div className="space-y-1">
                        {['Email Notifications', 'Push Notifications', 'Weekly Digest', 'Task Reminders', 'Mentions & Comments'].map((item, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 mb-3 hover:border-indigo-100 transition-colors">
                                <div>
                                    <h3 className="font-bold text-gray-900 text-sm">{item}</h3>
                                    <p className="text-xs text-gray-500 mt-0.5">Receive updates about {item.toLowerCase()}.</p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" defaultChecked={i < 3} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                </label>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeSection === 'security' && (
                 <div className="space-y-8 max-w-2xl">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Security Settings</h2>
                    <form onSubmit={handleSecuritySave} className="space-y-5">
                         <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Current Password</label>
                            <input 
                                type="password" 
                                value={passwordForm.current}
                                onChange={(e) => setPasswordForm({...passwordForm, current: e.target.value})}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                                placeholder="••••••••"
                            />
                        </div>
                        <div className="relative">
                            <label className="block text-sm font-bold text-gray-700 mb-2">New Password</label>
                            <div className="relative">
                                <input 
                                    type={showPassword ? 'text' : 'password'}
                                    value={passwordForm.new}
                                    onChange={(e) => setPasswordForm({...passwordForm, new: e.target.value})}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                                    placeholder="••••••••"
                                />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600">
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Confirm New Password</label>
                            <input 
                                type="password" 
                                value={passwordForm.confirm}
                                onChange={(e) => setPasswordForm({...passwordForm, confirm: e.target.value})}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                                placeholder="••••••••"
                            />
                        </div>

                        <div className="pt-4 flex items-center gap-4">
                            <button 
                                type="submit"
                                className="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg hover:bg-gray-800 transition-all"
                            >
                                Change Password
                            </button>
                             {securitySaved && <span className="text-green-600 text-sm font-bold animate-fade-in flex items-center"><Check size={16} className="mr-1" /> Password Updated</span>}
                        </div>
                    </form>
                 </div>
            )}

            {activeSection === 'appearance' && (
                <div className="space-y-6 max-w-2xl">
                     <h2 className="text-2xl font-bold text-gray-900 mb-6">Appearance</h2>
                     <div className="grid grid-cols-2 gap-4">
                         <button 
                            onClick={() => setDarkMode(false)}
                            className={`p-6 rounded-2xl border-2 text-left transition-all ${!darkMode ? 'border-indigo-600 bg-indigo-50/50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
                        >
                             <div className="w-12 h-12 rounded-full bg-white border border-gray-200 mb-4 shadow-sm flex items-center justify-center">
                                 <div className="w-6 h-6 bg-yellow-400 rounded-full"></div>
                             </div>
                             <h3 className="font-bold text-gray-900">Light Mode</h3>
                             <p className="text-xs text-gray-500 mt-1">Default clean appearance</p>
                         </button>
                         <button 
                            onClick={() => setDarkMode(true)}
                            className={`p-6 rounded-2xl border-2 text-left transition-all ${darkMode ? 'border-indigo-600 bg-gray-800 text-white' : 'border-gray-200 bg-white hover:border-gray-300'}`}
                        >
                             <div className="w-12 h-12 rounded-full bg-gray-900 border border-gray-700 mb-4 shadow-sm flex items-center justify-center">
                                 <div className="w-6 h-6 bg-indigo-400 rounded-full"></div>
                             </div>
                             <h3 className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Dark Mode</h3>
                             <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Better for low light</p>
                         </button>
                     </div>
                     {darkMode && (
                         <div className="mt-4 p-4 bg-gray-900 text-indigo-200 text-sm rounded-xl flex items-center">
                             <span className="w-2 h-2 bg-indigo-400 rounded-full mr-3"></span>
                             Dark mode is active (simulated).
                         </div>
                     )}
                </div>
            )}

            {activeSection === 'workflow' && canManageSettings && (
                <div className="space-y-6 max-w-2xl">
                    <h2 className="text-2xl font-bold text-gray-900">Workflow & status transitions</h2>
                    <WorkflowConfigSection />
                </div>
            )}

            {activeSection === 'audit' && canManageSettings && (
                <div className="space-y-6">
                    <div className="flex flex-col gap-4">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Audit Trail</h2>
                            <p className="text-gray-500 mt-1">Track all system activities. Filter by entity, department, or user.</p>
                        </div>
                        <div className="flex flex-wrap gap-3 items-center">
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
                                <input type="text" placeholder="Search logs..." value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)}
                                    className="pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-100 w-48" />
                            </div>
                            <select value={auditEntityType} onChange={e => setAuditEntityType(e.target.value)}
                                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-100">
                                <option value="">All Entities</option>
                                <option value="Task">Task</option>
                                <option value="User">User</option>
                                <option value="Leave">Leave</option>
                                <option value="Attendance">Attendance</option>
                                <option value="Chat">Chat</option>
                                <option value="Auth">Auth</option>
                                <option value="Settings">Settings</option>
                                <option value="System">System</option>
                            </select>
                            {isLeadership && (
                                <select value={auditDepartment} onChange={e => setAuditDepartment(e.target.value)}
                                    className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-100">
                                    <option value="">All Departments</option>
                                    {[...new Set(users.map(u => u.department).filter(Boolean))].sort().map(d => (
                                        <option key={d} value={d!}>{d}</option>
                                    ))}
                                </select>
                            )}
                            <select value={auditUserId} onChange={e => setAuditUserId(e.target.value)}
                                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-100">
                                <option value="">All Users</option>
                                {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                            </select>
                            <input type="date" value={auditFromDate} onChange={e => setAuditFromDate(e.target.value)} placeholder="From" title="From date"
                                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-100" />
                            <input type="date" value={auditToDate} onChange={e => setAuditToDate(e.target.value)} placeholder="To" title="To date"
                                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-100" />
                            {onRefreshAudit && (
                                <button onClick={onRefreshAudit} className="px-3 py-2 text-sm font-bold text-indigo-600 hover:bg-indigo-50 rounded-xl">Refresh</button>
                            )}
                            <button onClick={async () => { try { const base = import.meta.env.VITE_API_URL || '/api'; const params = new URLSearchParams({ format: 'csv' }); if (auditEntityType) params.set('entityType', auditEntityType); if (auditDepartment) params.set('department', auditDepartment); if (auditUserId) params.set('userId', auditUserId); if (auditFromDate) params.set('fromDate', auditFromDate); if (auditToDate) params.set('toDate', auditToDate); const token = localStorage.getItem('flowqet_token'); const res = await fetch(`${base}/audit/export?${params}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); const blob = await res.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `audit-${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(a.href); } catch (_) {} }} className="px-3 py-2 text-sm font-bold text-green-600 hover:bg-green-50 rounded-xl border border-green-200">
                                Export CSV
                            </button>
                        </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 text-gray-500 text-xs font-bold uppercase tracking-wider">
                                <tr>
                                    <th className="px-6 py-4">Timestamp</th>
                                    <th className="px-6 py-4">User</th>
                                    <th className="px-6 py-4">Action</th>
                                    <th className="px-6 py-4">Entity</th>
                                    <th className="px-6 py-4">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {(auditEntityType || auditDepartment || auditUserId || auditFromDate || auditToDate ? auditLogsFiltered : auditLogs)
                                    .filter(log =>
                                        !auditSearch || log.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
                                        log.userName.toLowerCase().includes(auditSearch.toLowerCase()) ||
                                        log.details.toLowerCase().includes(auditSearch.toLowerCase())
                                    )
                                    .map(log => (
                                    <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4 text-xs font-mono text-gray-500 whitespace-nowrap">{log.timestamp}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center">
                                                <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold mr-2">
                                                    {log.userName.charAt(0)}
                                                </div>
                                                <span className="text-sm font-medium text-gray-900">{log.userName}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-bold text-gray-700">{log.action}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded-md text-xs font-bold border ${
                                                log.entityType === 'System' ? 'bg-gray-100 text-gray-600 border-gray-200' :
                                                log.entityType === 'User' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                                                log.entityType === 'Task' ? 'bg-orange-50 text-orange-600 border-orange-100' :
                                                log.entityType === 'Leave' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                                log.entityType === 'Attendance' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                log.entityType === 'Chat' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' :
                                                'bg-purple-50 text-purple-600 border-purple-100'
                                            }`}>
                                                {log.entityType}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600">{log.details}</td>
                                    </tr>
                                ))}
                                {((auditEntityType || auditDepartment || auditUserId || auditFromDate || auditToDate ? auditLogsFiltered : auditLogs).filter(log =>
                                    !auditSearch || log.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
                                    log.userName.toLowerCase().includes(auditSearch.toLowerCase()) ||
                                    log.details.toLowerCase().includes(auditSearch.toLowerCase())
                                ).length === 0) && (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-8 text-center text-gray-400">No logs found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
            
            {(activeSection !== 'profile' && activeSection !== 'notifications' && activeSection !== 'organization' && activeSection !== 'tags' && activeSection !== 'security' && activeSection !== 'appearance' && activeSection !== 'workflow' && activeSection !== 'audit') && (
                <div className="flex flex-col items-center justify-center h-[400px] text-center">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6 text-gray-300 border border-gray-100">
                        <Lock size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Restricted Access</h3>
                    <p className="text-gray-500 max-w-md mx-auto mt-2">This section contains sensitive configuration options and is currently managed by your organization's IT department policy.</p>
                </div>
            )}
        </div>

        {/* Add/Edit User Modal */}
        {isUserModalOpen && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setIsUserModalOpen(false)}>
                <div className="bg-white rounded-[32px] w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h2 className="text-xl font-bold text-gray-900">{editingUser ? 'Edit Employee' : 'Add Employee'}</h2>
                        <button onClick={() => setIsUserModalOpen(false)}><X size={24} className="text-gray-400" /></button>
                    </div>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                            <input 
                                type="text" 
                                value={userForm.name} 
                                onChange={(e) => setUserForm({...userForm, name: e.target.value})}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                            <input 
                                type="email" 
                                value={userForm.email} 
                                onChange={(e) => setUserForm({...userForm, email: e.target.value})}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                                <select 
                                    value={userForm.role}
                                    onChange={(e) => setUserForm({...userForm, role: e.target.value as UserRole})}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 outline-none"
                                >
                                    {Object.values(UserRole).map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                             </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                                <select 
                                    value={userForm.department}
                                    onChange={(e) => setUserForm({...userForm, department: e.target.value})}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 outline-none"
                                >
                                    <option value="Engineering">Engineering</option>
                                    <option value="Design">Design</option>
                                    <option value="Product">Product</option>
                                    <option value="Executive">Executive</option>
                                    <option value="Marketing">Marketing</option>
                                </select>
                             </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Designation</label>
                            <input 
                                type="text" 
                                value={userForm.designation} 
                                onChange={(e) => setUserForm({...userForm, designation: e.target.value})}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>
                    </div>
                    <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                        <button onClick={() => setIsUserModalOpen(false)} className="px-5 py-2 rounded-xl text-gray-500 font-medium hover:bg-gray-100">Cancel</button>
                        <button 
                            onClick={handleInitiateSave}
                            disabled={!userForm.name || !userForm.email}
                            className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {editingUser ? 'Update Employee' : 'Add Employee'}
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* Confirmation Modal */}
        {showConfirmDialog && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowConfirmDialog(false)}>
                <div className="bg-white rounded-[24px] w-full max-w-sm shadow-2xl p-6 animate-fade-in-up" onClick={e => e.stopPropagation()}>
                    <div className="w-12 h-12 rounded-full bg-yellow-100 text-yellow-600 flex items-center justify-center mb-4 mx-auto">
                        <AlertTriangle size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Confirm Changes</h3>
                    <p className="text-gray-500 text-center text-sm mb-6">
                        Are you sure you want to {editingUser ? 'update' : 'add'} 
                        <span className="font-bold text-gray-900"> {userForm.name}</span>? 
                        {editingUser && userForm.role !== editingUser.role && (
                             <span className="block mt-2 text-red-500 font-medium bg-red-50 p-2 rounded-lg border border-red-100">
                                 Warning: You are changing the user's role to {userForm.role}.
                             </span>
                        )}
                        <span className="block mt-2">This will affect their system access permissions immediately.</span>
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setShowConfirmDialog(false)}
                            className="flex-1 py-2.5 rounded-xl text-gray-600 font-bold hover:bg-gray-100 transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleConfirmSave}
                            className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-colors"
                        >
                            Confirm
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default SettingsView;
