import React, { useRef, useState } from 'react';
import { api } from '../lib/api';
import { User, Role } from '../types';
import {
  Building2,
  Lock,
  Mail,
  User as UserIcon,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Zap,
  Palette,
  Eye,
  EyeOff,
  Upload,
  Loader2,
  UserCircle2,
} from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: User) => void;
  onOpenBackgroundStudio?: () => void;
}

const PRESET_USERS = [
  {
    role: 'Admin',
    name: 'Sarah Jenkins',
    email: 'admin@dayflow.io',
    password: 'admin123',
    title: 'Director of People Ops',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    color: 'border-purple-500/50 bg-purple-950/30 text-purple-300',
  },
  {
    role: 'Employee',
    name: 'Alex Morgan',
    email: 'alex@dayflow.io',
    password: 'emp123',
    title: 'Staff Software Engineer',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    color: 'border-blue-500/50 bg-blue-950/30 text-blue-300',
  },
  {
    role: 'Employee',
    name: 'Priya Sharma',
    email: 'priya@dayflow.io',
    password: 'emp123',
    title: 'Lead Product Designer',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    color: 'border-cyan-500/50 bg-cyan-950/30 text-cyan-300',
  },
  {
    role: 'Employee',
    name: 'Marcus Chen',
    email: 'marcus@dayflow.io',
    password: 'emp123',
    title: 'Principal Product Manager',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    color: 'border-emerald-500/50 bg-emerald-950/30 text-emerald-300',
  },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, onOpenBackgroundStudio }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('admin@dayflow.io');
  const [password, setPassword] = useState('admin123');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<Role>('Employee');
  const [department, setDepartment] = useState('Engineering');
  const [designation, setDesignation] = useState('Senior Engineer');
  const [baseSalary, setBaseSalary] = useState(9000);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Profile photo upload (Sign Up)
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarError(null);
    setAvatarPreview(URL.createObjectURL(file));

    try {
      setAvatarUploading(true);
      const res = await api.uploadFile(file);
      setAvatarUrl(res.url);
    } catch (err: any) {
      setAvatarError(err.message || 'Photo upload failed. Please try another image.');
      setAvatarPreview(null);
      setAvatarUrl(null);
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSignUp && password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter your confirmation password.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      if (isSignUp) {
        const res = await api.register({
          email,
          password,
          full_name: fullName,
          role,
          department,
          designation,
          base_salary: Number(baseSalary),
          avatar_url: avatarUrl,
        });
        onLoginSuccess(res.user);
      } else {
        const res = await api.login(email, password);
        onLoginSuccess(res.user);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (preset: (typeof PRESET_USERS)[0]) => {
    setEmail(preset.email);
    setPassword(preset.password);
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.login(preset.email, preset.password);
      onLoginSuccess(res.user);
    } catch (err: any) {
      setErrorMsg(err.message || 'Quick login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-900 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Top Bar Background Switcher */}
      {onOpenBackgroundStudio && (
        <div className="absolute top-4 right-4 z-20">
          <button
            onClick={onOpenBackgroundStudio}
            className="flex items-center space-x-1.5 bg-white/90 hover:bg-white text-slate-700 hover:text-indigo-600 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs backdrop-blur-xs transition-all"
          >
            <Palette className="w-3.5 h-3.5 text-indigo-600" />
            <span>Background Options</span>
          </button>
        </div>
      )}

      {/* Background Decorative subtle gradients */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-1 relative z-10">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-600 shadow-sm text-white mb-1.5">
          <Building2 className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dayflow HRMS</h1>
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          Enterprise People Operations, Real-Time Attendance &amp; Dynamic Payroll System
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg relative z-10 space-y-4">
        {/* Quick Demo Login Cards */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              1-Click Demo Profiles (Pre-Configured)
            </span>
            <span className="text-[10px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.2 rounded border border-indigo-200">
              Instant Access
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {PRESET_USERS.map((preset) => (
              <button
                key={preset.email}
                onClick={() => handleQuickLogin(preset)}
                disabled={loading}
                className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 bg-slate-50/50 hover:bg-indigo-50/20 transition-all flex items-center space-x-2.5 group disabled:opacity-50"
              >
                <img
                  src={preset.avatar}
                  alt={preset.name}
                  className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-600">
                      {preset.name}
                    </p>
                    <span
                      className={`text-[9px] px-1 py-0.2 rounded font-bold ${
                        preset.role === 'Admin'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {preset.role}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate">{preset.title}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Traditional Credentials Form Box */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
          {/* Tab Switcher */}
          <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => {
                setIsSignUp(false);
                setErrorMsg(null);
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-colors ${
                !isSignUp ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Sign In (Existing User)
            </button>
            <button
              onClick={() => {
                setIsSignUp(true);
                setErrorMsg(null);
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-colors ${
                isSignUp ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Register New Profile
            </button>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            {isSignUp && (
              <>
                {/* Profile Photo Upload */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Profile Photo</label>
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center overflow-hidden shrink-0">
                      {avatarPreview ? (
                        <img src={avatarPreview} alt="Profile preview" className="w-full h-full object-cover" />
                      ) : (
                        <UserCircle2 className="w-7 h-7 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1">
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleAvatarSelect}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        disabled={avatarUploading}
                        className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow-xs transition-all disabled:opacity-60"
                      >
                        {avatarUploading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            <span>{avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                          </>
                        )}
                      </button>
                      <p className="text-[10px] text-slate-400 mt-1">Optional. PNG, JPG, WEBP, or GIF up to 8MB.</p>
                      {avatarError && <p className="text-[10px] text-rose-600 mt-1">{avatarError}</p>}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Full Name *</label>
                    <div className="relative">
                      <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Taylor Swift"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Account Role *</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as Role)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Employee">Employee</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Department</label>
                    <input
                      type="text"
                      placeholder="Engineering"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Designation</label>
                    <input
                      type="text"
                      placeholder="Staff Engineer"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Monthly Base Salary ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={baseSalary}
                    onChange={(e) => setBaseSalary(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Work Email *</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  placeholder="name@dayflow.io"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-9 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {isSignUp && (
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Confirm Password *</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className={`w-full bg-white border rounded-lg pl-8 pr-9 py-1.5 text-slate-800 focus:outline-none ${
                      confirmPassword && confirmPassword !== password
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-300 focus:border-indigo-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p className="text-[10px] text-rose-600 mt-1">Passwords do not match.</p>
                )}
              </div>
            )}

            <button
              id="auth-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <span>{loading ? 'Authenticating...' : isSignUp ? 'Create Dayflow Account' : 'Sign In to Dashboard'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
