
import React, { useState, useMemo } from 'react';
import { User } from '../types';
import { isInternalUser } from '../types';
import { Search, MessageCircle, User as UserIcon, ChevronRight, LayoutGrid, GitBranch } from 'lucide-react';
import OrgChartView from './OrgChartView';

interface DirectoryViewProps {
  currentUser: User;
  users: User[];
  onNavigate: (tab: string) => void;
  /** When a user card is clicked, open User Detail (profile) */
  onUserClick?: (user: User) => void;
}

const TOP_DEPARTMENTS = ['Establishment', 'Project'];

const DirectoryView: React.FC<DirectoryViewProps> = ({ currentUser, users, onNavigate, onUserClick }) => {
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState<string>('all');
  const [filterTeam, setFilterTeam] = useState<'all' | 'my-team'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'orgchart'>('grid');

  const departments = useMemo(() => {
    const depts = Array.from(new Set(users.map(u => u.department).filter(Boolean))) as string[];
    const top = TOP_DEPARTMENTS.filter(d => depts.some(x => String(x).toLowerCase().includes(d.toLowerCase())));
    const rest = depts.filter(d => !TOP_DEPARTMENTS.some(t => String(d).toLowerCase().includes(t.toLowerCase())));
    return [...top, ...rest];
  }, [users]);

  const myReportIds = useMemo(() => {
    return new Set(users.filter(u => (u as any).reporting_to_user?.id === currentUser.id).map(u => u.id));
  }, [users, currentUser.id]);

  const filtered = useMemo(() => {
    return users.filter(u => {
      const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()) || (u.designation || '').toLowerCase().includes(search.toLowerCase());
      const matchDept = filterDept === 'all' || u.department === filterDept || (u.department && u.department.toLowerCase().includes(filterDept.toLowerCase()));
      const matchTeam = filterTeam === 'all' || u.id === currentUser.id || myReportIds.has(u.id);
      return matchSearch && matchDept && matchTeam;
    });
  }, [users, search, filterDept, filterTeam, myReportIds, currentUser.id]);

  const getOrgBadge = (u: User) => {
    if (isInternalUser(u)) return { label: 'CHiPS', cls: 'bg-blue-100 text-blue-700 border-blue-200' };
    const org = (u as any).payroll_type || u.department || 'Vendor';
    return { label: org.split(' ')[0] || 'Vendor', cls: 'bg-gray-100 text-gray-700 border-gray-200' };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Directory</h1>
        <p className="text-gray-500 mt-1">Personnel, designations, and reporting structure</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search by name, email, or designation..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
          />
        </div>
        <select
          value={filterDept}
          onChange={e => setFilterDept(e.target.value)}
          className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="all">All Departments</option>
          {departments.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select
          value={filterTeam}
          onChange={e => setFilterTeam(e.target.value)}
          className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="all">All personnel</option>
          <option value="my-team">My team ({myReportIds.size})</option>
        </select>
        <div className="flex rounded-xl border border-gray-200 overflow-hidden">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors ${viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
            title="Grid view"
          >
            <LayoutGrid size={18} />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('orgchart')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors ${viewMode === 'orgchart' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
            title="Org chart view"
          >
            <GitBranch size={18} />
            <span className="hidden sm:inline">Org chart</span>
          </button>
        </div>
      </div>

      {viewMode === 'orgchart' ? (
        <OrgChartView users={filtered} onUserClick={onUserClick} onNavigate={onNavigate} />
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(user => {
          const badge = getOrgBadge(user);
          const reportingTo = (user as any).reporting_to_user;
          return (
            <div
              key={user.id}
              className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all"
            >
              <div className="flex items-start justify-between">
                <div
                  className={`flex items-center gap-3 flex-1 min-w-0 ${onUserClick ? 'cursor-pointer' : ''}`}
                  onClick={() => onUserClick?.(user)}
                  role={onUserClick ? 'button' : undefined}
                >
                  <div className="relative shrink-0">
                    <img src={user.avatar} alt="" className="w-12 h-12 rounded-xl object-cover border-2 border-white shadow" />
                    <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                      user.status === 'online' ? 'bg-green-500' : user.status === 'away' ? 'bg-yellow-500' : user.status === 'busy' ? 'bg-red-500' : user.status === 'vacation' ? 'bg-purple-500' : user.status === 'out_of_office' ? 'bg-blue-400' : 'bg-gray-300'
                    }`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-900">{user.name}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">{user.designation || '—'}</p>
                    <p className="text-xs text-gray-400">{user.department || '—'}</p>
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); onNavigate('chat'); }}
                  className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors shrink-0"
                  title="Message"
                >
                  <MessageCircle size={18} />
                </button>
              </div>
              {reportingTo && (
                <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-gray-500">
                  <ChevronRight size={14} />
                  <span>Reports to: </span>
                  {onUserClick ? (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); const manager = users.find(u => u.id === reportingTo.id); if (manager) onUserClick(manager); }}
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      {reportingTo.name}
                    </button>
                  ) : (
                    <strong className="text-gray-700">{reportingTo.name}</strong>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-16 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
          <UserIcon size={48} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No personnel found</p>
          <p className="text-sm text-gray-400 mt-1">Try adjusting your search or filters</p>
        </div>
      )}
    </div>
  );
};

export default DirectoryView;
