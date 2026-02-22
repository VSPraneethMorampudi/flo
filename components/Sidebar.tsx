
import React, { useState } from 'react';
import { LayoutDashboard, FolderKanban, CalendarDays, MessageSquare, Clock, Settings, X, FileBarChart, ChevronLeft, ChevronRight, Users } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  onClose: () => void;
  collapsed?: boolean;
  onCollapsedChange?: (v: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, isOpen, onClose, collapsed = false, onCollapsedChange }) => {
  const menuItems = [
    { id: 'dashboard', label: 'MIS', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'reports', label: 'Reports', icon: FileBarChart },
    { id: 'chat', label: 'Team Sync', icon: MessageSquare },
    { id: 'directory', label: 'Directory', icon: Users },
  ];

  const handleTabClick = (id: string) => {
    setActiveTab(id);
    onClose(); // Close sidebar on mobile when item clicked
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
            onClick={onClose}
        ></div>
      )}

      {/* Sidebar Container - Collapsible */}
      <aside 
        className={`fixed lg:static inset-y-0 left-0 z-50 bg-white/90 backdrop-blur-xl border-r border-gray-200 flex flex-col justify-between h-full transition-all duration-300 transform ${
            isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-20 w-64' : 'w-64'}`}
      >
        <div>
          <div className={`h-20 flex items-center justify-between border-b border-gray-100 ${collapsed ? 'px-3' : 'px-6'}`}>
            {!collapsed && (
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gradient-to-br from-google-blue to-google-green rounded-xl shadow-lg flex items-center justify-center text-white font-bold text-xl">
                  F
                </div>
                <span className="ml-3 font-bold text-xl text-gray-800 tracking-tight">Flowqet</span>
              </div>
            )}
            {collapsed && (
              <div className="w-10 h-10 bg-gradient-to-br from-google-blue to-google-green rounded-xl shadow-lg flex items-center justify-center text-white font-bold text-xl mx-auto">
                F
              </div>
            )}
            <button onClick={onClose} className={`lg:hidden text-gray-500 hover:text-gray-900 ${collapsed ? 'absolute right-2' : ''}`}>
              <X size={24} />
            </button>
          </div>

          <nav className={`p-4 space-y-2 mt-4 ${collapsed ? 'px-2' : ''}`}>
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-start rounded-2xl transition-all duration-200 group ${
                    collapsed ? 'px-3 py-3.5 justify-center' : 'px-4 py-3.5'
                  } ${
                    isActive
                      ? 'bg-gray-900 text-white shadow-lg shadow-gray-200'
                      : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon size={22} className={`${isActive ? 'text-white' : 'text-gray-500 group-hover:text-gray-900'} flex-shrink-0`} />
                  {!collapsed && <span className={`ml-3 font-medium ${isActive ? 'text-white' : ''}`}>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className={`p-4 border-t border-gray-100 space-y-2 mb-safe ${collapsed ? 'px-2' : ''}`}>
          <button 
            onClick={() => handleTabClick('settings')}
            title={collapsed ? 'Settings' : undefined}
            className={`w-full flex items-center rounded-2xl transition-all ${collapsed ? 'px-3 py-3 justify-center' : 'px-4 py-3'} ${activeTab === 'settings' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            <Settings size={22} />
            {!collapsed && <span className="ml-3 font-medium">Settings</span>}
          </button>
          {onCollapsedChange && (
            <button
              onClick={() => onCollapsedChange(!collapsed)}
              className="hidden lg:flex w-full items-center justify-center p-2 text-gray-400 hover:text-gray-600 rounded-lg"
              title={collapsed ? 'Expand' : 'Collapse'}
            >
              {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
