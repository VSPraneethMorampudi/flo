import React, { useState, useMemo } from 'react';
import { User } from '../types';
import { isInternalUser } from '../types';
import { ChevronDown, ChevronRight, MessageCircle } from 'lucide-react';

interface OrgChartViewProps {
  users: User[];
  onUserClick?: (user: User) => void;
  onNavigate?: (tab: string) => void;
}

const OrgChartNode: React.FC<{
  user: User;
  children: User[];
  allUsers: User[];
  onUserClick?: (user: User) => void;
  onNavigate?: (tab: string) => void;
  level: number;
  getOrgBadge: (u: User) => { label: string; cls: string };
}> = ({ user, children, allUsers, onUserClick, onNavigate, level, getOrgBadge }) => {
  const [expanded, setExpanded] = useState(level < 2);
  const badge = getOrgBadge(user);

  return (
    <div className="flex flex-col items-start">
      <div className="flex items-start gap-2">
        {children.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(e => !e)}
            className="mt-5 p-1 text-gray-400 hover:text-indigo-600 rounded shrink-0"
            aria-label={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </button>
        )}
        <div
          className={`flex flex-col items-center ${children.length === 0 ? 'ml-6' : ''}`}
        >
          <div
            onClick={() => onUserClick?.(user)}
            className={`flex flex-col items-center p-4 rounded-2xl border-2 bg-white shadow-sm transition-all min-w-[140px] max-w-[180px] ${
              onUserClick ? 'cursor-pointer hover:shadow-md hover:border-indigo-300 hover:scale-[1.02]' : ''
            } border-gray-200`}
          >
            <img src={user.avatar} alt="" className="w-14 h-14 rounded-xl object-cover border-2 border-white shadow mb-2" />
            <span className="font-bold text-gray-900 text-sm text-center line-clamp-2">{user.name}</span>
            <span className="text-xs text-gray-500 text-center mt-0.5">{user.designation || '—'}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border mt-1 ${badge.cls}`}>
              {badge.label}
            </span>
            {onNavigate && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onNavigate('chat'); }}
                className="mt-2 p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                title="Message"
              >
                <MessageCircle size={14} />
              </button>
            )}
          </div>
          {children.length > 0 && (
            <div className="w-0.5 flex-1 bg-gray-200 mt-2 self-center" style={{ minHeight: 16 }} />
          )}
        </div>
      </div>
      {expanded && children.length > 0 && (
        <div className="flex gap-6 mt-4 pl-6 border-l-2 border-gray-100 ml-3">
          {children.map(child => (
            <OrgChartNode
              key={child.id}
              user={child}
              children={allUsers.filter(u => (u as any).reporting_to_user?.id === child.id)}
              allUsers={allUsers}
              onUserClick={onUserClick}
              onNavigate={onNavigate}
              level={level + 1}
              getOrgBadge={getOrgBadge}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const OrgChartView: React.FC<OrgChartViewProps> = ({ users, onUserClick, onNavigate }) => {
  const getOrgBadge = (u: User) => {
    if (isInternalUser(u)) return { label: 'CHiPS', cls: 'bg-blue-100 text-blue-700 border-blue-200' };
    const org = (u as any).payroll_type || u.department || 'Vendor';
    return { label: org.split(' ')[0] || 'Vendor', cls: 'bg-gray-100 text-gray-700 border-gray-200' };
  };

  const { roots, hasReporting } = useMemo(() => {
    const userIds = new Set(users.map(u => u.id));
    let roots = users.filter(u => {
      const managerId = (u as any).reporting_to_user?.id;
      if (!managerId) return true;
      return !userIds.has(managerId);
    });
    if (roots.length === 0) {
      const reportedToIds = new Set(users.map(u => (u as any).reporting_to_user?.id).filter(Boolean));
      roots = users.filter(u => !reportedToIds.has(u.id));
    }
    if (roots.length === 0) roots = users.slice(0, 1);
    const hasReporting = users.some(u => (u as any).reporting_to_user);
    return { roots, hasReporting };
  }, [users]);

  if (users.length === 0) return null;

  return (
    <div className="overflow-x-auto pb-8">
      <div className="inline-flex flex-col gap-6 min-w-max">
        {hasReporting && roots.length > 0 ? (
          roots.map(root => (
            <OrgChartNode
              key={root.id}
              user={root}
              children={users.filter(u => (u as any).reporting_to_user?.id === root.id)}
              allUsers={users}
              onUserClick={onUserClick}
              onNavigate={onNavigate}
              level={0}
              getOrgBadge={getOrgBadge}
            />
          ))
        ) : (
          <div className="flex flex-wrap gap-4 justify-center">
            {users.map(user => (
              <OrgChartNode
                key={user.id}
                user={user}
                children={[]}
                allUsers={users}
                onUserClick={onUserClick}
                onNavigate={onNavigate}
                level={0}
                getOrgBadge={getOrgBadge}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrgChartView;
