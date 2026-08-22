import React, { useState, useEffect } from 'react';
import { User, Role } from '../types';
import {
  Building2,
  Clock,
  ShieldCheck,
  User as UserIcon,
  LogOut,
  ChevronDown,
  Sparkles,
  Users,
  Bell,
  RefreshCw,
  CheckCircle2,
  Palette,
} from 'lucide-react';

interface HeaderProps {
  user: User | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  onQuickSwitchUser: (email: string) => void;
  onOpenProfile: () => void;
  onResetDemo: () => void;
  onOpenBackgroundStudio: () => void;
  notificationCount: number;
}

const DEMO_PERSONAS = [
  {
    name: 'Sarah Jenkins',
    email: 'admin@dayflow.io',
    role: 'Admin' as Role,
    title: 'Director of People Ops (Admin)',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  },
  {
    name: 'Alex Morgan',
    email: 'alex@dayflow.io',
    role: 'Employee' as Role,
    title: 'Staff Software Engineer',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  },
  {
    name: 'Priya Sharma',
    email: 'priya@dayflow.io',
    role: 'Employee' as Role,
    title: 'Lead Product Designer',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  },
  {
    name: 'Marcus Chen',
    email: 'marcus@dayflow.io',
    role: 'Employee' as Role,
    title: 'Principal Product Manager',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  },
];

export const Header: React.FC<HeaderProps> = ({
  user,
  activeTab,
  setActiveTab,
  onLogout,
  onQuickSwitchUser,
  onOpenProfile,
  onResetDemo,
  onOpenBackgroundStudio,
  notificationCount,
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
      setCurrentDate(
        now.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      );
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header id="dayflow-header" className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 text-slate-900 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Brand Logo & Name */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-xs text-white">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base tracking-tight text-slate-900">Dayflow</span>
                <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded tracking-wider">
                  HRMS Enterprise
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium leading-none">People Operations &amp; Payroll</p>
            </div>
          </div>

          {/* Center: Live Digital Clock & Date */}
          <div className="hidden md:flex items-center space-x-2.5 bg-slate-50 border border-slate-200 px-3 py-1 rounded-lg">
            <Clock className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
            <div className="text-xs">
              <span className="font-mono font-semibold text-slate-800">{currentTime}</span>
              <span className="mx-2 text-slate-300">|</span>
              <span className="text-slate-500">{currentDate}</span>
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center space-x-2">
            {/* Background Theme Studio Trigger */}
            <button
              id="header-background-studio-btn"
              onClick={onOpenBackgroundStudio}
              className="flex items-center space-x-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1.5 rounded-lg transition-colors shadow-xs"
              title="Change Background Pattern & Atmosphere"
            >
              <Palette className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Backgrounds</span>
            </button>

            {/* Quick Switch Persona Dropdown */}
            <div className="relative">
              <button
                id="persona-switch-btn"
                onClick={() => {
                  setShowPersonaMenu(!showPersonaMenu);
                  setShowUserMenu(false);
                }}
                className="flex items-center space-x-1.5 text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1.5 rounded-lg transition-colors shadow-xs"
                title="Switch between Admin and Employee personas"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Role Switcher</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {showPersonaMenu && (
                <div
                  id="persona-dropdown-menu"
                  className="absolute right-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 animate-in fade-in"
                >
                  <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Switch Role Perspective
                    </span>
                    <span className="text-[10px] text-indigo-600 font-semibold">1-Click Login</span>
                  </div>

                  <div className="py-1">
                    {DEMO_PERSONAS.map((p) => {
                      const isCurrent = user?.email.toLowerCase() === p.email.toLowerCase();
                      return (
                        <button
                          key={p.email}
                          onClick={() => {
                            onQuickSwitchUser(p.email);
                            setShowPersonaMenu(false);
                          }}
                          className={`w-full text-left px-3 py-2 flex items-center space-x-2.5 hover:bg-slate-50 transition-colors ${
                            isCurrent ? 'bg-indigo-50/60 border-l-2 border-indigo-600' : ''
                          }`}
                        >
                          <img
                            src={p.avatar}
                            alt={p.name}
                            className="w-7 h-7 rounded-full object-cover border border-slate-200"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-semibold text-slate-800 truncate">{p.name}</p>
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded font-medium ${
                                  p.role === 'Admin'
                                    ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                                }`}
                              >
                                {p.role}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">{p.title}</p>
                          </div>
                          {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="px-3 pt-1.5 border-t border-slate-100">
                    <button
                      onClick={() => {
                        onResetDemo();
                        setShowPersonaMenu(false);
                      }}
                      className="w-full text-center text-xs text-slate-500 hover:text-indigo-600 py-1 flex items-center justify-center space-x-1.5 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Reset Sample Seed Data</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Current User Pill / Menu */}
            {user && (
              <div className="relative">
                <button
                  id="user-profile-menu-btn"
                  onClick={() => {
                    setShowUserMenu(!showUserMenu);
                    setShowPersonaMenu(false);
                  }}
                  className="flex items-center space-x-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 py-1 px-2 rounded-lg transition-colors shadow-xs"
                >
                  <div className="w-6 h-6 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-xs overflow-hidden">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={user.full_name} className="w-full h-full object-cover" />
                    ) : (
                      user.full_name.charAt(0)
                    )}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-semibold text-slate-800 leading-tight">{user.full_name}</p>
                    <div className="flex items-center space-x-1">
                      <span
                        className={`inline-block w-1.5 h-1.5 rounded-full ${
                          user.role === 'Admin' ? 'bg-purple-500' : 'bg-emerald-500'
                        }`}
                      />
                      <span className="text-[10px] text-slate-500 capitalize">{user.role}</span>
                    </div>
                  </div>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {showUserMenu && (
                  <div
                    id="user-dropdown-menu"
                    className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 animate-in fade-in"
                  >
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900">{user.full_name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{user.employee_id}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>

                    <button
                      onClick={() => {
                        onOpenProfile();
                        setShowUserMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2 transition-colors"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-indigo-600" />
                      <span>My Profile &amp; Info</span>
                    </button>

                    <button
                      onClick={() => {
                        onOpenBackgroundStudio();
                        setShowUserMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2 transition-colors"
                    >
                      <Palette className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Background &amp; Atmosphere</span>
                    </button>

                    <button
                      onClick={() => {
                        onLogout();
                        setShowUserMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center space-x-2 transition-colors border-t border-slate-100"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-600" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
