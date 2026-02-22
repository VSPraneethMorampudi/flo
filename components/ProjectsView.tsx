import React, { useState, useEffect } from 'react';
import { Project, User, UserRole, Priority } from '../types';
import { api } from '../lib/api';
import { FolderKanban, Plus, ArrowRight, LayoutGrid, Trash2, Layers, CheckSquare } from 'lucide-react';

interface ProjectsViewProps {
  currentUser: User;
  onSelectProject: (projectId: string) => void;
  /** When set (e.g. from Critical Flags), show banner and pass to project board when opened */
  priorityFilter?: Priority | null;
}

const ProjectsView: React.FC<ProjectsViewProps> = ({ currentUser, onSelectProject, priorityFilter }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  const canManage = [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.PROJECT_MANAGER, UserRole.TEAM_LEAD].includes(currentUser.role);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.get<Project[]>('/projects');
        setProjects(data);
      } catch (e) {
        console.error('Failed to load projects:', e);
        setProjects([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleCreate = async () => {
    if (!newProjectName.trim()) return;
    setCreateError(null);
    try {
      const created = await api.post<Project & { id: string }>('/projects', { name: newProjectName.trim(), description: newProjectDesc.trim() });
      const project = { id: created.id, name: created.name, description: created.description || '', taskCount: 0, columnCount: 4 };
      setProjects(prev => [...prev, project]);
      setIsCreateModalOpen(false);
      setNewProjectName('');
      setNewProjectDesc('');
      onSelectProject(created.id);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to create project';
      setCreateError(msg === 'Not Found' 
        ? 'Backend not reachable. Start the server: cd server && npm start' 
        : msg);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Delete this project and all its tasks?')) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects(prev => prev.filter(p => p.id !== id));
    } catch (_) {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-gray-500">Loading projects...</div>
      </div>
    );
  }

  const totalTasks = projects.reduce((sum, p) => sum + (p.taskCount ?? 0), 0);
  const totalStages = projects.reduce((sum, p) => sum + (p.columnCount ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Project Directory</h1>
          <p className="text-gray-500 mt-1">Select a project to view its Progress Board, or create a new one</p>
          {priorityFilter && (
            <p className="mt-2 text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 inline-block">
              Showing: <strong>{priorityFilter}</strong> priority — board will open with this filter applied
            </p>
          )}
        </div>
        <button
          onClick={() => { setIsCreateModalOpen(true); setCreateError(null); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors"
        >
          <Plus size={20} /> New Project
        </button>
      </div>

      {/* Dashboard stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
            <FolderKanban size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{projects.length}</p>
            <p className="text-sm text-gray-500">Projects</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center text-green-600">
            <CheckSquare size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{totalTasks}</p>
            <p className="text-sm text-gray-500">Action Items</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600">
            <Layers size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{totalStages}</p>
            <p className="text-sm text-gray-500">Workflow Stages</p>
          </div>
        </div>
      </div>

      {projects.length > 0 && (
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Active Projects</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map(project => (
          <div
            key={project.id}
            onClick={() => onSelectProject(project.id)}
            className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-lg hover:border-indigo-200 transition-all cursor-pointer group"
          >
            <div className="flex justify-between items-start">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                <FolderKanban size={24} />
              </div>
              {canManage && (
                <button
                  onClick={(e) => handleDelete(e, project.id)}
                  className="p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
            <h3 className="font-bold text-gray-900 mt-4">{project.name}</h3>
            {project.description && (
              <p className="text-sm text-gray-500 mt-1 line-clamp-2">{project.description}</p>
            )}
            <div className="flex items-center gap-4 mt-4 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <LayoutGrid size={16} /> {project.taskCount ?? 0} tasks
              </span>
              <span>{project.columnCount ?? 0} stages</span>
            </div>
            <div className="mt-4 flex items-center text-indigo-600 font-medium text-sm">
              Open
              <ArrowRight size={16} className="ml-1" />
            </div>
          </div>
        ))}
        </div>
      </div>
      )}

      {projects.length === 0 && (
        <div className="text-center py-16 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
          <FolderKanban size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 font-medium">No projects yet</p>
          <p className="text-sm text-gray-400 mt-1">Create a project to get started</p>
          <button
            onClick={() => { setIsCreateModalOpen(true); setCreateError(null); }}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700"
          >
            New Project
          </button>
        </div>
      )}

      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => { setIsCreateModalOpen(false); setCreateError(null); }}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-gray-900 mb-4">New Project</h2>
            {createError && <p className="mb-4 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{createError}</p>}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Project Name</label>
                <input
                  type="text"
                  value={newProjectName}
                  onChange={e => setNewProjectName(e.target.value)}
                  placeholder="e.g. Narla Loco Shed"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
                <textarea
                  value={newProjectDesc}
                  onChange={e => setNewProjectDesc(e.target.value)}
                  placeholder="Brief project description"
                  rows={3}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setIsCreateModalOpen(false)} className="flex-1 py-2.5 border border-gray-200 rounded-xl font-medium text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={handleCreate} disabled={!newProjectName.trim()} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50">
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectsView;
