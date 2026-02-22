
import React, { useState, useEffect, useMemo } from 'react';
import { AttendanceRecord, User, LeaveRequest } from '../types';
import { getUserArchetype } from '../types';
import { Clock, CalendarCheck, Coffee, LogIn, LogOut, History, Zap, MapPin, Download, FilePlus, AlertCircle, X, Check, Calendar as CalendarIcon, Briefcase, Palmtree, Stethoscope, Baby, ArrowRight, UserCheck, Moon, Sun, Users, Building2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';

interface AttendanceModuleProps {
  currentUser: User;
  users?: User[];
  records: AttendanceRecord[];
  leaves?: LeaveRequest[];
  isCheckedIn: boolean;
  currentSessionStartTime: number | null;
  onToggleCheckIn: () => void;
  onAddLeave: (leave: LeaveRequest) => void;
  reportingManagerName?: string;
}

type AttendanceView = 'self' | 'team' | 'org' | 'calendar';

const AttendanceModule: React.FC<AttendanceModuleProps> = ({ currentUser, users = [], records, leaves = [], isCheckedIn, currentSessionStartTime, onToggleCheckIn, onAddLeave, reportingManagerName = 'Nodal Officer' }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [workLocation, setWorkLocation] = useState<'Office' | 'Remote' | 'Field'>('Office');
  
  // Modals State
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [selectedRecordForCorrection, setSelectedRecordForCorrection] = useState<AttendanceRecord | null>(null);
  
  // Forms State
  const [leaveForm, setLeaveForm] = useState({ startDate: '', endDate: '', type: 'Casual', reason: '', duration: 'full' as 'full' | 'half' | '2h' });
  const [leaveDuration, setLeaveDuration] = useState(0);
  const [correctionReason, setCorrectionReason] = useState('');
  const [view, setView] = useState<AttendanceView>('self');
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  const archetype = getUserArchetype(currentUser);
  const isLeadership = archetype === 'Leadership';
  const isManager = archetype === 'Management';
  const canViewTeam = isManager || isLeadership;
  const canViewOrg = isLeadership;

  const directReports = useMemo(() =>
    users.filter(u => (u as any).reporting_to_user?.id === currentUser.id),
    [users, currentUser.id]
  );
  const myRecords = useMemo(() =>
    records.filter(r => (r.userId || (r as any).userId) === currentUser.id),
    [records, currentUser.id]
  );
  const todayStr = new Date().toLocaleDateString();
  const teamRoster = useMemo(() => {
    const people = canViewTeam ? (view === 'org' ? users : [currentUser, ...directReports]) : [currentUser];
    return people.map(p => {
      const recs = records.filter(r => (r.userId || (r as any).userId) === p.id);
      const todayRec = recs.find(r => r.date === todayStr);
      const onLeave = leaves.some(l => l.userId === p.id && l.status === 'Approved' && new Date(l.startDate) <= new Date() && new Date(l.endDate) >= new Date());
      const pendingLeave = leaves.some(l => l.userId === p.id && l.status === 'Pending');
      return {
        user: p,
        present: !!todayRec && !todayRec.checkOut,
        checkedIn: todayRec?.checkIn,
        onLeave,
        pendingLeave,
        status: onLeave ? 'Leave' : pendingLeave ? 'Pending Leave' : todayRec ? 'Present' : p.status === 'online' || p.status === 'away' ? 'Online' : 'Absent'
      };
    });
  }, [users, directReports, currentUser, records, leaves, view, canViewTeam, todayStr]);
  const deptSummary = useMemo(() => {
    const byDept: Record<string, { present: number; total: number }> = {};
    users.forEach(u => {
      const dept = u.department || 'Other';
      if (!byDept[dept]) byDept[dept] = { present: 0, total: 0 };
      byDept[dept].total++;
      const todayRec = records.find(r => (r.userId || (r as any).userId) === u.id && r.date === todayStr);
      if (todayRec && !todayRec.checkOut) byDept[dept].present++;
      else if (u.status === 'online' || u.status === 'away') byDept[dept].present++;
    });
    return Object.entries(byDept).map(([name, d]) => ({ name, ...d, pct: d.total ? Math.round((d.present / d.total) * 100) : 0 }));
  }, [users, records, todayStr]);

  const LEAVE_TYPES = [
      { id: 'Casual', label: 'Casual', icon: Briefcase, color: 'text-blue-600 bg-blue-50 border-blue-200', desc: 'For personal matters' },
      { id: 'Sick', label: 'Sick', icon: Stethoscope, color: 'text-red-600 bg-red-50 border-red-200', desc: 'Medical reasons' },
      { id: 'Annual', label: 'Annual', icon: Palmtree, color: 'text-green-600 bg-green-50 border-green-200', desc: 'Vacation & leisure' },
      { id: 'Parental', label: 'Parental', icon: Baby, color: 'text-purple-600 bg-purple-50 border-purple-200', desc: 'Family care' },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      if (isCheckedIn && currentSessionStartTime) {
        setElapsedSeconds(Math.floor((Date.now() - currentSessionStartTime) / 1000));
      } else {
        setElapsedSeconds(0);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isCheckedIn, currentSessionStartTime]);

  useEffect(() => {
    if (leaveForm.startDate && leaveForm.endDate) {
        const start = new Date(leaveForm.startDate);
        const end = new Date(leaveForm.endDate);
        const diffTime = end.getTime() - start.getTime();
        let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        if (diffDays === 1) {
            if (leaveForm.duration === 'half') diffDays = 0.5;
            else if (leaveForm.duration === '2h') diffDays = 0.25;
        }
        setLeaveDuration(diffDays > 0 ? diffDays : 0);
    } else {
        setLeaveDuration(0);
    }
  }, [leaveForm.startDate, leaveForm.endDate, leaveForm.duration]);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return {
        h: hrs.toString().padStart(2, '0'),
        m: mins.toString().padStart(2, '0'),
        s: secs.toString().padStart(2, '0')
    };
  };

  const sessionDisplay = formatTime(elapsedSeconds);
  const hour = currentTime.getHours();
  const isEvening = hour >= 17 || hour < 6;

  // Data Processing for Chart & Stats (self view)
  const { stats, chartData } = useMemo(() => {
      let totalHours = 0;
      const chartDataMap: Record<string, number> = {};
      const recs = myRecords;

      recs.forEach(rec => {
          let hours = 0;
          if (rec.duration && rec.duration !== 'Active') {
              const parts = rec.duration.split(' ');
              parts.forEach(p => {
                  if (p.endsWith('h')) hours += parseInt(p) || 0;
                  if (p.endsWith('m')) hours += (parseInt(p) || 0) / 60;
              });
          }
          chartDataMap[rec.date] = parseFloat(hours.toFixed(1));
          totalHours += hours;
      });

      const data = Object.keys(chartDataMap).reverse().map(date => ({
          date: new Date(date).toLocaleDateString(undefined, { weekday: 'short' }),
          hours: chartDataMap[date],
          fullDate: date
      }));

      return {
          stats: {
              hoursThisWeek: Math.round(totalHours),
              daysPresent: recs.length,
              breakAvg: '45m'
          },
          chartData: data
      };
  }, [myRecords]);

  const handleExport = () => {
      alert("Downloading Attendance Report (CSV)...");
  };

  const handleSubmitLeave = (e: React.FormEvent) => {
      e.preventDefault();
      if (leaveDuration <= 0) {
          alert("End date must be after start date.");
          return;
      }
      
      const newLeave: LeaveRequest = {
          id: `l-${Date.now()}`,
          userId: currentUser.id,
          startDate: leaveForm.startDate,
          endDate: leaveForm.endDate,
          type: leaveForm.type,
          reason: leaveForm.reason,
          duration: leaveForm.duration,
          status: 'Pending'
      };

      onAddLeave(newLeave);

      alert(`Leave Requested: ${leaveForm.type}${leaveForm.duration !== 'full' ? ` (${leaveForm.duration})` : ''} for ${leaveDuration < 1 ? (leaveForm.duration === 'half' ? '0.5 day' : '2 hours') : leaveDuration + ' days'}.\nFrom: ${leaveForm.startDate} To: ${leaveForm.endDate}`);
      setShowLeaveModal(false);
      setLeaveForm({ startDate: '', endDate: '', type: 'Casual', reason: '', duration: 'full' });
  };

  const handleRequestCorrection = (record: AttendanceRecord) => {
      setSelectedRecordForCorrection(record);
      setShowCorrectionModal(true);
  };

  const handleSubmitCorrection = () => {
      alert(`Correction requested for ${selectedRecordForCorrection?.date}. Reason: ${correctionReason}`);
      setShowCorrectionModal(false);
      setCorrectionReason('');
      setSelectedRecordForCorrection(null);
  };

  return (
    <div className="h-full flex flex-col space-y-6 animate-fade-in relative max-w-[1600px] mx-auto w-full">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 shrink-0">
         <div>
             <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Time Tracking</h1>
             <p className="text-gray-500 mt-1">
               {view === 'self' && 'Monitor your daily activity and manage leave requests.'}
               {view === 'team' && 'Team attendance: who\'s in today, on leave, or absent.'}
               {view === 'org' && 'Organization-wide attendance by department.'}
             </p>
         </div>
         {(canViewTeam || canViewOrg) && (
           <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
             <button onClick={() => setView('self')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 ${view === 'self' ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}>
               <UserCheck size={16} /> Self
             </button>
             {canViewTeam && (
               <button onClick={() => setView('team')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 ${view === 'team' ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}>
                 <Users size={16} /> Team
               </button>
             )}
             {canViewOrg && (
               <button onClick={() => setView('org')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 ${view === 'org' ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}>
                 <Building2 size={16} /> Organization
               </button>
             )}
             {(canViewTeam || canViewOrg) && (
               <button onClick={() => setView('calendar')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 ${view === 'calendar' ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}>
                 <CalendarIcon size={16} /> Leave Calendar
               </button>
             )}
           </div>
         )}
         <div className="flex items-center gap-3">
             <button 
                onClick={handleExport}
                className="flex items-center px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 hover:text-indigo-600 transition-colors shadow-sm"
             >
                 <Download size={18} className="mr-2" /> Export
             </button>
             <button 
                onClick={() => setShowLeaveModal(true)}
                className="flex items-center px-4 py-2.5 bg-gray-900 rounded-xl text-sm font-bold text-white hover:bg-gray-800 transition-colors shadow-lg shadow-gray-200"
             >
                 <FilePlus size={18} className="mr-2" /> Request Leave
             </button>
         </div>
      </header>

      {view === 'team' && canViewTeam && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Team Roster — Today</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {teamRoster.map(({ user, present, status, onLeave }) => (
              <div key={user.id} className="flex items-center gap-3 p-4 rounded-xl border border-gray-100 bg-gray-50/50">
                <img src={user.avatar} alt="" className="w-12 h-12 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 truncate">{user.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user.designation || user.department}</p>
                  <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded ${present || (user.status === 'online') ? 'bg-green-100 text-green-700' : onLeave ? 'bg-amber-100 text-amber-700' : 'bg-gray-200 text-gray-600'}`}>
                    {status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'org' && canViewOrg && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Organization — Attendance by Department</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {deptSummary.map(d => (
              <div key={d.name} className="p-4 rounded-xl border border-gray-100 bg-gray-50/50">
                <p className="font-bold text-gray-900">{d.name}</p>
                <p className="text-2xl font-bold text-indigo-600 mt-1">{d.pct}%</p>
                <p className="text-xs text-gray-500">{d.present} of {d.total} present today</p>
                <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${d.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'calendar' && (canViewTeam || canViewOrg) && (() => {
        const calUsers = canViewOrg ? users : [currentUser, ...directReports];
        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
        const firstDay = new Date(calYear, calMonth, 1).getDay();
        const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        const dayLabels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        const getLeavesForDay = (day: number) => leaves.filter(l => {
          if (l.status !== 'Approved') return false;
          const s = new Date(l.startDate); s.setHours(0,0,0,0);
          const e = new Date(l.endDate); e.setHours(23,59,59,999);
          const d = new Date(calYear, calMonth, day); d.setHours(12,0,0,0);
          return d >= s && d <= e && calUsers.some(u => u.id === l.userId);
        });
        const overlapThreshold = Math.ceil(calUsers.length * 0.3);
        const highOverlapDays = Array.from({ length: daysInMonth }, (_, i) => i + 1).filter(day => getLeavesForDay(day).length >= overlapThreshold && getLeavesForDay(day).length > 0);
        return (
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            {highOverlapDays.length > 0 && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2">
                <AlertCircle size={18} className="text-amber-600 shrink-0" />
                <span className="text-sm font-medium text-amber-800">High overlap: {highOverlapDays.length} day(s) with ≥30% of team on leave (days: {highOverlapDays.join(', ')})</span>
              </div>
            )}
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900">Leave Calendar</h2>
              <div className="flex gap-2 items-center">
                <button onClick={() => { setCalMonth(m => { if (m === 0) { setCalYear(y => y - 1); return 11; } return m - 1; }); }} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50">←</button>
                <span className="font-bold text-gray-700 min-w-[140px] text-center">{monthNames[calMonth]} {calYear}</span>
                <button onClick={() => { setCalMonth(m => { if (m === 11) { setCalYear(y => y + 1); return 0; } return m + 1; }); }} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50">→</button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {dayLabels.map(d => <div key={d} className="text-center text-xs font-bold text-gray-500 py-2">{d}</div>)}
              {Array.from({ length: firstDay }, (_, i) => <div key={`pad-${i}`} className="min-h-[80px] bg-gray-50/50 rounded-lg" />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const dayLeaves = getLeavesForDay(day);
                const isToday = day === new Date().getDate() && calMonth === new Date().getMonth() && calYear === new Date().getFullYear();
                const isOverlap = dayLeaves.length >= overlapThreshold && dayLeaves.length > 0;
                return (
                  <div key={day} className={`min-h-[80px] p-2 rounded-lg border ${isToday ? 'border-indigo-300 bg-indigo-50/50' : isOverlap ? 'border-amber-300 bg-amber-50/50' : 'border-gray-100 bg-white'}`}>
                    <span className={`text-sm font-bold flex items-center gap-1 ${isToday ? 'text-indigo-600' : isOverlap ? 'text-amber-700' : 'text-gray-700'}`}>{day}{isOverlap && <AlertCircle size={10} className="shrink-0" />}</span>
                    <div className="mt-1 space-y-1 overflow-y-auto max-h-[60px]">
                      {dayLeaves.slice(0, 3).map(l => {
                        const u = users.find(x => x.id === l.userId);
                        return <div key={l.id} className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 truncate" title={u?.name}>{u?.name?.split(' ')[0] || '—'}</div>;
                      })}
                      {dayLeaves.length > 3 && <span className="text-[10px] text-gray-500">+{dayLeaves.length - 3}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {view === 'self' && (
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-3 gap-8 min-h-0">
        
        {/* Left Column: Clock Widget - Scrollable if screen is small */}
        <div className="xl:col-span-1 flex flex-col gap-6 overflow-y-auto pr-1">
            <div className={`rounded-[32px] p-8 shadow-xl relative overflow-hidden transition-all duration-1000 flex flex-col items-center justify-between min-h-[420px] group ${
                isEvening ? 'bg-slate-900 text-white' : 'bg-blue-400 text-white'
            }`}>
                {/* Background Animations */}
                <div className="absolute inset-0 z-0 pointer-events-none">
                    {isEvening ? (
                        <>
                            <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A] via-[#312E81] to-[#4338CA]"></div>
                            <div className="absolute top-8 left-12 w-0.5 h-0.5 bg-white rounded-full animate-pulse"></div>
                            <div className="absolute top-16 right-24 w-1 h-1 bg-white rounded-full animate-pulse delay-75"></div>
                            <div className="absolute top-32 left-1/2 w-0.5 h-0.5 bg-white rounded-full animate-pulse delay-150"></div>
                            <div className="absolute top-6 right-8 w-1 h-1 bg-white rounded-full animate-pulse delay-300"></div>
                            <div className="absolute bottom-1/2 left-8 w-1 h-1 bg-white rounded-full animate-pulse delay-500"></div>
                            <div className="absolute top-6 right-6 w-14 h-14 rounded-full bg-yellow-100 shadow-[0_0_20px_rgba(255,255,255,0.3)] animate-pulse">
                                <div className="absolute top-3 right-4 w-2 h-2 bg-gray-300/30 rounded-full"></div>
                                <div className="absolute bottom-4 right-3 w-4 h-4 bg-gray-300/30 rounded-full"></div>
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-orange-500/40 via-purple-500/20 to-transparent"></div>
                        </>
                    ) : (
                        <>
                            <div className="absolute inset-0 bg-gradient-to-b from-[#60A5FA] via-[#93C5FD] to-[#FFEDD5]"></div>
                            <div className="absolute top-8 right-8 w-16 h-16 bg-yellow-300 rounded-full shadow-[0_0_40px_rgba(253,224,71,0.8)] animate-[pulse_3s_ease-in-out_infinite]"></div>
                            <div className="absolute top-16 left-[-10px] w-24 h-8 bg-white/30 rounded-full blur-sm animate-[pulse_4s_ease-in-out_infinite]"></div>
                            <div className="absolute top-28 right-20 w-32 h-10 bg-white/20 rounded-full blur-md"></div>
                            <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-orange-300 via-yellow-100/50 to-transparent"></div>
                        </>
                    )}
                </div>
                
                <div className="relative z-10 w-full flex justify-between items-center">
                    <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border flex items-center gap-2 backdrop-blur-md ${isCheckedIn ? 'bg-green-500/20 text-green-100 border-green-400/30' : 'bg-white/10 text-white border-white/20'}`}>
                        <div className={`w-2 h-2 rounded-full ${isCheckedIn ? 'bg-green-400 animate-pulse' : 'bg-white/50'}`}></div>
                        {isCheckedIn ? 'Clocked In' : 'Clocked Out'}
                    </div>
                    
                    {!isCheckedIn ? (
                        <select
                          value={workLocation}
                          onChange={e => setWorkLocation(e.target.value as 'Office' | 'Remote' | 'Field')}
                          className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full bg-white/10 text-white border border-white/20 backdrop-blur-md cursor-pointer outline-none focus:ring-2 focus:ring-white/30"
                        >
                          <option value="Office" className="text-gray-900">Office</option>
                          <option value="Field" className="text-gray-900">Field</option>
                          <option value="Remote" className="text-gray-900">Remote</option>
                        </select>
                    ) : (
                        <span className="flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-white/10 text-white border border-white/20">
                          <MapPin size={14} />
                          {workLocation}
                        </span>
                    )}
                </div>

                <div className="relative z-10 text-center space-y-4 my-8">
                    <div className="relative">
                        <div className="text-7xl font-bold font-mono tracking-tighter tabular-nums leading-none text-white drop-shadow-md">
                            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                        </div>
                        <div className={`absolute -right-6 top-2 text-xl font-mono opacity-70 text-indigo-100`}>
                            {currentTime.getSeconds().toString().padStart(2, '0')}
                        </div>
                    </div>
                    <div className={`text-lg font-medium flex items-center justify-center gap-2 text-indigo-100`}>
                        <CalendarIcon size={18} />
                        {currentTime.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                    </div>
                </div>

                <div className="relative z-10 w-full space-y-6">
                    {isCheckedIn ? (
                        <div className="flex flex-col items-center">
                            <span className="text-xs uppercase tracking-widest text-indigo-100 mb-2">Session Duration</span>
                            <div className="flex justify-center space-x-2 font-mono text-3xl tracking-widest text-white drop-shadow-md">
                                <span>{sessionDisplay.h}</span><span className="animate-pulse text-indigo-200">:</span>
                                <span>{sessionDisplay.m}</span><span className="animate-pulse text-indigo-200">:</span>
                                <span>{sessionDisplay.s}</span>
                            </div>
                        </div>
                    ) : (
                        <div className="h-[76px] flex items-center justify-center text-indigo-100 text-sm font-medium">
                            Ready to start your day?
                        </div>
                    )}

                    <button
                        onClick={onToggleCheckIn}
                        className={`group w-full relative py-4 rounded-2xl font-bold text-lg overflow-hidden transition-all transform active:scale-[0.98] shadow-lg flex items-center justify-center gap-3 backdrop-blur-sm ${
                            isCheckedIn 
                            ? 'bg-red-500/90 hover:bg-red-600 text-white shadow-red-900/20' 
                            : isEvening
                                ? 'bg-white text-indigo-900 hover:bg-indigo-50 shadow-indigo-900/20'
                                : 'bg-white text-blue-500 hover:bg-blue-50 shadow-blue-900/20'
                        }`}
                    >
                        {isCheckedIn ? <LogOut size={24}/> : <LogIn size={24}/>}
                        <span>{isCheckedIn ? 'End Shift' : 'Start Shift'}</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
                 <div className="bg-white p-4 rounded-[24px] shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center hover:shadow-md transition-all">
                     <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                         <Clock size={16}/>
                     </div>
                     <span className="text-xl font-bold text-gray-900">{stats.hoursThisWeek}h</span>
                     <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wide">Week</span>
                 </div>
                 <div className="bg-white p-4 rounded-[24px] shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center hover:shadow-md transition-all">
                     <div className="w-8 h-8 rounded-full bg-green-50 text-green-600 flex items-center justify-center mb-2">
                         <CalendarCheck size={16}/>
                     </div>
                     <span className="text-xl font-bold text-gray-900">{stats.daysPresent}</span>
                     <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wide">Days</span>
                 </div>
                 <div className="bg-white p-4 rounded-[24px] shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center hover:shadow-md transition-all">
                     <div className="w-8 h-8 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center mb-2">
                         <Coffee size={16}/>
                     </div>
                     <span className="text-xl font-bold text-gray-900">{stats.breakAvg}</span>
                     <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wide">Avg Break</span>
                 </div>
             </div>
        </div>

        {/* Right Column: Charts & Log */}
        <div className="xl:col-span-2 flex flex-col gap-6 min-h-0">
             
             {/* Attendance Trends Chart */}
             <div className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 h-64 flex flex-col shrink-0">
                 <div className="flex justify-between items-center mb-4">
                     <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                         <Zap size={20} className="text-yellow-500 fill-current" />
                         Weekly Trends
                     </h3>
                     <select className="bg-gray-50 border-none text-xs font-bold text-gray-500 rounded-lg px-2 py-1 outline-none cursor-pointer hover:text-gray-900">
                         <option>Last 7 Days</option>
                         <option>This Month</option>
                     </select>
                 </div>
                 <div className="flex-1 w-full">
                     <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                             <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                             <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9CA3AF'}} dy={10} />
                             <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9CA3AF'}} />
                             <Tooltip 
                                cursor={{fill: '#F3F4F6', radius: 4}}
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)' }}
                             />
                             <Bar dataKey="hours" radius={[6, 6, 6, 6]} barSize={32}>
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.hours >= 8 ? '#10B981' : entry.hours >= 4 ? '#6366F1' : '#F59E0B'} />
                                ))}
                             </Bar>
                         </BarChart>
                     </ResponsiveContainer>
                 </div>
             </div>

             {/* Activity Log */}
             <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden flex flex-col flex-1 min-h-[300px]">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white sticky top-0 z-20">
                    <div className="flex items-center space-x-2">
                        <History size={20} className="text-gray-400"/>
                        <h3 className="font-bold text-gray-900 text-lg">Activity Log</h3>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50 text-gray-500 text-xs font-bold uppercase tracking-wider sticky top-0 z-10">
                            <tr>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">In</th>
                                <th className="px-6 py-4">Out</th>
                                <th className="px-6 py-4">Duration</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {myRecords.length > 0 ? myRecords.map(record => (
                                <tr key={record.id} className="hover:bg-gray-50/50 transition-colors group">
                                    <td className="px-6 py-4 font-medium text-gray-900">{record.date}</td>
                                    <td className="px-6 py-4 text-gray-500 font-mono text-xs">{record.checkIn}</td>
                                    <td className="px-6 py-4 text-gray-500 font-mono text-xs">{record.checkOut || '--:--'}</td>
                                    <td className="px-6 py-4 font-bold text-gray-700">{record.duration}</td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${record.checkOut ? 'bg-green-50 text-green-700 border-green-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                                            {record.checkOut ? 'Completed' : 'Active'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button 
                                            onClick={() => handleRequestCorrection(record)}
                                            className="text-indigo-600 hover:text-indigo-800 transition-colors text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-indigo-50 border border-transparent hover:border-indigo-100"
                                        >
                                            Request Correction
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                                        <History size={48} className="mx-auto mb-3 opacity-20" />
                                        <p>No activity records found.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      </div>
      )}

      {/* Improved Request Leave Modal */}
      {showLeaveModal && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowLeaveModal(false)}>
              <div className="bg-white rounded-[32px] w-full max-w-2xl shadow-2xl overflow-hidden animate-fade-in-up flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                  <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white sticky top-0 z-10">
                      <div>
                        <h2 className="text-2xl font-bold text-gray-900">Request Leave</h2>
                        <p className="text-gray-500 text-sm">Fill out the details below to submit your request.</p>
                      </div>
                      <button onClick={() => setShowLeaveModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={24} className="text-gray-400" /></button>
                  </div>
                  
                  <div className="overflow-y-auto p-6 space-y-6">
                      {/* Forwarding to - locked field */}
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                        <p className="text-xs font-bold text-amber-800 uppercase tracking-wide mb-1">Forwarding to</p>
                        <p className="font-bold text-amber-900">{reportingManagerName}</p>
                        <p className="text-xs text-amber-700 mt-0.5">Your leave request will be sent to the Nodal Officer for approval.</p>
                      </div>

                      {/* Leave Type Selection */}
                      <div>
                          <label className="block text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">Select Leave Type</label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                              {LEAVE_TYPES.map(type => {
                                  const Icon = type.icon;
                                  const isSelected = leaveForm.type === type.id;
                                  return (
                                      <button
                                        key={type.id}
                                        type="button"
                                        onClick={() => setLeaveForm(prev => ({...prev, type: type.id}))}
                                        className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200 ${
                                            isSelected 
                                            ? `border-indigo-600 bg-indigo-50 shadow-md transform scale-105` 
                                            : 'border-gray-100 hover:border-indigo-200 hover:bg-gray-50'
                                        }`}
                                      >
                                          <div className={`p-3 rounded-full mb-3 ${type.color}`}>
                                              <Icon size={24} />
                                          </div>
                                          <span className={`font-bold text-sm ${isSelected ? 'text-indigo-900' : 'text-gray-600'}`}>{type.label}</span>
                                          <span className="text-[10px] text-gray-400 mt-1">{type.desc}</span>
                                      </button>
                                  )
                              })}
                          </div>
                      </div>

                      {/* Dates & Duration */}
                      <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                          <div className="flex flex-col sm:flex-row gap-6 items-center">
                              <div className="flex-1 w-full">
                                  <label className="block text-sm font-bold text-gray-700 mb-2">From</label>
                                  <div className="relative">
                                      <input 
                                        type="date" 
                                        required
                                        className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 shadow-sm"
                                        value={leaveForm.startDate}
                                        onChange={e => setLeaveForm(prev => ({...prev, startDate: e.target.value}))}
                                      />
                                      <CalendarIcon className="absolute left-3 top-3.5 text-gray-400 pointer-events-none" size={18} />
                                  </div>
                              </div>
                              <div className="hidden sm:block pt-6 text-gray-400">
                                  <ArrowRight size={20} />
                              </div>
                              <div className="flex-1 w-full">
                                  <label className="block text-sm font-bold text-gray-700 mb-2">To</label>
                                  <div className="relative">
                                      <input 
                                        type="date" 
                                        required
                                        className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 shadow-sm"
                                        value={leaveForm.endDate}
                                        onChange={e => setLeaveForm(prev => ({...prev, endDate: e.target.value}))}
                                      />
                                      <CalendarIcon className="absolute left-3 top-3.5 text-gray-400 pointer-events-none" size={18} />
                                  </div>
                              </div>
                          </div>
                          
                          {leaveForm.startDate && leaveForm.endDate && leaveForm.startDate === leaveForm.endDate && (
                              <div className="mt-4">
                                  <label className="block text-xs font-bold text-gray-500 mb-2">Duration (same day)</label>
                                  <div className="flex gap-2">
                                      {(['full', 'half', '2h'] as const).map(d => (
                                          <button key={d} type="button" onClick={() => setLeaveForm(prev => ({ ...prev, duration: d }))}
                                              className={`px-3 py-2 rounded-lg text-sm font-bold ${leaveForm.duration === d ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                                              {d === 'full' ? 'Full day' : d === 'half' ? 'Half day' : '2 hours'}
                                          </button>
                                      ))}
                                  </div>
                              </div>
                          )}
                          {leaveDuration > 0 && (
                              <div className="mt-4 flex items-center justify-center bg-indigo-100 text-indigo-800 px-4 py-2 rounded-xl text-sm font-bold border border-indigo-200">
                                  <CalendarCheck size={16} className="mr-2" />
                                  Total: {leaveDuration < 1 ? (leaveForm.duration === 'half' ? '0.5 day' : '2 hours') : `${leaveDuration} Day${leaveDuration > 1 ? 's' : ''}`}
                              </div>
                          )}
                      </div>

                      <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Reason</label>
                          <textarea 
                            required
                            rows={3}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 resize-none font-medium text-gray-700"
                            placeholder="Please explain the reason for your leave request..."
                            value={leaveForm.reason}
                            onChange={e => setLeaveForm(prev => ({...prev, reason: e.target.value}))}
                          />
                      </div>
                  </div>

                  <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
                      <div className="text-xs text-gray-500 font-medium hidden sm:block">
                          Request will be sent to your manager for approval.
                      </div>
                      <div className="flex gap-3 w-full sm:w-auto">
                          <button onClick={() => setShowLeaveModal(false)} className="flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-gray-600 hover:bg-gray-200 transition-colors">Cancel</button>
                          <button 
                            onClick={handleSubmitLeave}
                            disabled={!leaveForm.startDate || !leaveForm.endDate || leaveDuration <= 0}
                            className="flex-1 sm:flex-none px-8 py-3 rounded-xl font-bold bg-gray-900 text-white hover:bg-gray-800 shadow-lg transition-all hover:scale-105 disabled:opacity-50 disabled:transform-none"
                          >
                              Submit Request
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Correction Modal */}
      {showCorrectionModal && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowCorrectionModal(false)}>
              <div className="bg-white rounded-[32px] w-full max-w-md shadow-2xl overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
                  <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                      <h2 className="text-xl font-bold text-gray-900">Request Correction</h2>
                      <button onClick={() => setShowCorrectionModal(false)}><X size={24} className="text-gray-400 hover:text-gray-600" /></button>
                  </div>
                  <div className="p-6 space-y-4">
                      <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-4 flex items-start gap-3">
                          <AlertCircle size={20} className="text-yellow-600 shrink-0 mt-0.5" />
                          <div>
                              <p className="text-sm font-bold text-yellow-800">Correction for {selectedRecordForCorrection?.date}</p>
                              <p className="text-xs text-yellow-700 mt-1">Current Log: {selectedRecordForCorrection?.checkIn} - {selectedRecordForCorrection?.checkOut || 'Active'}</p>
                          </div>
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">Reason for correction</label>
                          <textarea 
                            rows={3}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-100 resize-none"
                            placeholder="e.g., Forgot to clock out, System error..."
                            value={correctionReason}
                            onChange={e => setCorrectionReason(e.target.value)}
                          />
                      </div>
                      <div className="pt-2 flex justify-end gap-3">
                          <button onClick={() => setShowCorrectionModal(false)} className="px-5 py-2.5 rounded-xl font-bold text-gray-500 hover:bg-gray-100 transition-colors">Cancel</button>
                          <button onClick={handleSubmitCorrection} className="px-5 py-2.5 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-colors">Submit</button>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default AttendanceModule;
