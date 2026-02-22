
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Task, Status, Priority, TaskType, User, UserRole, Tag, KanbanColumn } from '../types';
import { Plus, MoreHorizontal, Calendar, Filter, CheckSquare, MessageSquare, Lock, Users, ArrowUpAZ, ArrowDownAZ, ArrowUpDown, Eye, Layout, GripHorizontal, Columns, ChevronLeft, ChevronRight, List, Trash2, Pencil } from 'lucide-react';
interface KanbanBoardProps {
  tasks: Task[];
  tags: Tag[];
  currentUser: User;
  updateTaskStatus: (taskId: string, newStatus: Status) => void;
  onAddTask: (status: Status) => void;
  onTaskClick: (task: Task) => void;
  columns: KanbanColumn[];
  onAddColumn: (title: string) => void;
  onRemoveColumn?: (columnId: string) => void;
  onEditColumn?: (columnId: string, updates: { title?: string; color?: string; text?: string }) => void;
  projectId?: string;
  /** When set (e.g. from Critical Flags), board opens with this priority filter applied */
  initialPriorityFilter?: Priority | null;
}

type SortOption = 'dueDate' | 'priority' | 'creation';
type SortDirection = 'asc' | 'desc';

const KanbanBoard: React.FC<KanbanBoardProps> = ({ tasks, tags, currentUser, updateTaskStatus, onAddTask, onTaskClick, columns, onAddColumn, onRemoveColumn, onEditColumn, projectId, initialPriorityFilter }) => {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [activeDropZone, setActiveDropZone] = useState<Status | null>(null);
  const [compactMode, setCompactMode] = useState(false);
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  
  // Container ref for scrolling
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Scroll State
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  
  // Refs for scrolling logic
  const scrollSpeed = useRef<number>(0);
  const scrollAnimationFrame = useRef<number | null>(null);

  // Filtering State
  const [filterPriority, setFilterPriority] = useState<string>(initialPriorityFilter ?? 'All');
  const [filterUser, setFilterUser] = useState<string>('All');
  const [visibleStatuses, setVisibleStatuses] = useState<Status[]>(columns.map(c => c.id));
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  // Sorting State
  const [sortBy, setSortBy] = useState<SortOption>('dueDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Add Column State
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');
  // Edit Column State
  const [editingColumn, setEditingColumn] = useState<KanbanColumn | null>(null);
  const [editColumnTitle, setEditColumnTitle] = useState('');

  // RBAC LOGIC - use String() for robust comparison (API may return string)
  const role = String(currentUser.role || '');
  const isAdmin = role === UserRole.SUPER_ADMIN || role === UserRole.ADMIN;
  const isManagerOrLead = role === UserRole.MANAGER || role === UserRole.PROJECT_MANAGER || role === UserRole.TEAM_LEAD;
  const canManageStages = isAdmin || role === UserRole.MANAGER || role === UserRole.PROJECT_MANAGER;

  const canEditTask = (task: Task) => {
    if (isAdmin) return true;
    if (isManagerOrLead && (task.department === currentUser.department || task.assignee?.department === currentUser.department)) return true;
    if (task.assignee?.id === currentUser.id) return true;
    return false;
  };

  const handleAddColumnSubmit = () => {
      if (newColumnTitle.trim()) {
          onAddColumn(newColumnTitle.trim());
          setNewColumnTitle('');
          setIsAddingColumn(false);
      }
  };

  const handleEditColumnSubmit = () => {
      if (editingColumn && editColumnTitle.trim() && onEditColumn) {
          onEditColumn(editingColumn.id, { title: editColumnTitle.trim() });
          setEditingColumn(null);
          setEditColumnTitle('');
      }
  };

  // Sync visibleStatuses when columns change (e.g. new stage added)
  useEffect(() => {
      const columnIds = columns.map(c => c.id);
      setVisibleStatuses(prev => {
          const newIds = columnIds.filter(id => !prev.includes(id));
          return newIds.length > 0 ? [...prev, ...newIds] : prev;
      });
  }, [columns]);

  // Apply initial priority filter (e.g. from Critical Flags on dashboard)
  useEffect(() => {
      if (initialPriorityFilter != null) setFilterPriority(initialPriorityFilter);
  }, [initialPriorityFilter]);

  // --- Scroll Handlers ---

  const checkScrollability = () => {
      if (containerRef.current) {
          const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
          // Use a small buffer (1px) for float calculation errors
          setCanScrollLeft(scrollLeft > 0);
          setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
      }
  };

  useEffect(() => {
      checkScrollability();
      window.addEventListener('resize', checkScrollability);
      return () => window.removeEventListener('resize', checkScrollability);
  }, [columns, visibleStatuses]); // Re-check if columns change

  const scrollContainer = (direction: 'left' | 'right') => {
      if (containerRef.current) {
          const scrollAmount = 300; // Approx one column width
          containerRef.current.scrollBy({
              left: direction === 'left' ? -scrollAmount : scrollAmount,
              behavior: 'smooth'
          });
      }
  };

  // Enable mouse wheel horizontal scrolling
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;

      // Check if we are scrolling inside a vertical scrollable column
      let target = e.target as HTMLElement;
      let isVerticallyScrollable = false;

      while (target && target !== container) {
        // Check if element has vertical scroll
        const style = window.getComputedStyle(target);
        const overflowY = style.overflowY;
        const isScrollable = (overflowY === 'auto' || overflowY === 'scroll') && target.scrollHeight > target.clientHeight;

        if (isScrollable) {
            isVerticallyScrollable = true;
            break;
        }
        target = target.parentElement as HTMLElement;
      }

      if (!isVerticallyScrollable) {
        // Map vertical scroll to horizontal
        e.preventDefault();
        container.scrollLeft += e.deltaY;
        checkScrollability(); // Update arrows immediately
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    // Also listen to standard scroll event to update arrows
    container.addEventListener('scroll', checkScrollability);

    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('scroll', checkScrollability);
    };
  }, []);

  // --- Drag & Drop Handlers ---

  // Global scroll listener for dragging using RequestAnimationFrame for smoothness
  useEffect(() => {
    if (!draggedTaskId) {
        // Cleanup if drag ends
        scrollSpeed.current = 0;
        if (scrollAnimationFrame.current) {
            cancelAnimationFrame(scrollAnimationFrame.current);
            scrollAnimationFrame.current = null;
        }
        return;
    }

    const handleWindowDragOver = (e: DragEvent) => {
        // Using preventDefault in the capture phase listener helps ensure the event keeps firing in some browsers
        e.preventDefault(); 
        
        const { clientX } = e;
        const windowWidth = window.innerWidth;
        
        // Active area width in pixels from edge of the SCREEN
        const threshold = 300; 
        const maxSpeed = 25; // Max pixels per frame

        if (clientX < threshold) {
            // Scroll Left
            const intensity = Math.max(0, 1 - (clientX / threshold)); // 0 to 1
            scrollSpeed.current = -1 * (4 + intensity * maxSpeed); // Base speed 4
        } else if (clientX > windowWidth - threshold) {
            // Scroll Right
            const distance = Math.max(0, windowWidth - clientX);
            const intensity = Math.max(0, 1 - (distance / threshold));
            scrollSpeed.current = 4 + intensity * maxSpeed;
        } else {
            scrollSpeed.current = 0;
        }
    };

    const scrollLoop = () => {
        if (scrollSpeed.current !== 0 && containerRef.current) {
            containerRef.current.scrollLeft += scrollSpeed.current;
            checkScrollability(); // Update arrows during drag scroll
        }
        scrollAnimationFrame.current = requestAnimationFrame(scrollLoop);
    };

    // Use capture: true to ensure we receive events even if bubbled up from children that stop propagation
    window.addEventListener('dragover', handleWindowDragOver, { capture: true });
    
    // Start loop
    scrollLoop();

    return () => {
        window.removeEventListener('dragover', handleWindowDragOver, { capture: true });
        if (scrollAnimationFrame.current) {
            cancelAnimationFrame(scrollAnimationFrame.current);
            scrollAnimationFrame.current = null;
        }
    };
  }, [draggedTaskId]);

  const handleDragStart = (e: React.DragEvent, task: Task) => {
    if (!canEditTask(task)) {
        e.preventDefault();
        return;
    }
    setDraggedTaskId(task.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  };

  const handleDragEnd = () => {
      setDraggedTaskId(null);
      setActiveDropZone(null);
      scrollSpeed.current = 0;
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping within this zone
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragEnter = (status: Status) => {
      if (draggedTaskId) {
          setActiveDropZone(status);
      }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) {
        return;
    }
    setActiveDropZone(null);
  };

  const handleDrop = (e: React.DragEvent, status: Status) => {
    e.preventDefault();
    setActiveDropZone(null);
    if (draggedTaskId) {
      updateTaskStatus(draggedTaskId, status);
      setDraggedTaskId(null);
    }
  };

  // --- Helpers ---
  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case Priority.CRITICAL: return 'bg-red-50 text-red-600 border border-red-100';
      case Priority.HIGH: return 'bg-orange-50 text-orange-600 border border-orange-100';
      case Priority.MEDIUM: return 'bg-blue-50 text-blue-600 border border-blue-100';
      case Priority.LOW: return 'bg-gray-50 text-gray-600 border border-gray-100';
      default: return 'bg-gray-50 text-gray-600';
    }
  };

  const getTaskTypeStyle = (type?: TaskType) => {
    switch (type) {
      case TaskType.EPIC: return { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' };
      case TaskType.STORY: return { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' };
      case TaskType.BUG: return { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' };
      case TaskType.TASK:
      default: return { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' };
    }
  };

  const getDueDateStatus = (dateStr: string) => {
      if (!dateStr) return { color: 'bg-gray-50 text-gray-500 border-gray-200' };
      const today = new Date();
      today.setHours(0,0,0,0);
      const due = new Date(dateStr);
      due.setHours(0,0,0,0);
      
      if (isNaN(due.getTime())) return { color: 'bg-gray-50 text-gray-500 border-gray-200' };

      if (due < today) return { color: 'bg-red-50 text-red-600 border-red-200' };
      if (due.getTime() === today.getTime()) return { color: 'bg-orange-50 text-orange-600 border-orange-200' };
      return { color: 'bg-gray-50 text-gray-500 border-gray-200' }; 
  };

  const getTagColor = (name: string) => {
      const tagDef = tags.find(t => t.name === name);
      return tagDef ? { bg: tagDef.color + '20', text: tagDef.color, border: tagDef.color + '30' } : { bg: '#F3F4F6', text: '#6B7280', border: '#E5E7EB' };
  };

  const toggleStatusVisibility = (status: Status) => {
      setVisibleStatuses(prev => 
        prev.includes(status) 
        ? prev.filter(s => s !== status) 
        : [...prev, status]
      );
  };

  // --- Filtering & Sorting Logic ---
  const filteredAndSortedTasks = useMemo(() => {
      // 1. Filter by Role Visibility
      let result = tasks.filter(task => {
        if (isAdmin) return true;
        if (isManagerOrLead) {
            return task.department === currentUser.department || task.assignee?.department === currentUser.department;
        }
        return task.assignee?.id === currentUser.id || (!task.assignee && task.department === currentUser.department);
      });

      // 2. Filter by Controls
      result = result.filter(task => {
          if (filterPriority !== 'All' && task.priority !== filterPriority) return false;
          
          if (filterUser !== 'All') {
              if (filterUser === 'Unassigned') {
                  return !task.assignee;
              }
              return task.assignee?.id === filterUser;
          }
          return true;
      });

      // 3. Sort
      result.sort((a, b) => {
          let valA, valB;

          switch (sortBy) {
              case 'priority':
                  const pMap: Record<string, number> = { [Priority.CRITICAL]: 3, [Priority.HIGH]: 2, [Priority.MEDIUM]: 1, [Priority.LOW]: 0 };
                  valA = pMap[a.priority] || 0;
                  valB = pMap[b.priority] || 0;
                  break;
              case 'creation':
                  valA = parseInt(a.id.substring(1)) || 0;
                  valB = parseInt(b.id.substring(1)) || 0;
                  break;
              case 'dueDate':
              default:
                  valA = new Date(a.dueDate).getTime();
                  valB = new Date(b.dueDate).getTime();
                  break;
          }

          if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
          if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
          return 0;
      });

      return result;
  }, [tasks, filterPriority, filterUser, sortBy, sortDirection, isAdmin, isManagerOrLead, currentUser]);


  return (
    <div className="h-full flex flex-col" onDragOver={handleDragOver}>
       <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-6 gap-4 shrink-0">
        <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Task Board</h1>
            <p className="text-gray-500 text-sm mt-1">
                {filteredAndSortedTasks.length} issues visible 
                {!isAdmin && <span className="text-xs bg-gray-100 px-2 py-0.5 rounded ml-2">Filtered by Role</span>}
            </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full xl:w-auto">
           
           {/* Sorting Controls */}
           <div className="flex items-center bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
                <button 
                    onClick={() => setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                    className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-indigo-600 transition-colors"
                    title={sortDirection === 'asc' ? 'Ascending' : 'Descending'}
                >
                    {sortDirection === 'asc' ? <ArrowUpAZ size={16} /> : <ArrowDownAZ size={16} />}
                </button>
                <div className="w-px h-4 bg-gray-200 mx-1"></div>
                <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="bg-transparent border-none text-xs md:text-sm font-medium text-gray-600 outline-none px-2 py-1.5 cursor-pointer"
                >
                    <option value="dueDate">Due Date</option>
                    <option value="priority">Priority</option>
                    <option value="creation">Created</option>
                </select>
           </div>

           {/* View Toggle: Board / List */}
           <div className="flex items-center bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
                <button 
                    onClick={() => setViewMode('board')}
                    className={`p-2 rounded-lg transition-colors ${viewMode === 'board' ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}
                    title="Board View"
                >
                    <Layout size={18} />
                </button>
                <button 
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}
                    title="List View"
                >
                    <List size={18} />
                </button>
           </div>

           {/* Compact Mode (Board only) */}
           {viewMode === 'board' && (
           <button 
                onClick={() => setCompactMode(!compactMode)}
                className={`p-2 rounded-xl border transition-colors ${compactMode ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                title="Compact Mode"
           >
               <GripHorizontal size={18} />
           </button>
           )}

           {/* Filters */}
           <div className="flex items-center bg-white border border-gray-200 rounded-xl p-1 shadow-sm relative flex-1 xl:flex-none overflow-x-auto">
              <Filter size={16} className="ml-2 text-gray-400 shrink-0" />
              
              {/* Status Filter Dropdown */}
              <div className="relative shrink-0">
                  <button 
                    onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                    className="flex items-center px-2 py-1.5 text-xs md:text-sm font-medium text-gray-600 hover:text-indigo-600 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                      Cols <Eye size={14} className="ml-1.5 opacity-50"/>
                  </button>
                  {showStatusDropdown && (
                      <div className="absolute top-10 left-0 w-48 bg-white border border-gray-100 shadow-xl rounded-xl p-2 z-50 animate-fade-in-up">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 px-2">Show Columns</p>
                          {columns.map(col => (
                              <label key={col.id} className="flex items-center px-2 py-1.5 hover:bg-gray-50 rounded-lg cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    checked={visibleStatuses.includes(col.id)}
                                    onChange={() => toggleStatusVisibility(col.id)}
                                    className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 mr-2"
                                  />
                                  <span className="text-sm text-gray-700">{col.title}</span>
                              </label>
                          ))}
                      </div>
                  )}
                  {showStatusDropdown && <div className="fixed inset-0 z-40" onClick={() => setShowStatusDropdown(false)}></div>}
              </div>

              <div className="w-px h-4 bg-gray-200 mx-1 shrink-0"></div>
              
              <select 
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="bg-transparent border-none text-xs md:text-sm font-medium text-gray-600 outline-none px-2 py-1.5 cursor-pointer shrink-0"
              >
                  <option value="All">All Priorities</option>
                  {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
              </select>
           </div>
        </div>
      </div>

      {/* List View */}
      {viewMode === 'list' && (
        <div className="flex-1 flex flex-col gap-4">
          <div className="flex justify-end">
            <button 
              onClick={() => onAddTask(Status.TODO)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors"
            >
              <Plus size={18} /> Add Task
            </button>
          </div>
        <div className="flex-1 overflow-auto bg-white rounded-2xl border border-gray-200 shadow-sm">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Task</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Priority</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Assignee</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Due Date</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredAndSortedTasks.map(task => {
                const isEditable = canEditTask(task);
                const dueStatus = getDueDateStatus(task.dueDate);
                const subtasks = (task.subtasks || []);
                const comments = (task.comments || []);
                const tagsList = (task.tags || []);
                return (
                  <tr 
                    key={task.id}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick(task); }}
                    className={`hover:bg-gray-50 transition-colors cursor-pointer ${!isEditable ? 'opacity-90' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getTaskTypeStyle(task.taskType).bg} ${getTaskTypeStyle(task.taskType).text} ${getTaskTypeStyle(task.taskType).border}`}>
                        {task.taskType ?? TaskType.TASK}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-gray-900">{task.title}</span>
                        {tagsList.length > 0 && (
                          <div className="flex gap-1 flex-wrap">
                            {tagsList.slice(0, 3).map(tagName => {
                              const colors = getTagColor(tagName);
                              return (
                                <span key={tagName} style={{ backgroundColor: colors.bg, color: colors.text, borderColor: colors.border }}
                                  className="text-[10px] font-bold px-2 py-0.5 rounded border">{tagName}</span>
                              );
                            })}
                            {tagsList.length > 3 && <span className="text-[10px] text-gray-400">+{tagsList.length - 3}</span>}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-bold px-2 py-1 rounded bg-gray-100 text-gray-700">
                        {columns.find(c => c.id === task.status)?.title || task.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${getPriorityColor(task.priority)}`}>{task.priority}</span>
                    </td>
                    <td className="px-4 py-3">
                      {task.assignee ? (
                        <div className="flex items-center gap-2">
                          <img src={task.assignee.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(task.assignee.name || 'U')} alt="" className="w-6 h-6 rounded-full" />
                          <span className="text-sm text-gray-700">{task.assignee.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${dueStatus.color}`}>
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-gray-400 text-xs">
                        {subtasks.length > 0 && <span title="Subtasks"><CheckSquare size={14} className="inline" /> {subtasks.filter(s => s.completed).length}/{subtasks.length}</span>}
                        {comments.length > 0 && <span title="Comments"><MessageSquare size={14} className="inline" /> {comments.length}</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredAndSortedTasks.length === 0 && (
            <div className="p-12 text-center">
              <p className="font-medium text-gray-600">No tasks match your filters</p>
              <p className="text-sm text-gray-500 mt-1">Try adjusting filters, create a new task, or browse other projects.</p>
              <div className="flex justify-center gap-3 mt-4">
                <button onClick={() => onAddTask?.(columns[0]?.id || Status.TODO)} className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700">Add Task</button>
              </div>
            </div>
          )}
        </div>
        </div>
      )}

      {/* Kanban Board View */}
      {viewMode === 'board' && (
      <div className="relative flex-1 group/board">
        {/* Left Scroll Button - Hidden if at start */}
        <div className={`absolute left-0 top-0 bottom-0 z-20 w-16 bg-gradient-to-r from-gray-100/80 to-transparent flex items-center justify-start pl-2 pointer-events-none transition-opacity duration-300 ${canScrollLeft ? 'opacity-0 group-hover/board:opacity-100' : 'opacity-0'}`}>
             <button 
                onClick={() => scrollContainer('left')}
                className="pointer-events-auto p-3 bg-white/90 backdrop-blur-sm rounded-full shadow-lg border border-gray-200 text-gray-600 hover:text-indigo-600 hover:scale-110 transition-all"
                title="Scroll Left"
             >
                 <ChevronLeft size={24} />
             </button>
        </div>

        <div 
            ref={containerRef}
            className="h-full overflow-x-auto pb-4 -mx-4 md:-mx-8 px-4 md:px-8"
        >
            <div className="flex gap-3 h-full w-max pr-4 min-w-full">
                {columns.filter(col => visibleStatuses.includes(col.id)).map((column) => {
                    const columnTasks = filteredAndSortedTasks.filter(t => t.status === column.id);
                    const isActiveDrop = activeDropZone === column.id;
                    const isDragging = !!draggedTaskId;
                    
                    return (
                        <div 
                            key={column.id}
                            className={`flex-none w-[85vw] md:w-[250px] lg:w-[260px] flex flex-col rounded-3xl p-3 border transition-all duration-300 h-full ${
                                isActiveDrop 
                                ? 'bg-indigo-50 border-2 border-dashed border-indigo-400 shadow-xl scale-[1.01]' 
                                : isDragging 
                                    ? 'bg-gray-50 opacity-60 border-gray-200' 
                                    : 'bg-gray-100/50 border-gray-200/60 backdrop-blur-sm'
                            }`}
                            onDragEnter={() => handleDragEnter(column.id)}
                            onDragLeave={handleDragLeave}
                            onDrop={(e) => handleDrop(e, column.id)}
                        >
                            <div className="flex justify-between items-center mb-3 md:mb-4 px-1">
                                <div className="flex items-center space-x-2">
                                    <span className={`text-xs font-bold uppercase tracking-wider ${column.text.replace('text-', 'text-opacity-80 text-')}`}>{column.title}</span>
                                    <span className="bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full text-[10px] font-bold">{columnTasks.length}</span>
                                </div>
                                <div className="flex space-x-1 opacity-100 md:opacity-0 md:hover:opacity-100 transition-opacity">
                                    <button onClick={() => onAddTask(column.id)} className="p-1 hover:bg-white rounded-lg text-gray-500 transition-colors shadow-sm">
                                        <Plus size={16} />
                                    </button>
                                    {canManageStages && onEditColumn && (
                                        <button onClick={(e) => { e.stopPropagation(); setEditingColumn(column); setEditColumnTitle(column.title); }} className="p-1 hover:bg-indigo-50 rounded-lg text-gray-400 hover:text-indigo-600 transition-colors" title="Edit stage">
                                            <Pencil size={14} />
                                        </button>
                                    )}
                                    {canManageStages && onRemoveColumn && columns.length > 1 && (
                                        <button onClick={(e) => { e.stopPropagation(); onRemoveColumn(column.id); }} className="p-1 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 transition-colors" title="Remove stage">
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-6 scrollbar-hide">
                                {columnTasks.map(task => {
                                    const isEditable = canEditTask(task);
                                    const dueStatus = getDueDateStatus(task.dueDate);
                                    const subtasks = (task.subtasks || []);
                                    const comments = (task.comments || []);
                                    const tagsList = (task.tags || []);
                                    const isBeingDragged = draggedTaskId === task.id;

                                    return (
                                        <div
                                            key={task.id}
                                            draggable={isEditable}
                                            onDragStart={(e) => handleDragStart(e, task)}
                                            onDragEnd={handleDragEnd}
                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick(task); }}
                                            className={`bg-white rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] border border-gray-100 transition-all group relative overflow-hidden ${
                                                compactMode ? 'p-3' : 'p-4'
                                            } ${isEditable ? 'cursor-grab active:cursor-grabbing hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] hover:-translate-y-0.5' : 'cursor-default opacity-90'} ${isBeingDragged ? 'opacity-40 grayscale' : ''}`}
                                        >
                                            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-transparent via-transparent to-transparent group-hover:from-indigo-500/50 group-hover:to-purple-500/50 transition-all"></div>
                                            
                                            <div className="flex justify-between items-start gap-2 mb-2">
                                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                                    <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded border ${getTaskTypeStyle(task.taskType).bg} ${getTaskTypeStyle(task.taskType).text} ${getTaskTypeStyle(task.taskType).border}`}>
                                                        {task.taskType ?? TaskType.TASK}
                                                    </span>
                                                    <h3 className={`font-semibold text-gray-900 leading-snug truncate ${compactMode ? 'text-sm' : 'text-[15px]'}`}>{task.title}</h3>
                                                </div>
                                                {!isEditable && <Lock size={12} className="text-gray-400 shrink-0" />}
                                            </div>
                                            
                                            {!compactMode && (
                                                <div className="flex items-center gap-2 mb-3 flex-wrap">
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded text-center min-w-[60px] ${getPriorityColor(task.priority)}`}>
                                                        {task.priority}
                                                    </span>
                                                    
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border flex items-center gap-1 ${dueStatus.color}`}>
                                                        <Calendar size={10} />
                                                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
                                                    </span>
                                                </div>
                                            )}

                                            {!compactMode && (
                                                <div className="flex gap-1 flex-wrap mb-3">
                                                    {tagsList.slice(0, 3).map(tagName => {
                                                        const colors = getTagColor(tagName);
                                                        return (
                                                            <span 
                                                                key={tagName}
                                                                style={{ backgroundColor: colors.bg, color: colors.text, borderColor: colors.border }}
                                                                className="text-[10px] font-bold px-2 py-0.5 rounded border"
                                                            >
                                                                {tagName}
                                                            </span>
                                                        )
                                                    })}
                                                    {tagsList.length > 3 && <span className="text-[10px] text-gray-400">+{tagsList.length - 3}</span>}
                                                </div>
                                            )}

                                            <div className={`flex items-center justify-between ${compactMode ? 'mt-1' : 'mt-4 pt-3 border-t border-gray-50'}`}>
                                                <div className="flex items-center space-x-3 text-gray-400">
                                                    {subtasks.length > 0 && (
                                                        <div className="flex items-center text-xs" title="Subtasks">
                                                            <CheckSquare size={14} className={`mr-1 ${subtasks.every(s => s.completed) ? 'text-green-500' : ''}`} />
                                                            <span className={subtasks.every(s => s.completed) ? 'text-green-600 font-medium' : ''}>
                                                                {subtasks.filter(s => s.completed).length}/{subtasks.length}
                                                            </span>
                                                        </div>
                                                    )}
                                                    {comments.length > 0 && (
                                                        <div className="flex items-center text-xs" title="Comments">
                                                            <MessageSquare size={14} className="mr-1" />
                                                            {comments.length}
                                                        </div>
                                                    )}
                                                </div>
                                                {task.assignee ? (
                                                    <img src={task.assignee.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(task.assignee.name || 'U')} alt={task.assignee.name} className="w-6 h-6 rounded-full border border-white shadow-sm" />
                                                ) : (
                                                    <div className="w-6 h-6 rounded-full border border-gray-200 bg-gray-50 flex items-center justify-center text-gray-400" title={`Unassigned (${task.department})`}>
                                                        <Users size={12} />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                                
                                <button 
                                    onClick={() => onAddTask(column.id)}
                                    className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 text-sm font-medium hover:border-indigo-300 hover:text-indigo-500 transition-all flex items-center justify-center gap-2 group"
                                >
                                    <Plus size={16} className="group-hover:scale-110 transition-transform" /> <span className="hidden md:inline">Create Issue</span><span className="md:hidden">Add</span>
                                </button>
                            </div>
                        </div>
                    );
                })}
                
                {/* Add Column Button for Admin/Manager/PM */}
                {canManageStages && projectId && (
                    <div className="flex-none w-[85vw] md:w-[250px] lg:w-[260px] flex flex-col rounded-3xl border-2 border-dashed border-gray-200 hover:border-indigo-300 bg-gray-50/50 hover:bg-gray-50 transition-all h-full items-center justify-center p-6">
                        {isAddingColumn ? (
                            <div className="w-full bg-white p-4 rounded-2xl shadow-lg border border-indigo-100 animate-fade-in-up">
                                <h3 className="text-sm font-bold text-gray-900 mb-2">New Stage Name</h3>
                                <input 
                                    type="text"
                                    value={newColumnTitle}
                                    onChange={(e) => setNewColumnTitle(e.target.value)}
                                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100 mb-3"
                                    placeholder="e.g., QA, Archived"
                                    autoFocus
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddColumnSubmit()}
                                />
                                <div className="flex gap-2">
                                    <button onClick={() => setIsAddingColumn(false)} className="flex-1 py-2 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg">Cancel</button>
                                    <button onClick={handleAddColumnSubmit} className="flex-1 py-2 text-xs font-bold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Create</button>
                                </div>
                            </div>
                        ) : (
                            <button 
                                onClick={() => setIsAddingColumn(true)}
                                className="flex flex-col items-center text-gray-400 hover:text-indigo-600 transition-colors"
                            >
                                <div className="w-12 h-12 rounded-full bg-white border border-gray-200 flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform">
                                    <Columns size={24} />
                                </div>
                                <span className="font-bold text-lg">Add Stage</span>
                                <p className="text-sm opacity-60 mt-1">Create a new workflow column</p>
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>

        {/* Right Scroll Button - Hidden if at end */}
        <div className={`absolute right-0 top-0 bottom-0 z-20 w-16 bg-gradient-to-l from-gray-100/80 to-transparent flex items-center justify-end pr-2 pointer-events-none transition-opacity duration-300 ${canScrollRight ? 'opacity-0 group-hover/board:opacity-100' : 'opacity-0'}`}>
             <button 
                onClick={() => scrollContainer('right')}
                className="pointer-events-auto p-3 bg-white/90 backdrop-blur-sm rounded-full shadow-lg border border-gray-200 text-gray-600 hover:text-indigo-600 hover:scale-110 transition-all"
                title="Scroll Right"
             >
                 <ChevronRight size={24} />
             </button>
        </div>
      </div>
      )}

      {/* Edit Stage Modal */}
      {editingColumn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setEditingColumn(null)}>
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Edit Stage</h3>
            <input
              type="text"
              value={editColumnTitle}
              onChange={(e) => setEditColumnTitle(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 mb-4"
              placeholder="Stage name"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleEditColumnSubmit()}
            />
            <div className="flex gap-3">
              <button onClick={() => setEditingColumn(null)} className="flex-1 py-2.5 border border-gray-200 rounded-xl font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
              <button onClick={handleEditColumnSubmit} disabled={!editColumnTitle.trim()} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KanbanBoard;
