import React, { useState, useEffect } from 'react';
import { Sprint, Task, User } from '../types';
import { api } from '../lib/api';
import { Play, Check, Plus, Trash2, Target } from 'lucide-react';

interface SprintsViewProps {
  projectId: string;
  currentUser: User;
  tasks: Task[];
  onRefreshTasks: () => void;
  onTaskClick?: (task: Task) => void;
}

const SprintsView: React.FC<SprintsViewProps> = ({ projectId, currentUser, tasks, onRefreshTasks, onTaskClick }) => {
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newSprint, setNewSprint] = useState({ name: '', startDate: '', endDate: '', goal: '' });

  useEffect(() => {
    api.get<Sprint[]>(`/sprints?projectId=${projectId}`)
      .then(setSprints)
      .catch(() => setSprints([]))
      .finally(() => setLoading(false));
  }, [projectId]);

  const handleCreate = async () => {
    if (!newSprint.name || !newSprint.startDate || !newSprint.endDate) return;
    try {
      await api.post('/sprints', { ...newSprint, projectId });
      const list = await api.get<Sprint[]>(`/sprints?projectId=${projectId}`);
      setSprints(list);
      setShowCreate(false);
      setNewSprint({ name: '', startDate: '', endDate: '', goal: '' });
    } catch (_) {}
  };

  const handleStart = async (id: string) => {
    try {
      await api.post(`/sprints/${id}/start`);
      const list = await api.get<Sprint[]>(`/sprints?projectId=${projectId}`);
      setSprints(list);
      onRefreshTasks();
    } catch (_) {}
  };

  const handleComplete = async (id: string) => {
    try {
      await api.post(`/sprints/${id}/complete`);
      const list = await api.get<Sprint[]>(`/sprints?projectId=${projectId}`);
      setSprints(list);
      onRefreshTasks();
    } catch (_) {}
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/sprints/${id}`);
      setSprints(prev => prev.filter(s => s.id !== id));
      onRefreshTasks();
    } catch (_) {}
  };

  const activeSprint = sprints.find(s => s.status === 'active');
  const totalPoints = (s: Sprint) => (s.tasks || []).reduce((sum, t) => sum + (t.storyPoints || 0), 0);
  const donePoints = (s: Sprint) => (s.tasks || []).filter(t => t.status === 'Done').reduce((sum, t) => sum + (t.storyPoints || 0), 0);

  if (loading) return <div className="py-8 text-center text-gray-500">Loading sprints...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-900">Sprints</h2>
        <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700">
          <Plus size={18} /> New Sprint
        </button>
      </div>

      {showCreate && (
        <div className="bg-white rounded-2xl p-6 border border-gray-200">
          <h3 className="font-bold text-gray-900 mb-4">Create Sprint</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Name</label>
              <input value={newSprint.name} onChange={e => setNewSprint(p => ({ ...p, name: e.target.value }))} placeholder="Sprint 1" className="w-full border border-gray-200 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Goal</label>
              <input value={newSprint.goal} onChange={e => setNewSprint(p => ({ ...p, goal: e.target.value }))} placeholder="Sprint goal" className="w-full border border-gray-200 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Start Date</label>
              <input type="date" value={newSprint.startDate} onChange={e => setNewSprint(p => ({ ...p, startDate: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">End Date</label>
              <input type="date" value={newSprint.endDate} onChange={e => setNewSprint(p => ({ ...p, endDate: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2" />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={handleCreate} disabled={!newSprint.name || !newSprint.startDate || !newSprint.endDate} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold text-sm disabled:opacity-50">Create</button>
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {sprints.map(sprint => (
          <div key={sprint.id} className="bg-white rounded-2xl p-6 border border-gray-200">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-gray-900">{sprint.name}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${sprint.status === 'active' ? 'bg-green-100 text-green-700' : sprint.status === 'completed' ? 'bg-gray-100 text-gray-600' : 'bg-amber-100 text-amber-700'}`}>
                    {sprint.status}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">{sprint.startDate} – {sprint.endDate}</p>
                {sprint.goal && <p className="text-sm text-gray-600 mt-2">{sprint.goal}</p>}
                <p className="text-xs text-gray-400 mt-2">Velocity: {donePoints(sprint)} / {totalPoints(sprint) || 0} pts</p>
              </div>
              <div className="flex gap-2">
                {sprint.status === 'planned' && <button onClick={() => handleStart(sprint.id)} className="p-2 text-green-600 bg-green-50 rounded-lg hover:bg-green-100" title="Start"><Play size={18} /></button>}
                {sprint.status === 'active' && <button onClick={() => handleComplete(sprint.id)} className="p-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100" title="Complete"><Check size={18} /></button>}
                {sprint.status !== 'active' && <button onClick={() => handleDelete(sprint.id)} className="p-2 text-red-600 bg-red-50 rounded-lg hover:bg-red-100"><Trash2 size={18} /></button>}
              </div>
            </div>
            {(sprint.tasks || []).length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs font-bold text-gray-500 mb-2">Tasks in sprint</p>
                <div className="flex flex-wrap gap-2">
                  {(sprint.tasks || []).slice(0, 8).map(t => (
                    <button type="button" key={t.id} onClick={(e) => { e.preventDefault(); onTaskClick?.(t); }} className="px-3 py-1.5 bg-gray-50 rounded-lg text-sm font-medium hover:bg-indigo-50 text-left truncate max-w-[200px]">
                      {t.title} {t.storyPoints ? `(${t.storyPoints})` : ''}
                    </button>
                  ))}
                  {(sprint.tasks || []).length > 8 && <span className="text-xs text-gray-400">+{(sprint.tasks || []).length - 8} more</span>}
                </div>
              </div>
            )}
          </div>
        ))}
        {sprints.length === 0 && !showCreate && (
          <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
            <Target size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">No sprints yet. Create one to start.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SprintsView;
