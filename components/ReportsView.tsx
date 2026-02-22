
import React, { useState, useMemo } from 'react';
import { User, Task, AttendanceRecord, Status, LeaveRequest } from '../types';
import { getUserArchetype } from '../types';
import { Printer, Calendar, FileText, Image as ImageIcon, ChevronDown, Settings, TrendingDown, Zap, Percent } from 'lucide-react';
import { XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar, CartesianGrid } from 'recharts';

interface ReportsViewProps {
  currentUser: User;
  tasks: Task[];
  attendanceRecords: AttendanceRecord[];
  leaves?: LeaveRequest[];
  users?: User[];
  darkMode?: boolean;
}

type ReportType = 'attendance' | 'mpr' | 'leave' | 'analytics' | 'department';

const parseDurationToHours = (durationStr?: string | null): number => {
  if (!durationStr || durationStr === 'Active') return 0;
  let hours = 0;
  const parts = String(durationStr).split(' ');
  parts.forEach(p => {
    if (p.endsWith('h')) hours += parseInt(p) || 0;
    if (p.endsWith('m')) hours += (parseInt(p) || 0) / 60;
  });
  return hours;
};

const ReportsView: React.FC<ReportsViewProps> = ({
  currentUser, tasks, attendanceRecords, leaves = [], users = [], darkMode = false
}) => {
  const archetype = getUserArchetype(currentUser);
  const reportTabs: { key: ReportType; label: string; roles: string[] }[] = [
    { key: 'attendance', label: 'Attendance', roles: ['Leadership', 'Management', 'Employee', 'Vendor'] },
    { key: 'mpr', label: 'MPR', roles: ['Leadership', 'Management', 'Employee', 'Vendor'] },
    { key: 'leave', label: 'Leave Letter', roles: ['Leadership', 'Management', 'Employee', 'Vendor'] },
    { key: 'analytics', label: 'Analytics', roles: ['Leadership', 'Management', 'Employee'] },
    { key: 'department', label: 'By Department', roles: ['Leadership'] },
  ];
  const visibleTabs = reportTabs.filter(t => t.roles.includes(archetype));
  const [activeReport, setActiveReport] = useState<ReportType>(visibleTabs[0]?.key || 'attendance');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showSettings, setShowSettings] = useState(false);

  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('CGCOG - GIS (CHiPS)');
  const [locationName, setLocationName] = useState('CHiPS, Raipur Chhattisgarh');
  const [doj, setDoj] = useState('3-June-2025');
  const [managerName, setManagerName] = useState(
    (currentUser as any).reporting_to_user?.name ?? 'Harish Sinha'
  );
  const [managerDesignation, setManagerDesignation] = useState(
    (currentUser as any).reporting_to_user?.designation ?? 'Manager - GIS (CHiPS)'
  );
  const [vendorAddr, setVendorAddr] = useState(
    'A-6, Sector - 67, Noida - 201309 (U.P) INDIA\nTel: +91-120-6757900\nFax: +91-120-6757910\nCIN - U30007PB1999PTC022523'
  );

  const [selectedLeaveId, setSelectedLeaveId] = useState('');
  const [letterSubject, setLetterSubject] = useState('Request for Leave Approval');
  const [letterBodyReason, setLetterBodyReason] = useState('');
  const [letterBodyRequest, setLetterBodyRequest] = useState('');

  const getDaysInMonth = (m: number, y: number) => new Date(y, m + 1, 0).getDate();

  const fmtISO = (y: number, m: number, d: number) =>
    `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const fmtDisplay = (y: number, m: number, d: number) =>
    `${String(d).padStart(2, '0')}-${String(m + 1).padStart(2, '0')}-${y}`;

  const handlePrint = () => window.print();

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setLogoUrl(URL.createObjectURL(e.target.files[0]));
  };

  const dayInLeave = (day: number, typeKeyword?: string): boolean => {
    const curr = new Date(selectedYear, selectedMonth, day);
    curr.setHours(0, 0, 0, 0);
    return leaves.some(l => {
      if (typeKeyword && !l.type.toLowerCase().includes(typeKeyword.toLowerCase())) return false;
      const s = new Date(l.startDate); s.setHours(0, 0, 0, 0);
      const e = new Date(l.endDate);   e.setHours(0, 0, 0, 0);
      return curr >= s && curr <= e;
    });
  };

  const getTasksForDay = (day: number): Task[] => {
    return tasks.filter(t => {
      const td = t.dueDate;
      if (!td) return false;
      const d = new Date(td);
      if (isNaN(d.getTime())) return false;
      const dateMatch = d.getDate() === day && d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
      const isMyTask = !t.assignee || t.assignee.id === currentUser.id;
      return dateMatch && isMyTask;
    });
  };

  const attendanceStatus = (day: number): string => {
    const dow = new Date(selectedYear, selectedMonth, day).getDay();
    const dateObj = new Date(selectedYear, selectedMonth, day);
    if (dow === 0 || dow === 6)       return 'H';
    if (dayInLeave(day, 'holiday'))   return 'H';
    if (dayInLeave(day))              return 'L';

    const record = attendanceRecords?.find(r => {
      const rDate = new Date(r.date);
      return rDate.getDate() === day && rDate.getMonth() === selectedMonth && rDate.getFullYear() === selectedYear;
    });
    if (record) {
      const hours = parseDurationToHours(record.duration);
      return hours >= 7 ? 'P' : 'A';
    }

    if (getTasksForDay(day).length) return 'P';
    if (dateObj < new Date()) return 'A';
    return '-';
  };

  const taskStatus = (tList: Task[]): string => {
    if (!tList.length) return '';
    if (tList.every(t => t.status === Status.DONE)) return 'Completed';
    if (tList.some(t => t.status === Status.IN_PROGRESS)) return 'Ongoing';
    return 'Pending';
  };

  const taskFont = (text: string): string => {
    const n = text.length;
    if (n > 220) return '6px';
    if (n > 170) return '6.5px';
    if (n > 120) return '7.5px';
    if (n > 80)  return '8.5px';
    return '9.5px';
  };

  const formatDateLong = (ds: string) => {
    const d = new Date(ds);
    if (isNaN(d.getTime())) return ds;
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  };

  const handleSelectLeave = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedLeaveId(id);
    const l = leaves.find(x => String(x.id) === id);
    if (l) {
      const type = l.type === 'Sick' ? 'Medical' : l.type;
      setLetterSubject(`Request for ${type} Leave Approval`);
      setLetterBodyReason(
        type === 'Medical'
          ? `I am not feeling well due to ${l.reason}. As per doctor's advice, I am required to take rest.`
          : `Due to ${l.reason}, I was unable to attend the office.`
      );
      setLetterBodyRequest(
        `In view of the above, I kindly request you to grant me ${type.toLowerCase()} leave from ${formatDateLong(l.startDate)} to ${formatDateLong(l.endDate)}.`
      );
    } else {
      setLetterSubject('Request for Leave Approval');
      setLetterBodyReason('');
      setLetterBodyRequest('');
    }
  };

  const renderAttendanceReport = () => {
    const days = getDaysInMonth(selectedMonth, selectedYear);
    const monthLabel = new Date(selectedYear, selectedMonth)
      .toLocaleString('default', { month: 'long' }).toUpperCase();

    const statuses = Array.from({ length: days }, (_, i) => attendanceStatus(i + 1));
    const H = statuses.filter(s => s === 'H').length;
    const L = statuses.filter(s => s === 'L').length;
    const A = statuses.filter(s => s === 'A').length;
    const P = statuses.filter(s => s === 'P').length;
    const TP = H + L + P;

    const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const signDate = `${String(lastDay).padStart(2,'0')}/${String(selectedMonth+1).padStart(2,'0')}/${selectedYear}`;

    const bk = '1px solid black';

    return (
      <div id="attendance-report" style={{ fontFamily: 'Arial, sans-serif', background: '#fff', padding: '20px', boxSizing: 'border-box', width: '100%' }}>
        <div style={{ background: '#000', color: '#fff', textAlign: 'center', fontWeight: 'bold', padding: '8px 0', marginBottom: '14px', fontSize: '15px', letterSpacing: '0.5px' }}>
          Monthly Attendance Report
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', border: bk, marginBottom: '12px' }}>
          <tbody>
            <tr>
              <td style={{ width: '58%', padding: 0, borderRight: bk, verticalAlign: 'top' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr style={{ borderBottom: bk }}>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px', borderRight: bk, width: '125px', background: '#f0f0f0', whiteSpace: 'nowrap' }}>Location:</td>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px' }}>{locationName}</td>
                    </tr>
                    <tr style={{ borderBottom: bk }}>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px', borderRight: bk, background: '#f0f0f0', whiteSpace: 'nowrap' }}>Month &amp; Year:</td>
                      <td style={{ padding: 0 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <tbody>
                            <tr>
                              <td style={{ fontWeight: 'bold', padding: '5px 8px', borderRight: bk }}>{monthLabel}</td>
                              <td style={{ fontWeight: 'bold', padding: '5px 8px', width: '64px' }}>{selectedYear}</td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                    <tr style={{ borderBottom: bk }}>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px', borderRight: bk, background: '#f0f0f0', whiteSpace: 'nowrap' }}>Name:</td>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px' }}>{currentUser.name}</td>
                    </tr>
                    <tr style={{ borderBottom: bk }}>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px', borderRight: bk, background: '#f0f0f0', whiteSpace: 'nowrap' }}>DOJ:</td>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px' }}>{doj}</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px', borderRight: bk, background: '#f0f0f0', whiteSpace: 'nowrap' }}>Designation:</td>
                      <td style={{ fontWeight: 'bold', padding: '5px 8px' }}>{currentUser.designation || 'Programmer - GIS'}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td style={{ width: '42%', textAlign: 'center', verticalAlign: 'middle', fontWeight: 'bold', fontSize: '13px', padding: '10px' }}>
                <strong>PROJECT:</strong> Chhattisgarh Center of<br />Geo-Informatics (CGCOG)
              </td>
            </tr>
          </tbody>
        </table>

        <table style={{ width: '100%', borderCollapse: 'collapse', border: bk, tableLayout: 'fixed' }}>
          <colgroup>
            {Array.from({ length: days }, (_, i) => <col key={i} />)}
            {['H','L','A','P','TP'].map(h => <col key={h} style={{ width: '26px' }} />)}
          </colgroup>
          <thead>
            <tr>
              <th colSpan={days} style={{ border: bk, padding: '4px', textAlign: 'center', fontWeight: 'bold', fontSize: '11px' }}>
                DAYS OF THE MONTH
              </th>
              <th colSpan={5} style={{ border: bk, padding: '4px', textAlign: 'center', fontWeight: 'bold', fontSize: '11px' }}>
                Total
              </th>
            </tr>
            <tr>
              {Array.from({ length: days }, (_, i) => (
                <th key={i} style={{ border: bk, padding: '3px 1px', textAlign: 'center', fontSize: '10px', fontWeight: 'bold' }}>
                  {i + 1}
                </th>
              ))}
              {['H','L','A','P','TP'].map(h => (
                <th key={h} style={{ border: bk, padding: '3px 1px', textAlign: 'center', fontSize: '10px', fontWeight: 'bold' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {statuses.map((s, i) => (
                <td key={i} style={{ border: bk, padding: '4px 1px', textAlign: 'center', fontWeight: 'bold', fontSize: '11px', height: '32px' }}>
                  {s}
                </td>
              ))}
              {[H, L, A, P, TP].map((v, i) => (
                <td key={i} style={{ border: bk, padding: '4px 1px', textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>{v}</td>
              ))}
            </tr>
          </tbody>
        </table>

        <div style={{ marginTop: '14px', fontSize: '11.5px', lineHeight: '1.9' }}>
          <p style={{ margin: 0 }}><strong>1</strong>&nbsp;&nbsp;Please Use H- Holidays (Sundays and Client&apos;s Holidays)</p>
          <p style={{ margin: 0 }}><strong>2</strong>&nbsp;&nbsp;Please Use A- Absent</p>
          <p style={{ margin: 0 }}><strong>3</strong>&nbsp;&nbsp;Please Use P- Present</p>
          <p style={{ margin: 0 }}><strong>4</strong>&nbsp;&nbsp;Please Use L- Leave</p>
          <p style={{ margin: 0 }}><strong>5</strong>&nbsp;&nbsp;<strong>TP (H+L+P) - Total Pay Days</strong></p>
        </div>

        <div style={{ marginTop: '32px', fontSize: '12px', lineHeight: '1.9' }}>
          <p style={{ fontWeight: 'bold', margin: 0 }}>SIGNATURE OF NODAL OFFICER</p>
          <p style={{ margin: 0 }}><strong>Name-</strong>&nbsp;&nbsp;{managerName}</p>
          <p style={{ margin: 0 }}><strong>Designation-</strong> {managerDesignation}</p>
          <p style={{ margin: 0 }}><strong>Date -</strong> {signDate}</p>
        </div>
      </div>
    );
  };

  const renderMprReport = () => {
    const days = getDaysInMonth(selectedMonth, selectedYear);
    const monthFull = new Date(selectedYear, selectedMonth).toLocaleString('default', { month: 'long' });

    const rows = Array.from({ length: days }, (_, i) => {
      const day = i + 1;
      const dow = new Date(selectedYear, selectedMonth, day).getDay();
      const isSat = dow === 6, isSun = dow === 0;
      const isWeekend = isSat || isSun;
      const isPubHol = !isWeekend && dayInLeave(day, 'holiday');
      const isLeave  = !isWeekend && !isPubHol && dayInLeave(day);
      const dayTasks = (!isWeekend && !isPubHol) ? getTasksForDay(day) : [];

      let detail = '', status = '', bg = 'transparent';

      if (isWeekend) {
        detail = isSun ? 'SUNDAY' : 'SATURDAY';
        status = detail;
        bg = '#FDE8C8';
      } else if (isPubHol) {
        detail = 'Holiday';
        status = 'HOLIDAY';
        bg = '#C8F0C8';
      } else if (isLeave) {
        detail = 'LEAVE';
        status = 'LEAVE';
      } else if (dayTasks.length) {
        detail = dayTasks.map(t => t.title).join('; ');
        status = taskStatus(dayTasks);
      } else {
        detail = 'ABSENT';
        status = 'ABSENT';
      }

      return { day, date: fmtDisplay(selectedYear, selectedMonth, day), detail, status, bg, isWeekend };
    });

    const rowMinH = Math.max(22, Math.floor(840 / (days + 1)));
    const bk = '1px solid black';

    return (
      <div
        id="mpr-report"
        style={{
          fontFamily: 'Arial, sans-serif', background: '#fff',
          padding: '14px 18px', boxSizing: 'border-box', width: '100%',
          display: 'flex', flexDirection: 'column',
          minHeight: '1062px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #bbb', paddingBottom: '8px', marginBottom: '8px' }}>
          <div>
            {logoUrl ? (
              <img src={logoUrl} alt="Logo" style={{ height: '56px', objectFit: 'contain' }} />
            ) : (
              <div>
                <div style={{ fontSize: '24px', fontWeight: '900', letterSpacing: '1px', lineHeight: 1.05 }}>
                  <span style={{ color: '#bb0000' }}>RAM</span>
                  <span style={{ color: '#222' }}>T</span>
                  <span style={{ color: '#bb0000', fontStyle: 'italic' }}>e</span>
                  <span style={{ color: '#222' }}>CH</span>
                </div>
                <div style={{ fontSize: '7.5px', fontWeight: 'bold', color: '#444', letterSpacing: '1.5px', marginTop: '2px' }}>
                  SOFTWARE SOLUTIONS
                </div>
                <div style={{ fontSize: '7.5px', fontWeight: 'bold', color: '#444', letterSpacing: '1.5px' }}>
                  PRIVATE&nbsp;LIMITED
                </div>
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right', fontSize: '8px', color: '#555', lineHeight: 1.65 }}>
            {vendorAddr.split('\n').map((ln, i) => <div key={i}>{ln}</div>)}
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          <div style={{ fontWeight: 'bold', fontSize: '12px', textDecoration: 'underline' }}>
            Monthly Progress Report from 1- {monthFull} {selectedYear} to {days}- {monthFull} {selectedYear}
          </div>
          <div style={{ fontWeight: 'bold', fontSize: '12px', textDecoration: 'underline', marginTop: '2px' }}>
            {projectName}
          </div>
        </div>

        <div style={{ flex: 1, overflow: 'hidden' }}>
          <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', border: bk }}>
            <thead>
              <tr style={{ background: '#d8d8d8' }}>
                <th style={{ border: bk, padding: '4px 2px', textAlign: 'center', fontSize: '9px', width: '5%' }}>SR.<br />No.</th>
                <th style={{ border: bk, padding: '4px 2px', textAlign: 'center', fontSize: '9px', width: '13%' }}>Date</th>
                <th style={{ border: bk, padding: '4px 4px', textAlign: 'center', fontSize: '9px' }}>Task Details</th>
                <th style={{ border: bk, padding: '4px 2px', textAlign: 'center', fontSize: '9px', width: '12%' }}>Status</th>
                <th style={{ border: bk, padding: '4px 2px', textAlign: 'center', fontSize: '9px', width: '9%' }}>Remark</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.day} style={{ background: row.bg }}>
                  <td style={{ border: bk, padding: '2px 3px', textAlign: 'center', fontSize: '9px', fontWeight: row.isWeekend ? 'bold' : 'normal', minHeight: `${rowMinH}px`, verticalAlign: 'middle' }}>
                    {row.day}
                  </td>
                  <td style={{ border: bk, padding: '2px 3px', textAlign: 'center', fontSize: '9px', fontWeight: row.isWeekend ? 'bold' : 'normal', verticalAlign: 'middle' }}>
                    {row.date}
                  </td>
                  <td style={{ border: bk, padding: '2px 4px', fontSize: taskFont(row.detail), fontWeight: row.isWeekend ? 'bold' : 'normal', lineHeight: 1.35, wordBreak: 'break-word', verticalAlign: 'middle' }}>
                    {row.detail}
                  </td>
                  <td style={{ border: bk, padding: '2px 3px', textAlign: 'center', fontSize: '9px', fontWeight: 'bold', verticalAlign: 'middle' }}>
                    {row.status}
                  </td>
                  <td style={{ border: bk, padding: '2px 3px', fontSize: '9px', verticalAlign: 'middle' }}></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '14px', fontSize: '10.5px', lineHeight: 1.8, borderTop: '1px solid #ccc', paddingTop: '10px' }}>
          <div>
            <div style={{ height: '42px', borderBottom: '1px solid #555', width: '180px', marginBottom: '4px' }}></div>
            <p style={{ fontWeight: 'bold', margin: 0 }}>{currentUser.name}</p>
            <p style={{ margin: 0 }}>Designation – {currentUser.designation || 'Programmer (CGCOG)'}</p>
            {(currentUser as any).payroll_type && (
              <p style={{ margin: 0 }}>{(currentUser as any).payroll_type}</p>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ height: '42px', borderBottom: '1px solid #555', width: '180px', marginBottom: '4px', marginLeft: 'auto' }}></div>
            <p style={{ fontWeight: 'bold', margin: 0 }}>{managerName}</p>
            <p style={{ margin: 0 }}>Manager (CGCOG-GIS)</p>
          </div>
        </div>
      </div>
    );
  };

  const renderLeaveLetter = () => (
    <div style={{ background: '#fff', padding: '64px', maxWidth: '900px', margin: '0 auto', fontFamily: 'sans-serif', fontSize: '16px', lineHeight: 1.8, color: '#000', minHeight: '1000px' }}>
      <div className="no-print" style={{ marginBottom: '32px', background: '#eef2ff', border: '1px solid #c7d2fe', padding: '16px', borderRadius: '12px' }}>
        <label style={{ display: 'block', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#312e81', marginBottom: '8px' }}>
          Select From Applied Leaves
        </label>
        <div style={{ position: 'relative' }}>
          <select value={selectedLeaveId} onChange={handleSelectLeave}
            style={{ width: '100%', appearance: 'none', background: '#fff', border: '1px solid #a5b4fc', borderRadius: '8px', padding: '8px 36px 8px 12px', outline: 'none', fontSize: '14px' }}>
            <option value="">-- Manual Entry --</option>
            {leaves.map(l => (
              <option key={l.id} value={String(l.id)}>{l.type} Leave ({l.startDate} to {l.endDate})</option>
            ))}
          </select>
          <ChevronDown style={{ position: 'absolute', right: '10px', top: '10px', color: '#6366f1', pointerEvents: 'none' }} size={16} />
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <p style={{ margin: '2px 0' }}>To,</p>
        <p style={{ fontWeight: 'bold', margin: '2px 0' }}>The Manager – GIS (CHiPS)</p>
        <p style={{ margin: '2px 0' }}>Chhattisgarh State Infotech Promotion Society (CHiPS)</p>
        <p style={{ margin: '2px 0' }}>10th Floor, CBD Building,</p>
        <p style={{ margin: '2px 0' }}>Naya Raipur, Chhattisgarh</p>
      </div>

      <div style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
        <span>Subject:</span>
        <input value={letterSubject} onChange={e => setLetterSubject(e.target.value)}
          style={{ fontWeight: 'bold', borderBottom: '1px dashed #ccc', outline: 'none', flex: 1, background: 'transparent', fontSize: '16px' }} />
      </div>

      <p style={{ marginBottom: '16px' }}>Dear Sir,</p>
      <p style={{ marginBottom: '16px', textAlign: 'justify' }}>
        I am <strong>{currentUser.name}</strong>, working as a <strong>{currentUser.designation || 'Employee'}</strong> in the State Geo Portal at CHiPS, Raipur.
      </p>

      <textarea value={letterBodyReason} onChange={e => setLetterBodyReason(e.target.value)}
        placeholder="[Enter reason for leave here...]"
        style={{ width: '100%', minHeight: '100px', resize: 'none', outline: 'none', background: 'transparent', textAlign: 'justify', fontFamily: 'sans-serif', fontSize: '16px', lineHeight: 1.8, borderBottom: '1px dashed #e5e7eb', padding: '4px', display: 'block', boxSizing: 'border-box', marginBottom: '16px' }} />

      <textarea value={letterBodyRequest} onChange={e => setLetterBodyRequest(e.target.value)}
        placeholder="[Enter dates and request here...]"
        style={{ width: '100%', minHeight: '80px', resize: 'none', outline: 'none', background: 'transparent', textAlign: 'justify', fontFamily: 'sans-serif', fontSize: '16px', lineHeight: 1.8, borderBottom: '1px dashed #e5e7eb', padding: '4px', fontWeight: 'bold', display: 'block', boxSizing: 'border-box', marginBottom: '16px' }} />

      <p style={{ marginBottom: '16px' }}>I request your kind consideration and approval of my leave.</p>
      <p style={{ marginBottom: '64px' }}>Thanking you.</p>

      <p style={{ margin: '2px 0' }}>Yours sincerely,</p>
      <p style={{ fontWeight: 'bold', marginTop: '8px' }}>{currentUser.name}</p>
      <p style={{ margin: '2px 0' }}>{currentUser.designation} – State Geo Portal</p>
      <p style={{ margin: '2px 0' }}>RamTech Software Solution Private Limited</p>
    </div>
  );

  const monthNames = ['January','February','March','April','May','June',
    'July','August','September','October','November','December'];

  const analyticsData = useMemo(() => {
    const weeks = 12;
    const now = new Date();
    const data: { week: string; remaining: number; completed: number; ideal: number }[] = [];
    let cumulativeDone = 0;
    const totalTasks = tasks.length;
    const doneTasks = tasks.filter(t => t.status === Status.DONE).length;
    const idealSlope = totalTasks > 0 ? totalTasks / weeks : 0;

    for (let w = weeks - 1; w >= 0; w--) {
      const d = new Date(now);
      d.setDate(d.getDate() - w * 7);
      const weekStart = new Date(d);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      const completedThisWeek = tasks.filter(t => {
        if (t.status !== Status.DONE) return false;
        const doneDate = (t as any).updatedAt || t.dueDate;
        if (!doneDate) return false;
        const dt = new Date(doneDate);
        return dt >= weekStart && dt < weekEnd;
      }).length;
      cumulativeDone += completedThisWeek;

      const remaining = totalTasks - cumulativeDone;
      const ideal = Math.max(0, totalTasks - (weeks - w) * idealSlope);
      data.push({
        week: weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        remaining,
        completed: completedThisWeek,
        ideal: Math.round(ideal)
      });
    }
    return data;
  }, [tasks]);

  const velocityData = useMemo(() => {
    const weeks = 8;
    const now = new Date();
    return Array.from({ length: weeks }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (weeks - 1 - i) * 7);
      const weekStart = new Date(d);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      const completed = tasks.filter(t => {
        if (t.status !== Status.DONE) return false;
        const doneDate = (t as any).updatedAt || t.dueDate;
        if (!doneDate) return false;
        const dt = new Date(doneDate);
        return dt >= weekStart && dt < weekEnd;
      }).length;
      return {
        week: weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        completed
      };
    });
  }, [tasks]);

  const completionRate = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter(t => t.status === Status.DONE).length;
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }, [tasks]);

  const renderAnalyticsReport = () => (
    <div className="space-y-8 p-6">
      <h2 className="text-2xl font-bold text-gray-900">Analytics & Metrics</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
          <div className="flex items-center gap-2 text-indigo-600 mb-2">
            <Percent size={20} />
            <span className="font-bold text-sm uppercase">Completion Rate</span>
          </div>
          <p className="text-3xl font-bold text-indigo-700">{completionRate}%</p>
          <p className="text-xs text-indigo-600 mt-1">{tasks.filter(t => t.status === Status.DONE).length} of {tasks.length} tasks done</p>
        </div>
        <div className="p-4 bg-green-50 rounded-2xl border border-green-100">
          <div className="flex items-center gap-2 text-green-600 mb-2">
            <Zap size={20} />
            <span className="font-bold text-sm uppercase">Velocity (last 8w)</span>
          </div>
          <p className="text-3xl font-bold text-green-700">
            {velocityData.reduce((s, d) => s + d.completed, 0)}
          </p>
          <p className="text-xs text-green-600 mt-1">tasks completed</p>
        </div>
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
          <div className="flex items-center gap-2 text-amber-600 mb-2">
            <TrendingDown size={20} />
            <span className="font-bold text-sm uppercase">Remaining</span>
          </div>
          <p className="text-3xl font-bold text-amber-700">{tasks.filter(t => t.status !== Status.DONE).length}</p>
          <p className="text-xs text-amber-600 mt-1">tasks in progress</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Burndown</h3>
        <p className="text-sm text-gray-500 mb-4">Remaining work over time (ideal vs actual)</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analyticsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
              <Area type="monotone" dataKey="ideal" stroke="#E5E7EB" fill="#F3F4F6" strokeWidth={2} name="Ideal" />
              <Area type="monotone" dataKey="remaining" stroke="#6366F1" fill="#6366F1" fillOpacity={0.3} strokeWidth={2} name="Remaining" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Velocity</h3>
        <p className="text-sm text-gray-500 mb-4">Tasks completed per week</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={velocityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
              <Bar dataKey="completed" fill="#10B981" radius={[4, 4, 0, 0]} name="Completed" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`h-full flex flex-col overflow-hidden ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>

      <div className={`no-print border-b p-3 flex flex-wrap gap-2 justify-between items-center shadow-sm shrink-0 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>

        <div className="flex space-x-2 flex-wrap">
          {visibleTabs.map(({ key: rt, label }) => (
            <button key={rt} onClick={() => setActiveReport(rt)}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${
                activeReport === rt
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                  : darkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'
              }`}>
              {rt === 'attendance' ? <><Calendar size={15} />{label}</>
               : rt === 'mpr'        ? <><FileText size={15} />{label}</>
               : rt === 'leave'      ? <><FileText size={15} />{label}</>
               :                       <><TrendingDown size={15} />{label}</>}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeReport !== 'leave' && activeReport !== 'analytics' && (
            <div className={`flex items-center gap-1 p-1 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
              <select className={`bg-transparent text-sm font-bold outline-none p-1 cursor-pointer ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}
                value={selectedMonth} onChange={e => setSelectedMonth(+e.target.value)}>
                {monthNames.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
              <select className={`bg-transparent text-sm font-bold outline-none p-1 cursor-pointer ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}
                value={selectedYear} onChange={e => setSelectedYear(+e.target.value)}>
                {[2023,2024,2025,2026,2027].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          )}

          <button onClick={() => setShowSettings(s => !s)}
            className={`px-3 py-2 rounded-xl text-sm font-bold flex items-center gap-2 border transition-colors ${
              showSettings
                ? 'bg-indigo-600 text-white border-indigo-600'
                : darkMode ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}>
            <Settings size={15} /> Settings
          </button>

          {activeReport === 'mpr' && (
            <label className={`cursor-pointer px-3 py-2 border rounded-xl text-sm font-bold flex items-center gap-2 ${darkMode ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
              <ImageIcon size={15} /> Logo
              <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
            </label>
          )}

          <button onClick={handlePrint}
            className={`px-5 py-2 rounded-xl text-sm font-bold shadow-md flex items-center gap-2 ${darkMode ? 'bg-indigo-600 text-white hover:bg-indigo-500' : 'bg-gray-900 text-white hover:bg-gray-800'}`}>
            <Printer size={15} /> Print
          </button>
        </div>
      </div>

      {showSettings && (
        <div className={`no-print border-b px-4 py-3 grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-indigo-50 border-indigo-100 text-gray-700'}`}>
          {[
            ['DOJ', doj, setDoj],
            ['Location', locationName, setLocationName],
            ['Project Name', projectName, setProjectName],
            ['Manager Name', managerName, setManagerName],
            ['Manager Designation', managerDesignation, setManagerDesignation],
          ].map(([label, value, setter]: any) => (
            <div key={label}>
              <label className="block text-xs font-bold mb-1 opacity-70">{label}</label>
              <input value={value} onChange={e => setter(e.target.value)}
                className={`w-full text-xs p-1.5 rounded border outline-none ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`} />
            </div>
          ))}
          <div className="col-span-2 md:col-span-4">
            <label className="block text-xs font-bold mb-1 opacity-70">Vendor Address (one item per line)</label>
            <textarea value={vendorAddr} onChange={e => setVendorAddr(e.target.value)} rows={2}
              className={`w-full text-xs p-1.5 rounded border outline-none resize-none ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`} />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto p-6 print:p-0 print:overflow-visible">
        <div className="print-content shadow-xl print:shadow-none bg-white mx-auto print:w-full" style={{ maxWidth: '860px' }}>
          {activeReport === 'attendance' && renderAttendanceReport()}
          {activeReport === 'mpr'        && renderMprReport()}
          {activeReport === 'leave'      && renderLeaveLetter()}
          {activeReport === 'analytics'  && renderAnalyticsReport()}
          {activeReport === 'department' && (() => {
            const depts = [...new Set(users.map(u => u.department).filter(Boolean))].sort();
            const todayStr = new Date().toISOString().split('T')[0];
            const today = new Date(); today.setHours(0, 0, 0, 0);
            return (
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6">Department Report</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {depts.map(d => {
                    const deptUsers = users.filter(u => u.department === d);
                    const deptUserIds = new Set(deptUsers.map(u => u.id));
                    const presentToday = attendanceRecords.filter(r => {
                      const uid = r.userId || r.user?.id;
                      return uid && deptUserIds.has(uid) && (r.date === todayStr || (r.date && String(r.date).startsWith(todayStr)));
                    }).length;
                    const onLeaveToday = leaves.filter(l => {
                      if (l.status !== 'Approved' || !deptUserIds.has(l.userId)) return false;
                      const s = new Date(l.startDate); s.setHours(0, 0, 0, 0);
                      const e = new Date(l.endDate); e.setHours(0, 0, 0, 0);
                      return today >= s && today <= e;
                    }).length;
                    const deptTasks = tasks.filter(t => (t.assignee?.department === d || t.department === d) && t.status !== Status.DONE);
                    return (
                      <div key={d} className="bg-gray-50 rounded-2xl p-4 border border-gray-200">
                        <h3 className="font-bold text-gray-900 mb-3">{d}</h3>
                        <p className="text-sm text-gray-600">Headcount: {deptUsers.length}</p>
                        <p className="text-sm text-gray-600">Present today: {presentToday}</p>
                        <p className="text-sm text-gray-600">On leave: {onLeaveToday}</p>
                        <p className="text-sm text-gray-600">Active tasks: {deptTasks.length}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-content, .print-content * { visibility: visible; }
          .no-print { display: none !important; }

          .print-content {
            position: fixed !important;
            left: 0 !important; top: 0 !important;
            width: 100% !important; height: 100% !important;
            margin: 0 !important; padding: 0 !important;
            box-shadow: none !important;
            max-width: none !important;
          }

          @page {
            size: ${activeReport === 'attendance' ? 'A4 landscape' : 'A4 portrait'};
            margin: 8mm;
          }

          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          input, textarea, select {
            border: none !important;
            background: transparent !important;
            resize: none !important;
          }

          #attendance-report {
            width: 100% !important;
            height: calc(210mm - 16mm) !important;
            padding: 10mm !important;
            box-sizing: border-box !important;
            display: flex !important;
            flex-direction: column !important;
          }

          #attendance-report table {
            width: 100% !important;
            table-layout: fixed !important;
          }

          #mpr-report {
            height: calc(297mm - 16mm) !important;
            min-height: unset !important;
            display: flex !important;
            flex-direction: column !important;
            page-break-inside: avoid !important;
          }
          #mpr-report > div[style*="flex: 1"] {
            flex: 1 !important;
            overflow: hidden !important;
          }
          #mpr-report table {
            height: 100% !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ReportsView;
