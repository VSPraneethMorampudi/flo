import React, { useMemo, useState, useEffect } from 'react';
import { Task, Project, User, Status, Priority } from '../types';
import { Search, FolderKanban, Users, FileText, X, Bookmark, Trash2 } from 'lucide-react';

const SAVED_FILTERS_KEY = 'flowqet_savedFilters';

interface SavedFilter {
  id: string;
  name: string;
  assigneeId: string;
  status: string;
  projectId: string;
  priority: string;
}

interface GlobalSearchPanelProps {
  query: string;
  assigneeId: string;
  status: string;
  projectId: string;
  priority: string;
  onAssigneeChange: (id: string) => void;
  onStatusChange: (s: string) => void;
  onProjectChange: (id: string) => void;
  onPriorityChange: (p: string) => void;
  tasks: Task[];
  projects: Project[];
  users: User[];
  onTaskClick: (task: Task) => void;
  onProjectClick: (projectId: string) => void;
  onUserClick: (user: User) => void;
  onClose: () => void;
  isOpen?: boolean;
}

const GlobalSearchPanel: React.FC<GlobalSearchPanelProps> = ({
  query, assigneeId, status, projectId, priority,
  onAssigneeChange, onStatusChange, onProjectChange, onPriorityChange,
  tasks, projects, users, onTaskClick, onProjectClick, onUserClick, onClose, isOpen = false
}) => {
  const q = query.trim().toLowerCase();
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_FILTERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  const [saveName, setSaveName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(savedFilters)); } catch (_) {}
  }, [savedFilters]);

  const applyFilter = (f: SavedFilter) => {
    onAssigneeChange(f.assigneeId);
    onStatusChange(f.status);
    onProjectChange(f.projectId);
    onPriorityChange(f.priority);
  };
  const saveCurrent = () => {
    if (!saveName.trim()) return;
    setSavedFilters(prev => [...prev, { id: `sf${Date.now()}`, name: saveName.trim(), assigneeId, status, projectId, priority }]);
    setSaveName('');
    setShowSaveInput(false);
  };
  const deleteFilter = (id: string) => setSavedFilters(prev => prev.filter(f => f.id !== id));

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchQuery = !q || t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q);
      const matchAssignee = !assigneeId || t.assignee?.id === assigneeId;
      const matchStatus = !status || t.status === status;
      const matchProject = !projectId || t.projectId === projectId;
      const matchPriority = !priority || t.priority === priority;
      return matchQuery && matchAssignee && matchStatus && matchProject && matchPriority;
    }).slice(0, 15);
  }, [tasks, q, assigneeId, status, projectId, priority]);

  const filteredProjects = useMemo(() => {
    if (!q) return [];
    return projects.filter(p =>
      p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)
    ).slice(0, 5);
  }, [projects, q]);

  const filteredUsers = useMemo(() => {
    if (!q) return [];
    return users.filter(u =>
      u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.designation || '').toLowerCase().includes(q)
    ).slice(0, 5);
  }, [users, q]);

  const hasFilters = assigneeId || status || projectId || priority || q;
  const showPanel = hasFilters || isOpen;

  if (!showPanel) return null;

  return (
    <div className="absolute left-4 right-4 md:left-8 md:right-auto md:max-w-2xl top-full mt-2 z-50 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden animate-fade-in-up">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <span className="text-sm font-bold text-gray-500 uppercase tracking-wide">Filters</span>
        <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg">
          <X size={18} />
        </button>
      </div>
      {savedFilters.length > 0 && (
        <div className="px-4 py-2 border-b border-gray-100">
          <p className="text-xs font-bold text-gray-500 mb-2 flex items-center gap-1"><Bookmark size={12} /> Saved</p>
          <div className="flex flex-wrap gap-2">
            {savedFilters.map(f => (
              <div key={f.id} className="flex items-center gap-1 bg-gray-50 rounded-lg px-2 py-1">
                <button type="button" onClick={() => applyFilter(f)} className="text-sm font-medium text-indigo-600 hover:underline">{f.name}</button>
                <button type="button" onClick={() => deleteFilter(f.id)} className="p-0.5 text-gray-400 hover:text-red-500"><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
        </div>
      )}
      {showSaveInput ? (
        <div className="px-4 py-2 border-b border-gray-100 flex gap-2 items-center">
          <input value={saveName} onChange={e => setSaveName(e.target.value)} placeholder="Filter name" className="flex-1 text-sm border rounded-lg px-2 py-1" onKeyDown={e => e.key === 'Enter' && saveCurrent()} />
          <button type="button" onClick={saveCurrent} disabled={!saveName.trim()} className="text-sm font-bold text-indigo-600 disabled:opacity-50">Save</button>
          <button type="button" onClick={() => { setShowSaveInput(false); setSaveName(''); }} className="text-sm text-gray-500">Cancel</button>
        </div>
      ) : (
        <div className="px-4 py-2 border-b border-gray-100">
          <button type="button" onClick={() => setShowSaveInput(true)} className="text-xs font-bold text-indigo-600 flex items-center gap-1"><Bookmark size={12} /> Save current filter</button>
        </div>
      )}
      <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Assignee</label>
          <select
            value={assigneeId}
            onChange={e => onAssigneeChange(e.target.value)}
            className="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Status</label>
          <select
            value={status}
            onChange={e => onStatusChange(e.target.value)}
            className="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All</option>
            {Object.values(Status).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Project</label>
          <select
            value={projectId}
            onChange={e => onProjectChange(e.target.value)}
            className="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">Priority</label>
          <select
            value={priority}
            onChange={e => onPriorityChange(e.target.value)}
            className="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All</option>
            {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="max-h-80 overflow-y-auto p-4 pt-0 space-y-4">
        {filteredTasks.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <FileText size={14} /> Tasks ({filteredTasks.length})
            </h4>
            <ul className="space-y-1">
              {filteredTasks.map(t => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick(t); }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-3 text-sm"
                  >
                    <span className="font-medium text-gray-900 truncate flex-1">{t.title}</span>
                    <span className="text-xs text-gray-500 shrink-0">{t.priority}</span>
                    <span className="text-xs text-gray-400 shrink-0">{t.assignee?.name?.split(' ')[0] || '—'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {filteredProjects.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <FolderKanban size={14} /> Projects
            </h4>
            <ul className="space-y-1">
              {filteredProjects.map(p => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onProjectClick(p.id)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-2 text-sm font-medium text-gray-900"
                  >
                    {p.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {filteredUsers.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <Users size={14} /> People
            </h4>
            <ul className="space-y-1">
              {filteredUsers.map(u => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => onUserClick(u)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-gray-50 flex items-center gap-2 text-sm"
                  >
                    <img src={u.avatar} alt="" className="w-6 h-6 rounded-full" />
                    <span className="font-medium text-gray-900">{u.name}</span>
                    <span className="text-xs text-gray-500 truncate">{u.designation || u.department}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {hasFilters && filteredTasks.length === 0 && filteredProjects.length === 0 && filteredUsers.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-6">No results. Try different filters or search.</p>
        )}
      </div>
    </div>
  );
};

export default GlobalSearchPanel;
