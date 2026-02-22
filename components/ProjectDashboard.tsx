import React, { useState, useEffect } from 'react';
import { Project, Task, User, KanbanColumn, Tag, UserRole, Priority, Sprint } from '../types';
import { api } from '../lib/api';
import KanbanBoard from './KanbanBoard';
import TaskModal from './TaskModal';
import TaskDetailModal from './TaskDetailModal';
import ProjectOverviewTab from './ProjectOverviewTab';
import ProjectBacklogView from './ProjectBacklogView';
import GanttView from './GanttView';
import SprintsView from './SprintsView';
import { ChevronLeft, ChevronDown, LayoutGrid, List, Layers, Calendar, Zap } from 'lucide-react';

interface ProjectDashboardProps {
  projectId: string;
  currentUser: User;
  users: User[];
  tags: Tag[];
  onBack: () => void;
  onSwitchProject?: (projectId: string) => void;
  /** When set (e.g. from Critical Flags), Kanban board opens with this priority filter */
  initialPriorityFilter?: Priority | null;
}

const ProjectDashboard: React.FC<ProjectDashboardProps> = ({ projectId, currentUser, users, tags, onBack, onSwitchProject, initialPriorityFilter }) => {
  const [project, setProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [columns, setColumns] = useState<KanbanColumn[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [modalColumnId, setModalColumnId] = useState<string>('');
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [addStageError, setAddStageError] = useState<string | null>(null);
  const [projectTab, setProjectTab] = useState<'overview' | 'board' | 'backlog' | 'sprints' | 'timeline'>('board');
  const [sprints, setSprints] = useState<Sprint[]>([]);

  const canSwitchProject = [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.PROJECT_MANAGER].includes(String(currentUser.role) as UserRole);

  useEffect(() => {
    const load = async () => {
      try {
        const [proj, cols] = await Promise.all([
          api.get<Project & { tasks?: Task[]; columns?: KanbanColumn[] }>(`/projects/${projectId}`),
          api.get<KanbanColumn[]>(`/kanban/columns/${projectId}`)
        ]);
        setProject(proj);
        setColumns(cols);
        const [tasksData, sprintsData] = await Promise.all([
          api.get<Task[]>(`/tasks?projectId=${projectId}`),
          api.get<Sprint[]>(`/sprints?projectId=${projectId}`).catch(() => [])
        ]);
        setTasks(tasksData);
        setSprints(sprintsData);
      } catch (_) {
        setProject(null);
        setColumns([]);
        setTasks([]);
        setSprints([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [projectId]);

  useEffect(() => {
    if (!canSwitchProject || !onSwitchProject) return;
    api.get<Project[]>('/projects').then(setProjects).catch(() => setProjects([]));
  }, [canSwitchProject, onSwitchProject]);

  const refreshTasks = async () => {
    try {
      const data = await api.get<Task[]>(`/tasks?projectId=${projectId}`);
      setTasks(data);
    } catch (_) {}
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
      if (selectedTask?.id === taskId) setSelectedTask(prev => prev ? { ...prev, status: newStatus } : null);
    } catch (_) {}
  };

  const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
    try {
      const task = tasks.find(t => t.id === taskId);
      if (updates.comments && updates.comments.length! > (task?.comments?.length || 0)) {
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
      if (updates.assignee !== undefined) (payload as any).assigneeId = updates.assignee?.id ?? null;
      await api.put(`/tasks/${taskId}`, payload);
      const updated = { ...task, ...updates } as Task;
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      if (selectedTask?.id === taskId) setSelectedTask(updated);
    } catch (_) {}
  };

  const handleCreateTask = async (newTask: Partial<Task>) => {
    try {
      const col = columns.find(c => c.id === modalColumnId) || columns[0];
      const task = await api.post<Task>('/tasks', {
        ...newTask,
        projectId,
        status: col?.id || columns[0]?.id,
        assigneeId: newTask.assignee?.id,
        subtasks: newTask.subtasks,
        storyPoints: newTask.storyPoints
      });
      setTasks(prev => [...prev, task]);
    } catch (_) {}
  };

  const handleAddColumn = async (title: string) => {
    setAddStageError(null);
    try {
      const col = await api.post<KanbanColumn>('/kanban/columns', { title, projectId });
      setColumns(prev => [...prev, col]);
    } catch (e) {
      setAddStageError(e instanceof Error ? e.message : 'Failed to add stage');
    }
  };

  const handleRemoveColumn = async (columnId: string) => {
    try {
      await api.delete(`/kanban/columns/${columnId}`);
      setColumns(prev => prev.filter(c => c.id !== columnId));
      refreshTasks();
    } catch (_) {}
  };

  const handleEditColumn = async (columnId: string, updates: { title?: string; color?: string; text?: string }) => {
    try {
      const updated = await api.put<KanbanColumn>(`/kanban/columns/${columnId}`, updates);
      setColumns(prev => prev.map(c => c.id === columnId ? { ...c, ...updated } : c));
    } catch (_) {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-gray-500">Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Project not found</p>
        <button onClick={onBack} className="mt-4 text-indigo-600 font-medium">Back to Projects</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-500 hover:bg-gray-100 rounded-lg">
          <ChevronLeft size={24} />
        </button>
        {canSwitchProject && onSwitchProject && projects.length > 1 ? (
          <div className="flex flex-col gap-1">
            <div className="relative">
              <button
                onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl hover:border-indigo-300 font-medium text-gray-900"
              >
                {project.name}
                <ChevronDown size={18} className="text-gray-500" />
              </button>
              {showProjectDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowProjectDropdown(false)} />
                  <div className="absolute left-0 top-full mt-1 w-64 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-50 max-h-72 overflow-y-auto">
                    {projects.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => { onSwitchProject(p.id); setShowProjectDropdown(false); }}
                        className={`w-full text-left px-4 py-2.5 hover:bg-gray-50 ${p.id === projectId ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-700'}`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            {project.description && <p className="text-sm text-gray-500">{project.description}</p>}
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
            {project.description && <p className="text-sm text-gray-500">{project.description}</p>}
          </div>
        )}
      </div>
      {addStageError && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{addStageError}</p>}

      <div className="flex gap-2 border-b border-gray-200 mb-4">
        <button
          onClick={() => setProjectTab('overview')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-medium text-sm transition-colors ${projectTab === 'overview' ? 'bg-white border border-b-0 border-gray-200 text-indigo-600 -mb-px' : 'text-gray-600 hover:bg-gray-50'}`}
        >
          <LayoutGrid size={18} /> Overview
        </button>
        <button
          onClick={() => setProjectTab('board')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-medium text-sm transition-colors ${projectTab === 'board' ? 'bg-white border border-b-0 border-gray-200 text-indigo-600 -mb-px' : 'text-gray-600 hover:bg-gray-50'}`}
        >
          <Layers size={18} /> Board
        </button>
        <button
          onClick={() => setProjectTab('backlog')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-medium text-sm transition-colors ${projectTab === 'backlog' ? 'bg-white border border-b-0 border-gray-200 text-indigo-600 -mb-px' : 'text-gray-600 hover:bg-gray-50'}`}
        >
          <List size={18} /> Backlog
        </button>
        <button
          onClick={() => setProjectTab('sprints')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-medium text-sm transition-colors ${projectTab === 'sprints' ? 'bg-white border border-b-0 border-gray-200 text-indigo-600 -mb-px' : 'text-gray-600 hover:bg-gray-50'}`}
        >
          <Zap size={18} /> Sprints
        </button>
        <button
          onClick={() => setProjectTab('timeline')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-medium text-sm transition-colors ${projectTab === 'timeline' ? 'bg-white border border-b-0 border-gray-200 text-indigo-600 -mb-px' : 'text-gray-600 hover:bg-gray-50'}`}
        >
          <Calendar size={18} /> Timeline
        </button>
      </div>

      {projectTab === 'overview' && (
        <ProjectOverviewTab project={project} tasks={tasks} users={users} />
      )}

      {projectTab === 'board' && (
      <KanbanBoard
        tasks={tasks}
        tags={tags}
        currentUser={currentUser}
        updateTaskStatus={handleUpdateTaskStatus}
        onAddTask={(status) => { setModalColumnId(status); setIsTaskModalOpen(true); }}
        onTaskClick={setSelectedTask}
        columns={columns}
        onAddColumn={handleAddColumn}
        onRemoveColumn={handleRemoveColumn}
        onEditColumn={handleEditColumn}
        projectId={projectId}
        initialPriorityFilter={initialPriorityFilter}
      />
      )}

      {projectTab === 'backlog' && (
        <ProjectBacklogView
          tasks={tasks}
          columns={columns}
          onTaskClick={setSelectedTask}
          onAddTask={() => { setModalColumnId(columns[0]?.id || ''); setIsTaskModalOpen(true); }}
        />
      )}

      {projectTab === 'sprints' && (
        <SprintsView projectId={projectId} currentUser={currentUser} tasks={tasks} onRefreshTasks={refreshTasks} onTaskClick={setSelectedTask} />
      )}

      {projectTab === 'timeline' && (
        <GanttView tasks={tasks} onTaskClick={setSelectedTask} />
      )}

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleCreateTask}
        initialStatus={modalColumnId}
        initialDate=""
        currentUser={currentUser}
        users={users}
        tags={tags}
      />

      <TaskDetailModal
        task={selectedTask}
        isOpen={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        users={users}
        tasks={tasks}
        sprints={sprints}
        columns={columns}
        currentUser={currentUser}
        onUpdate={handleUpdateTask}
        tags={tags}
      />
    </div>
  );
};

export default ProjectDashboard;
