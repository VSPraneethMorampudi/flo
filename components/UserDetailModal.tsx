
import React from 'react';
import { User, UserRole, Task, Status } from '../types';
import { isInternalUser } from '../types';
import { X, Mail, Building2, User as UserIcon, Briefcase, Clock, ChevronRight } from 'lucide-react';

interface UserDetailModalProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  /** Tasks to show "assigned to this user" in Work section */
  tasks?: Task[];
  onNavigate?: (tab: string) => void;
}

const UserDetailModal: React.FC<UserDetailModalProps> = ({ user, isOpen, onClose, currentUser, tasks = [], onNavigate }) => {
  if (!isOpen || !user) return null;

  const isSelf = user.id === currentUser.id;
  const isAdmin = currentUser.role === UserRole.SUPER_ADMIN || currentUser.role === UserRole.ADMIN;
  const canEdit = isSelf || isAdmin;

  const assignedTasks = tasks.filter(t => t.assignee?.id === user.id);
  const activeTasks = assignedTasks.filter(t => t.status !== Status.DONE);
  const orgLabel = isInternalUser(user) ? 'CHiPS' : (user.payroll_type || user.organization || user.department || 'Vendor');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-xl overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-6 border-b border-gray-100 shrink-0">
          <h2 className="text-xl font-bold text-gray-900">User Profile</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
            <X size={22} />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Personal */}
          <div className="flex items-start gap-4">
            <img src={user.avatar} alt="" className="w-20 h-20 rounded-2xl object-cover border-2 border-gray-100 shadow-sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold text-gray-900">{user.name}</h1>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                  isInternalUser(user) ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-gray-100 text-gray-700 border-gray-200'
                }`}>
                  {orgLabel}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-0.5">{user.designation || '—'}</p>
              <p className="text-sm text-gray-500">{user.department || '—'}</p>
              <div className="flex items-center gap-1 mt-2 text-gray-500">
                <span className={`w-2 h-2 rounded-full ${
                  user.status === 'online' ? 'bg-green-500' : user.status === 'away' ? 'bg-yellow-500' : user.status === 'busy' ? 'bg-red-500' : user.status === 'vacation' ? 'bg-purple-500' : user.status === 'out_of_office' ? 'bg-blue-400' : 'bg-gray-300'
                }`} />
                <span className="text-xs font-medium capitalize">{user.status}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <Mail size={18} className="text-gray-400 shrink-0" />
              <span className="text-sm text-gray-700 truncate">{user.email}</span>
            </div>
            {user.reporting_to_user && (
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <UserIcon size={18} className="text-gray-400 shrink-0" />
                <span className="text-sm text-gray-700">Reports to: <strong>{user.reporting_to_user.name}</strong></span>
              </div>
            )}
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <Building2 size={18} className="text-gray-400 shrink-0" />
              <span className="text-sm text-gray-700">Role: <strong>{user.role}</strong></span>
            </div>
          </div>

          {/* Work: assigned tasks */}
          <div>
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
              <Briefcase size={16} /> Work
            </h3>
            <p className="text-xs text-gray-500 mb-2">{activeTasks.length} active task(s) assigned</p>
            {assignedTasks.length > 0 ? (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {assignedTasks.slice(0, 8).map(t => (
                  <div key={t.id} className="flex items-center justify-between p-2 bg-white border border-gray-100 rounded-lg text-sm">
                    <span className="font-medium text-gray-900 truncate">{t.title}</span>
                    <span className="text-xs text-gray-500 shrink-0 ml-2">{t.status} · {t.dueDate}</span>
                  </div>
                ))}
                {assignedTasks.length > 8 && <p className="text-xs text-gray-400">+{assignedTasks.length - 8} more</p>}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No tasks assigned</p>
            )}
          </div>

          {/* Attendance link */}
          {onNavigate && (
            <button
              onClick={() => { onNavigate('attendance'); onClose(); }}
              className="w-full flex items-center justify-between p-3 bg-indigo-50 text-indigo-700 rounded-xl font-medium hover:bg-indigo-100 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Clock size={18} /> Attendance
              </span>
              <ChevronRight size={18} />
            </button>
          )}

          {isSelf && onNavigate && (
            <button
              onClick={() => { onNavigate('settings'); onClose(); }}
              className="w-full flex items-center justify-between p-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
            >
              <span>Edit My Profile (Settings)</span>
              <ChevronRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDetailModal;
