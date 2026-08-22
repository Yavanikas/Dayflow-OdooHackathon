import React, { useState, useEffect } from 'react';
import { User } from './types';
import { api, getStoredUser, clearSession } from './lib/api';
import { Header } from './components/Header';
import { AttendanceView } from './components/AttendanceView';
import { LeaveManagementView } from './components/LeaveManagementView';
import { PayrollView } from './components/PayrollView';
import { EmployeeDirectoryView } from './components/EmployeeDirectoryView';
import { AuditLogsView } from './components/AuditLogsView';
import { LoginScreen } from './components/LoginScreen';
import { UserProfileModal } from './components/UserProfileModal';
import {
  BackgroundLayer,
  BackgroundConfig,
  BACKGROUND_PRESETS,
} from './components/BackgroundLayer';
import { BackgroundSelectorModal } from './components/BackgroundSelectorModal';
import {
  Clock,
  Calendar,
  DollarSign,
  Users,
  ShieldAlert,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Palette,
} from 'lucide-react';

const DEFAULT_BG_CONFIG: BackgroundConfig = {
  themeId: 'dot-grid-aurora',
  patternOpacity: 70,
  showAmbientGlow: true,
  animated: true,
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'attendance' | 'leaves' | 'payroll' | 'employees' | 'audit'>('attendance');
  const [allEmployees, setAllEmployees] = useState<User[]>([]);
  const [todayAttendanceMap, setTodayAttendanceMap] = useState<Record<string, 'Present' | 'Absent' | 'Half-day' | 'Leave'>>({});
  const [isInitializing, setIsInitializing] = useState(true);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showBackgroundModal, setShowBackgroundModal] = useState(false);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Background Theme Configuration with LocalStorage Persistence
  const [bgConfig, setBgConfig] = useState<BackgroundConfig>(() => {
    try {
      const saved = localStorage.getItem('dayflow_bg_config');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to parse saved bg config', e);
    }
    return DEFAULT_BG_CONFIG;
  });

  const handleUpdateBgConfig = (newConfig: BackgroundConfig) => {
    setBgConfig(newConfig);
    try {
      localStorage.setItem('dayflow_bg_config', JSON.stringify(newConfig));
    } catch (e) {
      console.error(e);
    }
  };

  const currentPresetMeta = BACKGROUND_PRESETS.find((p) => p.id === bgConfig.themeId) || BACKGROUND_PRESETS[0];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Restore authenticated session on mount
  useEffect(() => {
    const initSession = async () => {
      const stored = getStoredUser();
      if (stored) {
        try {
          const res = await api.getMe();
          setCurrentUser(res.user);
        } catch (e) {
          clearSession();
          setCurrentUser(null);
        }
      }
      setIsInitializing(false);
    };

    initSession();
  }, []);

  // Fetch employees list whenever user logs in or profile changes
  const fetchEmployees = async () => {
    if (!currentUser) return;
    try {
      const res = await api.getEmployees();
      setAllEmployees(res.employees);
    } catch (e) {
      console.error('Failed to fetch employees', e);
    }
  };

  // Fetch today's attendance status for every employee (drives the presence indicators
  // on the Employee Directory cards: green = present, plane = on leave, yellow = absent).
  const fetchTodayAttendance = async () => {
    if (!currentUser) return;
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const res = await api.getAttendance({ date: todayStr });
      const map: Record<string, 'Present' | 'Absent' | 'Half-day' | 'Leave'> = {};
      for (const record of res.attendance) {
        map[record.employee_id] = record.status;
      }
      setTodayAttendanceMap(map);
    } catch (e) {
      console.error('Failed to fetch today attendance', e);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchEmployees();
      fetchTodayAttendance();
    }
  }, [currentUser]);

  const handleLogout = () => {
    clearSession();
    setCurrentUser(null);
    showToast('Signed out of Dayflow HRMS');
  };

  const handleQuickSwitchUser = async (email: string) => {
    try {
      const password = email.startsWith('admin') ? 'admin123' : 'emp123';
      const res = await api.login(email, password);
      setCurrentUser(res.user);
      showToast(`Switched perspective to ${res.user.full_name} (${res.user.role})`);
    } catch (e: any) {
      showToast(`Quick switch failed: ${e.message}`);
    }
  };

  const handleResetDemo = () => {
    if (currentUser?.role !== 'Admin') {
      showToast('Action restricted: Only Admin users can reset the demo database.');
      return;
    }
    setShowResetConfirmModal(true);
  };

  const handleConfirmReset = async () => {
    try {
      setResetLoading(true);
      await api.resetDemoDb();
      showToast('Database reset to initial sample state with 1 Admin and 3 Employees.');
      fetchEmployees();
      // Trigger reload of user profile
      const me = await api.getMe();
      setCurrentUser(me.user);
      setShowResetConfirmModal(false);
    } catch (e: any) {
      showToast(`Reset failed: ${e.message}`);
    } finally {
      setResetLoading(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-indigo-600">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-slate-500">Booting Dayflow HRMS Environment...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-transparent relative">
        <BackgroundLayer config={bgConfig} />
        <LoginScreen
          onLoginSuccess={(user) => {
            setCurrentUser(user);
            showToast(`Welcome back, ${user.full_name}!`);
          }}
          onOpenBackgroundStudio={() => setShowBackgroundModal(true)}
        />
        {showBackgroundModal && (
          <BackgroundSelectorModal
            config={bgConfig}
            onChangeConfig={handleUpdateBgConfig}
            onClose={() => setShowBackgroundModal(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900 relative">
      {/* Dynamic Background System */}
      <BackgroundLayer config={bgConfig} />

      {/* 1. Global Header Navigation */}
      <Header
        user={currentUser}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        onQuickSwitchUser={handleQuickSwitchUser}
        onOpenProfile={() => setShowProfileModal(true)}
        onResetDemo={handleResetDemo}
        onOpenBackgroundStudio={() => setShowBackgroundModal(true)}
        notificationCount={2}
      />

      {/* 2. Toast Notification Bar */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-bottom-3 border border-slate-800">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Floating Background Selector Trigger Button */}
      <div className="fixed bottom-5 left-5 z-40 hidden sm:block">
        <button
          id="floating-bg-switcher-btn"
          onClick={() => setShowBackgroundModal(true)}
          className="flex items-center space-x-2 bg-white/95 hover:bg-white text-slate-800 hover:text-indigo-600 px-3 py-2 rounded-xl shadow-lg border border-slate-200/90 text-xs font-semibold transition-all hover:scale-105 backdrop-blur-md group"
          title="Customize Background Theme & Atmosphere"
        >
          <div className="w-5 h-5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
            <Palette className="w-3 h-3" />
          </div>
          <div className="text-left leading-none">
            <p className="text-[10px] text-slate-400 font-medium">Background</p>
            <p className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 truncate max-w-[120px]">
              {currentPresetMeta.name.split('&')[0].trim()}
            </p>
          </div>
        </button>
      </div>

      {/* 3. Main Workspace Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 relative z-10">
        {/* Navigation Tabs Bar */}
        <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-1 flex items-center gap-1 overflow-x-auto shadow-xs">
          <button
            id="tab-attendance"
            onClick={() => setActiveTab('attendance')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'attendance'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Attendance &amp; Quick-Punch</span>
          </button>

          <button
            id="tab-leaves"
            onClick={() => setActiveTab('leaves')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'leaves'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{currentUser.role === 'Admin' ? 'Leave Approvals & Conflicts' : 'Time Off'}</span>
          </button>

          <button
            id="tab-payroll"
            onClick={() => setActiveTab('payroll')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'payroll'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Dynamic Payroll &amp; Payslips</span>
          </button>

          <button
            id="tab-employees"
            onClick={() => setActiveTab('employees')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'employees'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Employee Directory ({allEmployees.length})</span>
          </button>

          {currentUser.role === 'Admin' && (
            <button
              id="tab-audit"
              onClick={() => setActiveTab('audit')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === 'audit'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Admin Audit Trail</span>
            </button>
          )}
        </div>

        {/* Tab View Content */}
        {activeTab === 'attendance' && (
          <AttendanceView currentUser={currentUser} allEmployees={allEmployees} />
        )}

        {activeTab === 'leaves' && (
          <LeaveManagementView
            currentUser={currentUser}
            allEmployees={allEmployees}
            onLeaveActionCompleted={() => {
              fetchEmployees();
              fetchTodayAttendance();
            }}
          />
        )}

        {activeTab === 'payroll' && (
          <PayrollView
            currentUser={currentUser}
            allEmployees={allEmployees}
            onSalaryUpdated={() => {
              fetchEmployees();
            }}
          />
        )}

        {activeTab === 'employees' && (
          <EmployeeDirectoryView
            currentUser={currentUser}
            employees={allEmployees}
            todayAttendanceMap={todayAttendanceMap}
            onEmployeeUpdated={() => {
              fetchEmployees();
            }}
          />
        )}

        {activeTab === 'audit' && currentUser.role === 'Admin' && (
          <AuditLogsView currentUser={currentUser} />
        )}
      </main>

      {/* 4. Footer */}
      <footer className="border-t border-slate-200/80 bg-white/90 backdrop-blur-xs py-3.5 mt-auto relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            &copy; 2026 <strong className="text-slate-700">Dayflow HRMS</strong>. Enterprise Grade Human Resource &amp; Payroll Management.
          </p>
          <div className="flex items-center space-x-3 text-[11px] text-slate-500">
            <span>FastAPI Python Engine</span>
            <span>•</span>
            <span>React + Tailwind CSS</span>
            <span>•</span>
            <span>RBAC Authorization</span>
          </div>
        </div>
      </footer>

      {/* 5. User Profile Modal */}
      {showProfileModal && (
        <UserProfileModal
          user={currentUser}
          onClose={() => setShowProfileModal(false)}
          onProfileUpdated={async () => {
            const me = await api.getMe();
            setCurrentUser(me.user);
            fetchEmployees();
          }}
        />
      )}

      {/* 6. Background Theme & Atmosphere Studio Modal */}
      {showBackgroundModal && (
        <BackgroundSelectorModal
          config={bgConfig}
          onChangeConfig={handleUpdateBgConfig}
          onClose={() => setShowBackgroundModal(false)}
        />
      )}

      {/* 7. Reset Sample Seed Data Confirmation Modal */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-5 shadow-xl space-y-4 text-slate-900">
            <div className="flex items-center space-x-2 text-amber-600 border-b border-slate-100 pb-3">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900">Reset Demo Database?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will restore all attendance logs, pending and historical leave requests, and payroll entries back to the clean initial seed state (1 Admin and 3 sample Employees).
            </p>
            <div className="flex items-center justify-end space-x-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(false)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetLoading}
                onClick={handleConfirmReset}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors disabled:opacity-50 shadow-xs"
              >
                {resetLoading ? 'Resetting...' : 'Yes, Reset Database'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
