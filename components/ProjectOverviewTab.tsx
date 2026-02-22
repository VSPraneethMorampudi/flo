import React from 'react';
import { Project, Task, User, Status, Priority } from '../types';
import { Calendar, Users, FolderKanban, AlertCircle, CheckCircle2, Clock } from 'lucide-react';

interface ProjectOverviewTabProps {
  project: Project;
  tasks: Task[];
  users: User[];
}

const ProjectOverviewTab: React.FC<ProjectOverviewTabProps> = ({ project, tasks, users }) => {
  const byStatus = tasks.reduce((acc, t) => {
    const s = t.status || 'To Do';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const doneCount = tasks.filter(t => t.status === Status.DONE).length;
  const criticalCount = tasks.filter(t => t.priority === Priority.CRITICAL && t.status !== Status.DONE).length;
  const assigneeIds = new Set(tasks.map(t => t.assignee?.id).filter(Boolean));
  const stakeholders = users.filter(u => assigneeIds.has(u.id));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-bold text-gray-900 mb-2">Description</h2>
        <p className="text-gray-600">{project.description || 'No description provided.'}</p>
      </div>

      {(project.startDate || project.endDate || project.status) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {project.startDate && (
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <Calendar size={20} className="text-indigo-600" />
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase">Start</p>
                <p className="text-sm font-medium text-gray-900">{new Date(project.startDate).toLocaleDateString()}</p>
              </div>
            </div>
          )}
          {project.endDate && (
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <Calendar size={20} className="text-indigo-600" />
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase">End</p>
                <p className="text-sm font-medium text-gray-900">{new Date(project.endDate).toLocaleDateString()}</p>
              </div>
            </div>
          )}
          {project.status && (
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <span className="text-xs font-bold text-gray-500 uppercase">Status</span>
              <span className="text-sm font-medium text-gray-900">{project.status}</span>
            </div>
          )}
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
          <FolderKanban size={20} /> Task summary
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-white border border-gray-200 rounded-xl">
            <p className="text-2xl font-bold text-gray-900">{tasks.length}</p>
            <p className="text-xs text-gray-500">Total</p>
          </div>
          <div className="p-4 bg-green-50 border border-green-100 rounded-xl flex items-center gap-3">
            <CheckCircle2 size={24} className="text-green-600" />
            <div>
              <p className="text-2xl font-bold text-green-700">{doneCount}</p>
              <p className="text-xs text-green-600">Done</p>
            </div>
          </div>
          <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-center gap-3">
            <Clock size={24} className="text-amber-600" />
            <div>
              <p className="text-2xl font-bold text-amber-700">{tasks.length - doneCount}</p>
              <p className="text-xs text-amber-600">In progress</p>
            </div>
          </div>
          <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3">
            <AlertCircle size={24} className="text-red-600" />
            <div>
              <p className="text-2xl font-bold text-red-700">{criticalCount}</p>
              <p className="text-xs text-red-600">Critical</p>
            </div>
          </div>
        </div>
        {Object.keys(byStatus).length > 0 && (
          <div className="mt-4 p-4 bg-gray-50 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-2">By status</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(byStatus).map(([status, count]) => (
                <span key={status} className="px-3 py-1 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700">
                  {status}: {count}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {stakeholders.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
            <Users size={20} /> Key stakeholders
          </h2>
          <div className="flex flex-wrap gap-3">
            {stakeholders.map(u => (
              <div key={u.id} className="flex items-center gap-2 p-2 bg-white border border-gray-200 rounded-xl">
                <img src={u.avatar} alt="" className="w-8 h-8 rounded-full" />
                <div>
                  <p className="text-sm font-medium text-gray-900">{u.name}</p>
                  <p className="text-xs text-gray-500">{u.designation || u.department}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectOverviewTab;
