import React, { useState } from 'react';
import { Task, User, Priority, TaskType, KanbanColumn } from '../types';
import { GripVertical, Calendar, Plus } from 'lucide-react';

interface ProjectBacklogViewProps {
  tasks: Task[];
  columns: KanbanColumn[];
  onTaskClick: (task: Task) => void;
  onAddTask: () => void;
  onReorder?: (taskId: string, newIndex: number) => void;
}

const getPriorityOrder = (p: Priority) => ({ [Priority.CRITICAL]: 3, [Priority.HIGH]: 2, [Priority.MEDIUM]: 1, [Priority.LOW]: 0 }[p] ?? 0);
const getTypeStyle = (type?: TaskType) => {
  switch (type) {
    case TaskType.EPIC: return 'bg-purple-100 text-purple-700 border-purple-200';
    case TaskType.STORY: return 'bg-green-100 text-green-700 border-green-200';
    case TaskType.BUG: return 'bg-red-100 text-red-700 border-red-200';
    default: return 'bg-blue-100 text-blue-700 border-blue-200';
  }
};

const ProjectBacklogView: React.FC<ProjectBacklogViewProps> = ({ tasks, columns, onTaskClick, onAddTask, onReorder }) => {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const sorted = [...tasks].sort((a, b) => {
    const pa = getPriorityOrder(a.priority);
    const pb = getPriorityOrder(b.priority);
    if (pb !== pa) return pb - pa;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedId(taskId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', taskId);
  };
  const handleDragOver = (e: React.DragEvent, taskId: string) => {
    e.preventDefault();
    if (draggedId && draggedId !== taskId) setOverId(taskId);
  };
  const handleDragLeave = () => setOverId(null);
  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    setOverId(null);
    setDraggedId(null);
    if (!draggedId || draggedId === targetId || !onReorder) return;
    const idx = sorted.findIndex(t => t.id === targetId);
    if (idx !== -1) onReorder(draggedId, idx);
  };
  const handleDragEnd = () => { setDraggedId(null); setOverId(null); };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">Prioritized list · Drag to reorder</p>
        <button
          onClick={onAddTask}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700"
        >
          <Plus size={18} /> Add item
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="grid grid-cols-12 gap-2 px-4 py-3 bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase tracking-wider">
          <div className="col-span-1" />
          <div className="col-span-4">Title</div>
          <div className="col-span-1">Type</div>
          <div className="col-span-1">Priority</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2">Assignee</div>
          <div className="col-span-1">Due</div>
        </div>
        {sorted.map((task) => (
          <div
            key={task.id}
            draggable={!!onReorder}
            onDragStart={(e) => handleDragStart(e, task.id)}
            onDragOver={(e) => handleDragOver(e, task.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, task.id)}
            onDragEnd={handleDragEnd}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick(task); }}
            className={`grid grid-cols-12 gap-2 px-4 py-3 border-b border-gray-100 last:border-0 items-center cursor-pointer transition-colors hover:bg-gray-50 ${draggedId === task.id ? 'opacity-50' : ''} ${overId === task.id ? 'bg-indigo-50 border-l-4 border-l-indigo-500' : ''}`}
          >
            <div className="col-span-1 text-gray-400 cursor-grab active:cursor-grabbing">
              <GripVertical size={18} />
            </div>
            <div className="col-span-4 font-medium text-gray-900 truncate">{task.title}</div>
            <div className="col-span-1">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getTypeStyle(task.taskType)}`}>
                {task.taskType ?? TaskType.TASK}
              </span>
            </div>
            <div className="col-span-1 text-xs font-medium text-gray-600">{task.priority}</div>
            <div className="col-span-2 text-xs text-gray-600">
              {columns.find(c => c.id === task.status)?.title || task.status}
            </div>
            <div className="col-span-2 flex items-center gap-1.5">
              {task.assignee ? (
                <>
                  <img src={task.assignee.avatar} className="w-5 h-5 rounded-full" alt="" />
                  <span className="text-xs text-gray-700 truncate">{task.assignee.name.split(' ')[0]}</span>
                </>
              ) : (
                <span className="text-xs text-gray-400">—</span>
              )}
            </div>
            <div className="col-span-1 text-xs text-gray-500 flex items-center gap-1">
              <Calendar size={12} /> {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
            </div>
          </div>
        ))}
      </div>
      {sorted.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
          <p className="text-gray-500 font-medium">No items in backlog</p>
          <button onClick={onAddTask} className="mt-3 text-indigo-600 font-medium hover:underline">Add first item</button>
        </div>
      )}
    </div>
  );
};

export default ProjectBacklogView;
