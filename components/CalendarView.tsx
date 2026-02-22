
import React, { useState, useMemo } from 'react';
import { Task, Priority } from '../types';
import { ChevronLeft, ChevronRight, MoreHorizontal, Plus, Calendar as CalendarIcon, List } from 'lucide-react';

interface CalendarViewProps {
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
  onAddTask?: (date: string) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ tasks, onTaskClick, onAddTask }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'list'>('month'); // Default for desktop
  
  // Use a simple check to default to list view on small screens initially
  React.useEffect(() => {
      if (window.innerWidth < 768) {
          setViewMode('list');
      }
  }, []);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday
  
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleGoToday = () => {
    setCurrentDate(new Date());
  };

  const getPriorityStyles = (priority: Priority) => {
      switch (priority) {
          case Priority.CRITICAL: return 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100';
          case Priority.HIGH: return 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100';
          case Priority.MEDIUM: return 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100';
          case Priority.LOW: return 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200';
          default: return 'bg-gray-50 text-gray-600 border-gray-100';
      }
  };

  const renderCalendarCells = () => {
    const cells = [];
    const today = new Date();
    // Padding for previous month
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
        cells.push(
            <div key={`prev-${i}`} className="min-h-[80px] md:min-h-[120px] bg-gray-50/30 border border-gray-100 p-1 md:p-2 text-gray-300"></div>
        );
    }

    // Days of current month
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayTasks = tasks.filter(t => t.dueDate === dateStr);
        const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();

        cells.push(
            <div 
                key={day} 
                className={`min-h-[80px] md:min-h-[120px] bg-white border border-gray-100 p-1 md:p-2 transition-colors group relative flex flex-col ${isToday ? 'bg-indigo-50/20' : 'hover:bg-gray-50'}`}
                onClick={() => onAddTask && onAddTask(dateStr)}
            >
                <div className="flex justify-between items-start mb-1">
                    <span className={`text-xs md:text-sm font-medium w-6 h-6 md:w-7 md:h-7 flex items-center justify-center rounded-full transition-colors ${isToday ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : 'text-gray-700 group-hover:bg-gray-200'}`}>
                        {day}
                    </span>
                    <button 
                        className="hidden md:block opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 p-1 hover:bg-gray-200 rounded transition-all"
                        onClick={(e) => {
                            e.stopPropagation();
                            onAddTask && onAddTask(dateStr);
                        }}
                    >
                        <Plus size={14} />
                    </button>
                </div>
                
                <div className="flex-1 space-y-1 overflow-y-auto max-h-[60px] md:max-h-[100px] scrollbar-hide">
                    {dayTasks.map(task => (
                        <div 
                            key={task.id} 
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onTaskClick && onTaskClick(task);
                            }}
                            className={`text-[9px] md:text-[10px] p-1 rounded-md truncate font-medium border-l-2 cursor-pointer transition-all shadow-sm ${getPriorityStyles(task.priority)}`}
                            title={task.title}
                        >
                            {task.title}
                        </div>
                    ))}
                    {dayTasks.length === 0 && (
                        <div className="md:hidden h-full w-full" onClick={() => onAddTask && onAddTask(dateStr)}></div>
                    )}
                </div>
            </div>
        );
    }
    return cells;
  };

  const renderListView = () => {
      const dates = [];
      const today = new Date();
      // Generate days for the selected month
      for(let d = 1; d <= daysInMonth; d++) {
          dates.push(new Date(year, month, d));
      }

      return (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {dates.map(date => {
                  const dateStr = date.toISOString().split('T')[0];
                  const dayTasks = tasks.filter(t => t.dueDate === dateStr);
                  const isToday = date.toDateString() === today.toDateString();
                  
                  if (dayTasks.length === 0 && !isToday) return null; // Skip empty days in list unless today

                  return (
                      <div key={dateStr} className={`rounded-2xl border p-4 ${isToday ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-gray-100'}`}>
                          <div className="flex justify-between items-center mb-3">
                              <div className="flex items-center gap-2">
                                  <span className={`text-xl font-bold ${isToday ? 'text-indigo-700' : 'text-gray-900'}`}>{date.getDate()}</span>
                                  <span className={`text-sm font-medium ${isToday ? 'text-indigo-600' : 'text-gray-500'}`}>{date.toLocaleDateString(undefined, { weekday: 'long' })}</span>
                              </div>
                              <button onClick={() => onAddTask && onAddTask(dateStr)} className="text-indigo-600 bg-white p-1 rounded-lg border border-indigo-100 shadow-sm"><Plus size={16}/></button>
                          </div>
                          
                          <div className="space-y-2">
                              {dayTasks.length > 0 ? dayTasks.map(task => (
                                  <div 
                                    key={task.id}
                                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick && onTaskClick(task); }}
                                    className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer ${getPriorityStyles(task.priority)} bg-white`}
                                  >
                                      <div className={`w-2 h-2 rounded-full ${task.priority === Priority.CRITICAL ? 'bg-red-500' : 'bg-gray-300'}`}></div>
                                      <span className="text-sm font-medium text-gray-700 truncate">{task.title}</span>
                                  </div>
                              )) : (
                                  <p className="text-xs text-gray-400 italic pl-1">No tasks scheduled.</p>
                              )}
                          </div>
                      </div>
                  )
              })}
          </div>
      )
  };

  return (
    <div className="h-full flex flex-col bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden animate-fade-in">
      <div className="p-4 md:p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0">
        <div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
                <CalendarIcon className="text-indigo-600" size={24}/>
                {monthNames[month]} {year}
            </h2>
            <p className="text-gray-500 mt-1 font-medium text-sm">
                {tasks.filter(t => {
                    const d = new Date(t.dueDate);
                    return d.getMonth() === month && d.getFullYear() === year;
                }).length} tasks scheduled
            </p>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="flex items-center space-x-1 bg-gray-50 p-1 rounded-2xl border border-gray-200 flex-1 md:flex-none justify-center">
                <button onClick={handlePrevMonth} className="p-2 rounded-xl hover:bg-white hover:shadow-sm text-gray-600 transition-all"><ChevronLeft size={20}/></button>
                <button onClick={handleGoToday} className="px-4 py-2 rounded-xl font-bold text-sm text-gray-700 hover:bg-white hover:shadow-sm transition-all">Today</button>
                <button onClick={handleNextMonth} className="p-2 rounded-xl hover:bg-white hover:shadow-sm text-gray-600 transition-all"><ChevronRight size={20}/></button>
            </div>
            
            {/* View Toggle */}
            <div className="flex bg-gray-50 p-1 rounded-2xl border border-gray-200">
                <button 
                    onClick={() => setViewMode('month')} 
                    className={`p-2 rounded-xl transition-all ${viewMode === 'month' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-400'}`}
                >
                    <CalendarIcon size={18} />
                </button>
                <button 
                    onClick={() => setViewMode('list')} 
                    className={`p-2 rounded-xl transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-400'}`}
                >
                    <List size={18} />
                </button>
            </div>
        </div>
      </div>

      {viewMode === 'month' ? (
          <>
            <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50 shrink-0">
                {days.map(day => (
                    <div key={day} className="py-2 md:py-3 text-center text-[10px] md:text-xs font-bold text-gray-400 uppercase tracking-wider">
                        {day.substring(0, 3)}
                    </div>
                ))}
            </div>

            <div className="flex-1 grid grid-cols-7 auto-rows-fr overflow-y-auto bg-gray-50">
                {renderCalendarCells()}
            </div>
          </>
      ) : (
          renderListView()
      )}
    </div>
  );
};

export default CalendarView;
