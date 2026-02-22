import React, { useMemo, useState } from 'react';
import { Task, User, Priority } from '../types';
import { Calendar, Link2 } from 'lucide-react';

interface GanttViewProps {
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const GanttView: React.FC<GanttViewProps> = ({ tasks, onTaskClick }) => {
  const [weeksToShow, setWeeksToShow] = useState(12);
  const [startAnchor, setStartAnchor] = useState(() => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const { rangeStart, rangeEnd, dayWidth, bars } = useMemo(() => {
    const start = new Date(startAnchor);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + weeksToShow * 7);
    const totalDays = Math.ceil((end.getTime() - start.getTime()) / DAY_MS);
    const dayWidth = Math.max(12, Math.min(28, 400 / totalDays));

    const rangeStart = start.getTime();
    const rangeEnd = end.getTime();

    const bars = tasks
      .map(task => {
        const startStr = task.startDate || task.dueDate || task.dueDate;
        const endStr = task.dueDate;
        if (!endStr) return null;
        const s = new Date(startStr).getTime();
        const e = new Date(endStr).getTime();
        if (isNaN(s) || isNaN(e)) return null;
        const left = Math.max(0, ((s - rangeStart) / DAY_MS) * dayWidth);
        const width = Math.max(dayWidth, ((e - s) / DAY_MS) * dayWidth);
        const isInRange = e >= rangeStart && s <= rangeEnd;
        return { task, left, width, start: s, end: e, isInRange };
      })
      .filter((b): b is NonNullable<typeof b> => b !== null && b.isInRange);

    return { rangeStart, rangeEnd, dayWidth, bars };
  }, [tasks, startAnchor, weeksToShow]);

  const days = useMemo(() => {
    const d = new Date(rangeStart);
    const list: Date[] = [];
    while (d.getTime() < rangeEnd) {
      list.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return list;
  }, [rangeStart, rangeEnd]);

  const getPriorityColor = (p: Priority) => {
    switch (p) {
      case Priority.CRITICAL: return 'bg-red-500';
      case Priority.HIGH: return 'bg-orange-500';
      case Priority.MEDIUM: return 'bg-blue-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">Timeline · Drag to pan (future)</p>
        <div className="flex gap-2">
          <button onClick={() => setWeeksToShow(4)} className={`px-2 py-1 rounded-lg text-xs font-medium ${weeksToShow === 4 ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}>4w</button>
          <button onClick={() => setWeeksToShow(12)} className={`px-2 py-1 rounded-lg text-xs font-medium ${weeksToShow === 12 ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}>12w</button>
          <button onClick={() => setWeeksToShow(26)} className={`px-2 py-1 rounded-lg text-xs font-medium ${weeksToShow === 26 ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}>26w</button>
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
        <div className="min-w-max">
          <div className="grid gap-0 border-b border-gray-200" style={{ gridTemplateColumns: `200px ${days.length * dayWidth}px` }}>
            <div className="px-3 py-2 bg-gray-50 font-bold text-xs text-gray-500 uppercase">Task</div>
            <div className="flex">
              {days.filter((_, i) => i % 7 === 0).map((d, i) => (
                <div key={i} className="border-l border-gray-100 text-[10px] text-gray-500 font-medium px-1 py-2 text-center" style={{ width: dayWidth * 7 }}>
                  {d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })}
                </div>
              ))}
            </div>
          </div>
          {bars.map(({ task, left, width }) => (
            <div
              key={task.id}
              className="grid gap-0 border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
              style={{ gridTemplateColumns: `200px ${days.length * dayWidth}px` }}
            >
              <div
                className="px-3 py-2 flex items-center gap-2 cursor-pointer"
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick?.(task); }}
              >
                <span className="truncate text-sm font-medium text-gray-900">{task.title}</span>
                {task.blockedByIds && task.blockedByIds.length > 0 && (
                  <Link2 size={12} className="text-gray-400 shrink-0" title={`Blocked by ${task.blockedByIds.length} task(s)`} />
                )}
              </div>
              <div className="relative h-8">
                <div
                  className={`absolute top-1.5 h-5 rounded ${getPriorityColor(task.priority)} opacity-90 hover:opacity-100 cursor-pointer min-w-[4px]`}
                  style={{ left: `${left}px`, width: `${Math.max(width, 4)}px` }}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onTaskClick?.(task); }}
                  title={`${task.title} · ${task.dueDate}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      {bars.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
          <Calendar size={40} className="mx-auto text-gray-300 mb-2" />
          <p className="text-gray-500 font-medium">No tasks in date range</p>
          <p className="text-sm text-gray-400 mt-1">Tasks need due dates to appear on the timeline.</p>
        </div>
      )}
    </div>
  );
};

export default GanttView;
