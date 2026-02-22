
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Task, Status, Priority, TaskType, User, Subtask, Comment, Tag, Attachment, Sprint, KanbanColumn } from '../types';
import { api } from '../lib/api';
import { X, CheckSquare, Square, Send, Paperclip, Calendar, User as UserIcon, Tag as TagIcon, MoreHorizontal, Clock, Play, Pause, Plus, Trash2, File as FileIcon, Image as ImageIcon, Download, Link2 } from 'lucide-react';

interface TaskDetailModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  tags: Tag[];
  tasks?: Task[];
  sprints?: Sprint[];
  columns?: KanbanColumn[];
  currentUser: User;
  onUpdate: (taskId: string, updates: Partial<Task>) => void;
  onOpenUserDetail?: (user: User) => void;
}

const STORY_POINTS = [1, 2, 3, 5, 8, 13, 21];

const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ task, isOpen, onClose, users, tags, tasks = [], sprints = [], columns = [], currentUser, onUpdate, onOpenUserDetail }) => {
  // 1. Hooks must be called unconditionally at the top level
  const [commentText, setCommentText] = useState('');
  const [manualTimeInput, setManualTimeInput] = useState('');
  const [isAddingTime, setIsAddingTime] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [showTagSelector, setShowTagSelector] = useState(false);
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [sprintsForProject, setSprintsForProject] = useState<Sprint[]>(sprints);
  const [mentionFilter, setMentionFilter] = useState('');
  const [mentionStartPos, setMentionStartPos] = useState(0);
  const commentInputRef = useRef<HTMLTextAreaElement>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: any;
    if (isOpen && task?.timerStartedAt) {
        interval = setInterval(() => setCurrentTime(Date.now()), 1000);
    }
    return () => clearInterval(interval);
  }, [isOpen, task?.timerStartedAt]);

  useEffect(() => {
      if (!isOpen) setShowTagSelector(false);
  }, [isOpen]);

  useEffect(() => {
      if (sprints?.length) setSprintsForProject(sprints);
      else if (isOpen && task?.projectId) {
          api.get<Sprint[]>(`/sprints?projectId=${task.projectId}`).then(setSprintsForProject).catch(() => setSprintsForProject([]));
      } else setSprintsForProject([]);
  }, [isOpen, task?.projectId, sprints]);

  // Safe usage of useMemo with null checks
  const totalMinutes = useMemo(() => {
    if (!task) return 0;
    let base = task.timeSpent || 0;
    if (task.timerStartedAt) {
        const diff = Date.now() - task.timerStartedAt;
        base += diff / (1000 * 60);
    }
    return Math.max(0, Math.floor(base));
  }, [task?.timeSpent, task?.timerStartedAt, currentTime]);

  const filteredMentionUsers = useMemo(() => {
    if (!showMentionDropdown) return [];
    return users.filter(u =>
      u.name.toLowerCase().includes(mentionFilter) && u.id !== currentUser.id
    ).slice(0, 5);
  }, [users, mentionFilter, showMentionDropdown, currentUser.id]);

  const statusOptions = useMemo(() => {
    if (columns?.length) {
      return columns.map(c => ({ value: c.id, label: c.title }));
    }
    const statusValues = Object.values(Status);
    const opts = statusValues.map(s => ({ value: s, label: s }));
    if (task?.status && !statusValues.includes(task.status as any)) {
      opts.push({ value: task.status, label: task.status });
    }
    return opts;
  }, [columns, task?.status]);

  // Early return AFTER all hooks
  if (!isOpen || !task) return null;

  const displayStatus = statusOptions.some(o => o.value === task.status) ? task.status : (statusOptions[0]?.value ?? Status.TODO);

  // Helper functions and render logic
  const handleToggleSubtask = (subtaskId: string) => {
    const subtasks = task.subtasks || [];
    const updatedSubtasks = subtasks.map(st => 
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    onUpdate(task.id, { subtasks: updatedSubtasks });
  };

  const handleAddSubtask = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.currentTarget.value.trim()) {
      const newSubtask: Subtask = {
        id: `st${Date.now()}`,
        title: e.currentTarget.value,
        completed: false
      };
      onUpdate(task.id, { subtasks: [...(task.subtasks || []), newSubtask] });
      e.currentTarget.value = '';
    }
  };

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    const mentionIds = (commentText.match(/@\[([^\]]+)\]\(([^)]+)\)/g) || []).map(m => {
      const id = m.match(/\(([^)]+)\)$/)?.[1];
      return id;
    }).filter(Boolean) as string[];
    const plainText = commentText.replace(/@\[([^\]]+)\]\(([^)]+)\)/g, '@$1');
    const newComment: Comment = {
      id: `c${Date.now()}`,
      userId: currentUser.id,
      text: plainText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mentionIds: mentionIds.length ? mentionIds : undefined
    };
    onUpdate(task.id, { comments: [...(task.comments || []), newComment] });
    setCommentText('');
    setShowMentionDropdown(false);
  };

  const handleCommentChange = (value: string) => {
    setCommentText(value);
    const cursorPos = commentInputRef.current?.selectionStart ?? value.length;
    const textBeforeCursor = value.slice(0, cursorPos);
    const atMatch = textBeforeCursor.match(/@(\w*)$/);
    if (atMatch) {
      setShowMentionDropdown(true);
      setMentionFilter(atMatch[1].toLowerCase());
      setMentionStartPos(cursorPos - atMatch[0].length);
    } else {
      setShowMentionDropdown(false);
    }
  };

  const insertMention = (user: User) => {
    const before = commentText.slice(0, mentionStartPos);
    const after = commentText.slice(commentInputRef.current?.selectionStart ?? commentText.length);
    const token = `@[${user.name}](${user.id})`;
    const newText = before + token + ' ' + after;
    setCommentText(newText);
    setShowMentionDropdown(false);
    setTimeout(() => commentInputRef.current?.focus(), 0);
  };

  const renderCommentText = (text: string) => {
    const parts = text.split(/(@[A-Za-z][A-Za-z0-9\s]*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        const name = part.slice(1).trim();
        const user = users.find(u => u.name.toLowerCase() === name.toLowerCase() || u.name.toLowerCase().startsWith(name.toLowerCase()));
        if (user && onOpenUserDetail) {
          return (
            <button key={i} type="button" onClick={() => onOpenUserDetail(user)} className="font-semibold text-indigo-600 hover:underline mx-0.5">
              @{user.name}
            </button>
          );
        }
        return <span key={i} className="font-semibold text-indigo-600">@{name}</span>;
      }
      return <span key={i}>{part}</span>;
    });
  };

  const handleToggleTag = (tagName: string) => {
      const currentTags = task.tags || [];
      const newTags = currentTags.includes(tagName) 
          ? currentTags.filter(t => t !== tagName)
          : [...currentTags, tagName];
      onUpdate(task.id, { tags: newTags });
  };

  // Attachment Logic
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const type = file.type.startsWith('image/') ? 'image' : 'file';
          const newAttachment: Attachment = {
              id: `att-${Date.now()}`,
              type: type as 'image' | 'file',
              url: URL.createObjectURL(file), // Mock URL for demo
              name: file.name,
              size: (file.size / 1024 / 1024).toFixed(2) + ' MB'
          };
          onUpdate(task.id, { attachments: [...(task.attachments || []), newAttachment] });
      }
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteAttachment = (attachmentId: string) => {
      const updatedAttachments = (task.attachments || []).filter(a => a.id !== attachmentId);
      onUpdate(task.id, { attachments: updatedAttachments });
  };

  const formatTimeDisplay = (mins: number) => {
    const safeMins = isNaN(mins) ? 0 : mins;
    const h = Math.floor(safeMins / 60);
    const m = Math.floor(safeMins % 60);
    const s = Math.floor((safeMins * 60) % 60);
    
    if (task.timerStartedAt) {
         return `${h}h ${m}m ${s}s`;
    }
    return `${h}h ${m}m`;
  };

  const toggleTimer = () => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newComments = [...(task.comments || [])];

    if (task.timerStartedAt) {
        // Stop Timer
        const diff = Date.now() - task.timerStartedAt;
        const addedMinutes = diff / (1000 * 60);
        
        const h = Math.floor(addedMinutes / 60);
        const m = Math.floor(addedMinutes % 60);
        const s = Math.floor((addedMinutes * 60) % 60);
        const durationStr = `${h > 0 ? `${h}h ` : ''}${m}m ${s}s`;

        const logComment: Comment = {
            id: `log-${Date.now()}`,
            userId: currentUser.id,
            text: `⏱️ Stopped timer. Logged ${durationStr}.`,
            timestamp: timestamp
        };
        newComments.push(logComment);

        onUpdate(task.id, {
            timeSpent: (task.timeSpent || 0) + addedMinutes,
            timerStartedAt: undefined,
            comments: newComments
        });
    } else {
        // Start Timer
        const logComment: Comment = {
            id: `log-${Date.now()}`,
            userId: currentUser.id,
            text: `⏱️ Started timer.`,
            timestamp: timestamp
        };
        newComments.push(logComment);

        onUpdate(task.id, {
            timerStartedAt: Date.now(),
            comments: newComments
        });
    }
  };

  const handleManualAdd = () => {
    const mins = parseFloat(manualTimeInput);
    if (!isNaN(mins) && mins > 0) {
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const newComments = [...(task.comments || [])];

        const h = Math.floor(mins / 60);
        const m = Math.floor(mins % 60);
        const durationStr = `${h > 0 ? `${h}h ` : ''}${m}m`;

        const logComment: Comment = {
            id: `log-${Date.now()}`,
            userId: currentUser.id,
            text: `📝 Manually logged ${durationStr}.`,
            timestamp: timestamp
        };
        newComments.push(logComment);

        onUpdate(task.id, {
            timeSpent: (task.timeSpent || 0) + mins,
            comments: newComments
        });
    }
    setManualTimeInput('');
    setIsAddingTime(false);
  };

  const getPriorityColor = (p: Priority) => {
    switch (p) {
        case Priority.CRITICAL: return 'bg-red-100 text-red-700 border-red-200';
        case Priority.HIGH: return 'bg-orange-100 text-orange-700 border-orange-200';
        case Priority.MEDIUM: return 'bg-blue-100 text-blue-700 border-blue-200';
        case Priority.LOW: return 'bg-gray-100 text-gray-700 border-gray-200';
        default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getTaskTypeStyle = (type?: TaskType) => {
    switch (type) {
      case TaskType.EPIC: return 'bg-purple-100 text-purple-700 border-purple-200';
      case TaskType.STORY: return 'bg-green-100 text-green-700 border-green-200';
      case TaskType.BUG: return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  const getTagColor = (name: string) => {
      const tagDef = tags.find(t => t.name === name);
      return tagDef ? { bg: tagDef.color + '20', text: tagDef.color } : { bg: '#F3F4F6', text: '#6B7280' };
  };

  const getUser = (id: string) => users.find(u => u.id === id);

  const subtasks = task.subtasks || [];
  const comments = task.comments || [];
  const tagsList = task.tags || [];
  const attachments = task.attachments || [];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md" onClick={onClose}>
      <div className="bg-white rounded-[32px] w-full max-w-5xl h-[90vh] lg:h-[85vh] shadow-2xl flex flex-col lg:flex-row overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
        
        {/* Main Content */}
        <div className="flex-1 flex flex-col border-r border-gray-100 bg-white min-h-0 order-2 lg:order-1">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center space-x-3 text-sm text-gray-500">
               <span className="px-2 py-0.5 rounded bg-gray-100 font-mono text-xs border border-gray-200">{task.id?.toUpperCase()}</span>
            </div>
            {/* Mobile Close Button */}
            <button onClick={onClose} className="p-2 lg:hidden hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
                 <X size={24} />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-8 scroll-mask-bottom">
            <h1 className="text-3xl font-bold text-gray-900 mb-6 leading-tight">{task.title}</h1>
            
            <div className="mb-8">
               <h3 className="text-sm font-bold text-gray-900 mb-2">Description</h3>
               <div className="prose prose-sm max-w-none text-gray-600">
                  <p>{task.description || 'No description provided.'}</p>
               </div>
            </div>

            <div className="mb-8">
               <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-900">Subtasks</h3>
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                        {subtasks.filter(s => s.completed).length} / {subtasks.length} Done
                    </span>
               </div>
               
               <div className="space-y-2 mb-3">
                   {subtasks.map(st => (
                       <div key={st.id} className="flex items-start group">
                           <button 
                                onClick={() => handleToggleSubtask(st.id)}
                                className={`mt-0.5 mr-3 flex-shrink-0 transition-colors ${st.completed ? 'text-google-green' : 'text-gray-300 group-hover:text-gray-400'}`}
                           >
                               {st.completed ? <CheckSquare size={18} /> : <Square size={18} />}
                           </button>
                           <span className={`text-sm ${st.completed ? 'text-gray-400 line-through' : 'text-gray-700'}`}>{st.title}</span>
                       </div>
                   ))}
               </div>
               <div className="flex items-center text-gray-400 pl-7">
                  <span className="mr-2 text-xl font-light">+</span>
                  <input 
                    type="text" 
                    placeholder="Add a subtask..." 
                    className="flex-1 bg-transparent outline-none text-sm py-1 placeholder-gray-400 text-gray-700"
                    onKeyDown={handleAddSubtask}
                  />
               </div>
            </div>

            <div className="pt-8 border-t border-gray-100">
               <h3 className="text-sm font-bold text-gray-900 mb-4">Activity & Comments</h3>
               
               <div className="space-y-6 mb-6">
                   {comments.length > 0 ? comments.map(comment => {
                       const user = getUser(comment.userId);
                       const isSystemLog = comment.text.includes('⏱️') || comment.text.includes('📝');
                       return (
                           <div key={comment.id} className="flex gap-4">
                               <img src={user?.avatar || 'https://ui-avatars.com/api/?name=User'} alt={user?.name || 'Unknown User'} className="w-8 h-8 rounded-full border border-gray-200 mt-1" />
                               <div>
                                   <div className="flex items-center gap-2 mb-1">
                                       <span className="font-semibold text-gray-900 text-sm">{user?.name || 'Unknown User'}</span>
                                       <span className="text-xs text-gray-400">{comment.timestamp}</span>
                                   </div>
                                   <p className={`text-sm px-3 py-2 rounded-xl rounded-tl-none ${isSystemLog ? 'bg-indigo-50 text-indigo-800 border border-indigo-100' : 'bg-gray-50 text-gray-700'}`}>
                                       {renderCommentText(comment.text)}
                                   </p>
                               </div>
                           </div>
                       )
                   }) : (
                       <p className="text-sm text-gray-400 italic">No activity yet.</p>
                   )}
               </div>

               <div className="flex gap-4">
                  <img src={currentUser?.avatar || 'https://ui-avatars.com/api/?name=User'} alt="Me" className="w-8 h-8 rounded-full border border-gray-200" />
                  <div className="flex-1">
                      <div className="relative">
                          <textarea 
                             ref={commentInputRef}
                             value={commentText}
                             onChange={(e) => handleCommentChange(e.target.value)}
                             placeholder="Write a comment... Use @ to mention someone"
                             className="w-full bg-white border border-gray-200 rounded-2xl p-3 pr-10 text-sm focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 outline-none resize-none transition-all shadow-sm"
                             rows={2}
                          />
                          {showMentionDropdown && (
                            <div className="absolute left-0 right-0 bottom-full mb-1 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50 max-h-40 overflow-y-auto">
                              {filteredMentionUsers.length ? filteredMentionUsers.map(u => (
                                <button key={u.id} type="button" onClick={() => insertMention(u)} className="w-full text-left px-3 py-2 hover:bg-indigo-50 flex items-center gap-2 text-sm text-gray-900">
                                  <img src={u.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(u.name || 'User')} alt="" className="w-6 h-6 rounded-full" />
                                  <span>{u.name}</span>
                                  <span className="text-gray-400 text-xs">{u.designation || u.department}</span>
                                </button>
                              )) : (
                                <p className="px-3 py-2 text-sm text-gray-500">No matching users</p>
                              )}
                            </div>
                          )}
                          <button type="button" className="absolute right-3 bottom-3 text-gray-400 hover:text-indigo-600 transition-colors" onClick={() => fileInputRef.current?.click()}>
                              <Paperclip size={18} />
                          </button>
                      </div>
                      <div className="flex justify-end mt-2">
                          <button 
                            onClick={handleAddComment}
                            disabled={!commentText.trim()}
                            className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
                          >
                              Comment
                          </button>
                      </div>
                  </div>
               </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-80 bg-gray-50 flex flex-col border-l border-gray-100 min-h-0 order-1 lg:order-2 max-h-[40vh] lg:max-h-full">
             <div className="p-4 lg:p-6 border-b border-gray-100 flex justify-between items-center bg-white sticky top-0 z-10">
                 <div className="flex items-center space-x-2">
                     <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500" onClick={() => fileInputRef.current?.click()} title="Attach File"><Paperclip size={20} /></button>
                     <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"><MoreHorizontal size={20} /></button>
                 </div>
                 {/* Desktop Close Button */}
                 <button onClick={onClose} className="p-2 hover:bg-red-50 hover:text-red-500 rounded-lg text-gray-400 transition-colors hidden lg:block">
                     <X size={20} />
                 </button>
             </div>

             <div className="p-6 space-y-8 flex-1 overflow-y-auto scroll-mask-bottom">
                 <div>
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block">Status</label>
                     <select 
                        value={displayStatus}
                        onChange={(e) => onUpdate(task.id, { status: e.target.value })}
                        className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 outline-none focus:border-indigo-500"
                     >
                         {statusOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                     </select>
                 </div>

                 <div>
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block">Assignee</label>
                     <div
                       className={`flex items-center p-2 bg-white rounded-xl border border-gray-200 shadow-sm ${task.assignee && onOpenUserDetail ? 'cursor-pointer hover:border-indigo-300 transition-colors' : ''}`}
                       onClick={() => task.assignee && onOpenUserDetail?.(task.assignee)}
                       role={task.assignee && onOpenUserDetail ? 'button' : undefined}
                     >
                        <img src={task.assignee?.avatar || 'https://ui-avatars.com/api/?name=Unassigned'} alt="Assignee" className="w-8 h-8 rounded-full" />
                        <span className="ml-3 text-sm font-medium text-gray-700">{task.assignee?.name || 'Unassigned'}</span>
                     </div>
                 </div>

                 <div>
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block">Type</label>
                     <select
                         value={task.taskType ?? TaskType.TASK}
                         onChange={(e) => onUpdate(task.id, { taskType: e.target.value as TaskType })}
                         className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold border cursor-pointer ${getTaskTypeStyle(task.taskType)}`}
                     >
                         {Object.values(TaskType).map(t => <option key={t} value={t}>{t}</option>)}
                     </select>
                 </div>

                 <div>
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block">Priority</label>
                     <div className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold border ${getPriorityColor(task.priority)}`}>
                         {task.priority}
                     </div>
                 </div>

                 {task.projectId && sprintsForProject.length > 0 && (
                 <div>
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block">Sprint</label>
                     <select value={task.sprintId ?? ''} onChange={(e) => onUpdate(task.id, { sprintId: e.target.value || undefined })}
                         className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 outline-none focus:border-indigo-500">
                         <option value="">Backlog</option>
                         {sprintsForProject.map(s => <option key={s.id} value={s.id}>{s.name} ({s.status})</option>)}
                     </select>
                 </div>
                 )}

                 <div>
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block">Story Points</label>
                     <select value={task.storyPoints ?? ''} onChange={(e) => onUpdate(task.id, { storyPoints: e.target.value ? +e.target.value : undefined })}
                         className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 outline-none focus:border-indigo-500">
                         <option value="">—</option>
                         {STORY_POINTS.map(p => <option key={p} value={p}>{p}</option>)}
                     </select>
                 </div>

                 <div>
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block flex items-center gap-1"><Link2 size={12} /> Blocked By</label>
                     <div className="space-y-2">
                         {(task.blockedByIds || []).map(blockedId => {
                             const blockedTask = tasks.find(t => t.id === blockedId);
                             return (
                                 <div key={blockedId} className="flex items-center justify-between px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
                                     <span className="text-sm font-medium text-amber-900 truncate flex-1">{blockedTask?.title || blockedId}</span>
                                     <button type="button" onClick={() => onUpdate(task.id, { blockedByIds: (task.blockedByIds || []).filter(id => id !== blockedId) })} className="p-1 text-amber-600 hover:text-red-600 hover:bg-red-50 rounded">×</button>
                                 </div>
                             );
                         })}
                         <select value="" onChange={(e) => {
                             const id = e.target.value;
                             if (!id) return;
                             const current = task.blockedByIds || [];
                             if (!current.includes(id) && id !== task.id) onUpdate(task.id, { blockedByIds: [...current, id] });
                             e.target.value = '';
                         }} className="w-full bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-sm font-medium text-gray-600 outline-none focus:border-indigo-500">
                             <option value="">+ Add task</option>
                             {tasks.filter(t => t.id !== task.id && !(task.blockedByIds || []).includes(t.id)).map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                         </select>
                     </div>
                 </div>
                 
                 {/* Attachments Section */}
                 <div>
                     <div className="flex justify-between items-center mb-3">
                         <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Attachments</label>
                         <button onClick={() => fileInputRef.current?.click()} className="text-indigo-600 hover:text-indigo-700">
                             <Plus size={16} />
                         </button>
                         <input type="file" ref={fileInputRef} hidden onChange={handleFileUpload} />
                     </div>
                     
                     <div className="space-y-2">
                         {attachments.length > 0 ? attachments.map(att => (
                             <div key={att.id} className="group flex items-center p-2 bg-white border border-gray-200 rounded-xl hover:border-indigo-200 transition-all shadow-sm">
                                 {att.type === 'image' ? (
                                     <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                                         <img src={att.url} alt={att.name} className="w-full h-full object-cover" />
                                     </div>
                                 ) : (
                                     <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0 text-gray-500">
                                         <FileIcon size={20} />
                                     </div>
                                 )}
                                 <div className="ml-3 flex-1 min-w-0">
                                     <p className="text-sm font-medium text-gray-700 truncate">{att.name}</p>
                                     <p className="text-xs text-gray-400">{att.size}</p>
                                 </div>
                                 <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                                     <a href={att.url} download={att.name} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Download">
                                         <Download size={14} />
                                     </a>
                                     <button onClick={() => handleDeleteAttachment(att.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                                         <Trash2 size={14} />
                                     </button>
                                 </div>
                             </div>
                         )) : (
                             <div className="text-center py-4 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-gray-400 text-xs">
                                 No attachments
                             </div>
                         )}
                     </div>
                 </div>

                 {/* Time Tracking Section */}
                 <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block">Time Tracking</label>
                    <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                         <div className="flex justify-between items-center mb-4">
                             <span className="text-2xl font-mono font-bold text-gray-900">{formatTimeDisplay(totalMinutes)}</span>
                             <div className={`w-3 h-3 rounded-full ${task.timerStartedAt ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`}></div>
                         </div>
                         
                         <div className="flex gap-2">
                             <button 
                                onClick={toggleTimer}
                                className={`flex-1 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                                    task.timerStartedAt 
                                    ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' 
                                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200'
                                }`}
                             >
                                 {task.timerStartedAt ? <Pause size={16}/> : <Play size={16}/>}
                                 {task.timerStartedAt ? 'Stop' : 'Start'}
                             </button>
                             <button 
                                onClick={() => setIsAddingTime(!isAddingTime)}
                                className={`p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors ${isAddingTime ? 'bg-gray-100 text-gray-900' : 'text-gray-500'}`}
                                title="Add Manual Time"
                             >
                                 <Plus size={18} />
                             </button>
                         </div>

                         {isAddingTime && (
                             <div className="mt-3 flex gap-2 animate-fade-in">
                                 <input 
                                    type="number" 
                                    placeholder="Mins" 
                                    value={manualTimeInput}
                                    onChange={(e) => setManualTimeInput(e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-100"
                                    autoFocus
                                    onKeyDown={(e) => e.key === 'Enter' && handleManualAdd()}
                                 />
                                 <button 
                                    onClick={handleManualAdd}
                                    className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-sm font-bold hover:bg-gray-800"
                                 >
                                    Add
                                 </button>
                             </div>
                         )}
                    </div>
                 </div>

                 <div>
                     <div className="flex justify-between items-center mb-3">
                         <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Tags</label>
                         <button 
                            onClick={() => setShowTagSelector(!showTagSelector)}
                            className="text-indigo-600 hover:text-indigo-700"
                         >
                             <Plus size={16} />
                         </button>
                     </div>
                     
                     <div className="flex gap-1 flex-wrap mb-2">
                         {tagsList.map(tagName => {
                             const colors = getTagColor(tagName);
                             return (
                                 <span 
                                    key={tagName} 
                                    style={{ backgroundColor: colors.bg, color: colors.text }}
                                    className="px-2 py-1 rounded-lg text-xs font-bold flex items-center"
                                 >
                                     {tagName}
                                     {showTagSelector && (
                                         <button onClick={() => handleToggleTag(tagName)} className="ml-1 hover:text-red-500"><X size={12}/></button>
                                     )}
                                 </span>
                             )
                         })}
                         {tagsList.length === 0 && <span className="text-xs text-gray-400 italic">No tags</span>}
                     </div>

                     {showTagSelector && (
                         <div className="bg-white border border-gray-200 rounded-xl p-2 shadow-lg animate-fade-in max-h-40 overflow-y-auto">
                             {tags.map(tag => (
                                 <div 
                                    key={tag.id}
                                    onClick={() => handleToggleTag(tag.name)}
                                    className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded-lg cursor-pointer"
                                 >
                                     <div className={`w-4 h-4 rounded border flex items-center justify-center ${tagsList.includes(tag.name) ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300'}`}>
                                         {tagsList.includes(tag.name) && <CheckSquare size={12} className="text-white" />}
                                     </div>
                                     <span 
                                        style={{ color: tag.color }}
                                        className="text-xs font-bold"
                                     >
                                         {tag.name}
                                     </span>
                                 </div>
                             ))}
                         </div>
                     )}
                 </div>

                 <div>
                     <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 block">Details</label>
                     <div className="space-y-3">
                         <div className="flex items-center text-sm text-gray-600">
                             <Calendar size={16} className="mr-3 text-gray-400" />
                             <span className="flex-1">Due Date</span>
                             <span className="font-medium">{task.dueDate || 'N/A'}</span>
                         </div>
                     </div>
                 </div>
             </div>
        </div>
      </div>
    </div>
  );
};

export default TaskDetailModal;
