
import React, { useState, useEffect, useMemo } from 'react';
import { Task, Status, Priority, TaskType, User, UserRole, Tag as TagType } from '../types';
import { X, Sparkles, Calendar, Tag, User as UserIcon, ChevronDown, Building2 } from 'lucide-react';
import { generateTaskDescription } from '../services/aiService';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Partial<Task>) => void;
  initialStatus?: Status;
  initialDate?: string;
  currentUser: User;
  users: User[];
  tags: TagType[];
}

const TaskModal: React.FC<TaskModalProps> = ({ isOpen, onClose, onSave, initialStatus, initialDate, currentUser, users, tags }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>(Priority.MEDIUM);
  const [taskType, setTaskType] = useState<TaskType>(TaskType.TASK);
  const [dueDate, setDueDate] = useState<string>('');
  const [assigneeId, setAssigneeId] = useState<string>('unassigned');
  const [selectedDepartment, setSelectedDepartment] = useState<string>(currentUser.department);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [storyPoints, setStoryPoints] = useState<number | ''>('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
      if (isOpen) {
          setTitle('');
          setDescription('');
          setPriority(Priority.MEDIUM);
          setTaskType(TaskType.TASK);
          setDueDate(initialDate || new Date().toISOString().split('T')[0]);
          setAssigneeId('unassigned'); // Default to unassigned
          setSelectedDepartment(currentUser.department);
          setSelectedTags([]);
          setStoryPoints('');
      }
  }, [isOpen, initialDate, currentUser]);

  // Permission Logic
  const canAssignAnyUser = currentUser.role === UserRole.SUPER_ADMIN || currentUser.role === UserRole.ADMIN;
  const isManagerOrLead = currentUser.role === UserRole.MANAGER || currentUser.role === UserRole.PROJECT_MANAGER || currentUser.role === UserRole.TEAM_LEAD;

  // Filter users based on permission
  const availableUsers = useMemo(() => {
      if (canAssignAnyUser) return users;
      if (isManagerOrLead) {
          return users.filter(u => u.department === currentUser.department);
      }
      return [currentUser]; // Employees can only assign to themselves (or leave unassigned for team pick up if allowed)
  }, [currentUser, users, canAssignAnyUser, isManagerOrLead]);

  // Unique departments for Admins
  const departments = useMemo(() => {
      const depts = new Set(users.map(u => u.department));
      return Array.from(depts);
  }, [users]);

  if (!isOpen) return null;

  const handleAiGenerate = async () => {
    if (!title) return;
    setIsGenerating(true);
    const generatedDesc = await generateTaskDescription(title);
    setDescription(generatedDesc);
    setIsGenerating(false);
  };

  const toggleTag = (tagName: string) => {
      setSelectedTags(prev => 
        prev.includes(tagName) 
        ? prev.filter(t => t !== tagName) 
        : [...prev, tagName]
      );
  };

  const handleSubmit = () => {
    const assignedUser = users.find(u => u.id === assigneeId);
    
    // Determine department:
    // 1. If assigned to a user, use that user's department.
    // 2. If unassigned, use the selected department (Admin) or current user's department.
    const finalDepartment = assignedUser ? assignedUser.department : (canAssignAnyUser ? selectedDepartment : currentUser.department);

    onSave({
      title,
      description,
      priority,
      taskType,
      status: initialStatus || Status.TODO,
      dueDate: dueDate,
      tags: selectedTags.length > 0 ? selectedTags : [finalDepartment], // Default to department if empty
      assignee: assignedUser, // undefined if 'unassigned'
      department: finalDepartment,
      storyPoints: storyPoints === '' ? undefined : Number(storyPoints)
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-[32px] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl shadow-gray-900/20 animate-fade-in-up overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center p-6 border-b border-gray-100 shrink-0">
          <h2 className="text-xl font-bold text-gray-900">Create New Task</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-6 overflow-y-auto">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Task Title</label>
                <input 
                    type="text" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full text-lg font-semibold border-b-2 border-gray-200 focus:border-indigo-600 outline-none py-2 px-1 bg-transparent transition-colors placeholder-gray-300"
                    placeholder="e.g., Implement User Authentication"
                    autoFocus
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Assign To</label>
                     <div className="relative">
                        <select
                            value={assigneeId}
                            onChange={(e) => setAssigneeId(e.target.value)}
                            className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all cursor-pointer"
                        >
                            <option value="unassigned">Unassigned (Team Task)</option>
                            <optgroup label="Users">
                                {availableUsers.map((u) => (
                                    <option key={u.id} value={u.id}>{u.name} {u.id === currentUser.id ? '(Me)' : ''}</option>
                                ))}
                            </optgroup>
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-500">
                            <UserIcon size={16} />
                        </div>
                    </div>
                </div>

                {/* Department Selection for Admins when Unassigned */}
                {assigneeId === 'unassigned' && canAssignAnyUser && (
                    <div className="animate-fade-in">
                         <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Allocate to Team</label>
                         <div className="relative">
                            <select
                                value={selectedDepartment}
                                onChange={(e) => setSelectedDepartment(e.target.value)}
                                className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all cursor-pointer"
                            >
                                {departments.map((d) => (
                                    <option key={d} value={d}>{d}</option>
                                ))}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-500">
                                <Building2 size={16} />
                            </div>
                        </div>
                    </div>
                )}

                <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Type</label>
                     <select
                         value={taskType}
                         onChange={(e) => setTaskType(e.target.value as TaskType)}
                         className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all cursor-pointer"
                     >
                         {Object.values(TaskType).map((t) => (
                             <option key={t} value={t}>{t}</option>
                         ))}
                     </select>
                </div>

                <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Priority</label>
                     <div className="relative">
                        <select
                            value={priority}
                            onChange={(e) => setPriority(e.target.value as Priority)}
                            className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all cursor-pointer"
                        >
                            {Object.values(Priority).map((p) => (
                                <option key={p} value={p}>{p}</option>
                            ))}
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-500">
                            <ChevronDown size={16} />
                        </div>
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Due Date</label>
                    <div className="relative">
                        <input 
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-indigo-100 transition-all"
                        />
                        <Calendar size={16} className="absolute left-3 top-3 text-gray-500" />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Story Points</label>
                    <select value={storyPoints} onChange={e => setStoryPoints(e.target.value === '' ? '' : Number(e.target.value))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-indigo-100">
                        <option value="">—</option>
                        {[1,2,3,5,8,13,21].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                </div>
            </div>

            <div>
                 <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Tags</label>
                 <div className="flex flex-wrap gap-2">
                     {tags.map(tag => (
                         <button
                            key={tag.id}
                            onClick={() => toggleTag(tag.name)}
                            style={{ 
                                backgroundColor: selectedTags.includes(tag.name) ? tag.color + '20' : '#F3F4F6', 
                                color: selectedTags.includes(tag.name) ? tag.color : '#6B7280',
                                borderColor: selectedTags.includes(tag.name) ? tag.color + '40' : 'transparent'
                            }}
                            className={`px-3 py-1.5 rounded-lg text-sm font-bold border transition-all ${!selectedTags.includes(tag.name) && 'hover:bg-gray-200'}`}
                         >
                             {tag.name}
                         </button>
                     ))}
                 </div>
            </div>

            <div>
                 <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-gray-700">Description</label>
                    <button 
                        onClick={handleAiGenerate}
                        disabled={!title || isGenerating}
                        className={`flex items-center text-xs font-bold px-3 py-1.5 rounded-full transition-all ${
                            !title 
                            ? 'text-gray-300 bg-gray-100 cursor-not-allowed'
                            : 'text-white bg-gradient-to-r from-google-blue to-purple-500 shadow-md shadow-blue-200 hover:shadow-lg'
                        }`}
                    >
                        {isGenerating ? (
                            <>
                                <span className="animate-spin mr-2">✨</span> Generating...
                            </>
                        ) : (
                            <>
                                <Sparkles size={14} className="mr-1.5" /> AI Generate
                            </>
                        )}
                    </button>
                 </div>
                 <textarea 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={6}
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl p-4 text-gray-700 text-sm focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 outline-none transition-all resize-none"
                    placeholder="Add a detailed description..."
                 />
            </div>
        </div>

        <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex justify-end space-x-4 shrink-0">
            <button 
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl text-gray-600 font-medium hover:bg-gray-200 transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={handleSubmit}
                disabled={!title}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
                Create Task
            </button>
        </div>
      </div>
    </div>
  );
};

export default TaskModal;
