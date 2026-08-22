import React, { useState } from 'react';
import { User } from '../types';
import { api } from '../lib/api';
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  DollarSign,
  Calendar,
  Save,
  CheckCircle2,
} from 'lucide-react';

interface UserProfileModalProps {
  user: User;
  onClose: () => void;
  onProfileUpdated: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  user,
  onClose,
  onProfileUpdated,
}) => {
  const [fullName, setFullName] = useState(user.full_name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [address, setAddress] = useState(user.address || '');
  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg(null);
      await api.updateProfile({
        full_name: fullName,
        phone,
        address,
      });
      setSavedSuccess(true);
      onProfileUpdated();
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 shadow-lg space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
          <div className="flex items-center space-x-2">
            <span className="p-1 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-200">
              <UserIcon className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-bold text-slate-900">My Employment Profile</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg leading-none"
          >
            &times;
          </button>
        </div>

        {errorMsg && (
          <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {errorMsg}
          </div>
        )}

        {savedSuccess && (
          <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Profile information updated successfully!</span>
          </div>
        )}

        {/* Read-only Employment Details Card */}
        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5 text-xs text-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Employee ID:</span>
            <span className="font-mono text-indigo-600 font-bold">{user.employee_id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Role:</span>
            <span className="font-bold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200 text-[10px]">
              {user.role}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Department:</span>
            <span className="font-semibold text-slate-900">{user.department}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Designation:</span>
            <span className="font-semibold text-slate-900">{user.designation}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Official Email:</span>
            <span className="font-mono text-slate-700">{user.email}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Base Salary:</span>
            <span className="font-mono text-emerald-600 font-bold">
              ${user.base_salary.toLocaleString('en-US', { minimumFractionDigits: 2 })}/mo
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Joined Company:</span>
            <span className="text-slate-600">{user.joined_date}</span>
          </div>
        </div>

        {/* Editable Fields Form */}
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Residential / Contact Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-2.5 pt-2.5 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{loading ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
