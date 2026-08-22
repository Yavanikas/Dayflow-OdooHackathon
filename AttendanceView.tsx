import React, { useState, useEffect } from 'react';
import { AttendanceRecord, User, AttendanceStatus } from '../types';
import { api } from '../lib/api';
import { QuickPunchWidget } from './QuickPunchWidget';
import {
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Filter,
  PlusCircle,
  Search,
  ChevronRight,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react';

interface AttendanceViewProps {
  currentUser: User;
  allEmployees: User[];
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  currentUser,
  allEmployees,
}) => {
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>([]);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState<string>('');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Admin Manual Adjustment Modal State
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualEmpId, setManualEmpId] = useState('');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>('Present');
  const [manualCheckIn, setManualCheckIn] = useState('09:00 AM');
  const [manualCheckOut, setManualCheckOut] = useState('05:00 PM');
  const [manualNotes, setManualNotes] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const [attRes, todayRes] = await Promise.all([
        api.getAttendance({
          employeeId: selectedEmployeeFilter || undefined,
          date: selectedDateFilter || undefined,
        }),
        api.getTodayAttendance(),
      ]);

      setAttendanceList(attRes.attendance);
      setTodayRecord(todayRes.record);
    } catch (err) {
      console.error('Failed to load attendance records', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [selectedEmployeeFilter, selectedDateFilter]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualEmpId || !manualDate || !manualStatus) {
      setModalError('Please fill in all required fields.');
      return;
    }

    try {
      setModalLoading(true);
      setModalError(null);
      await api.manualAttendance({
        employee_id: manualEmpId,
        date: manualDate,
        status: manualStatus,
        check_in_time: manualStatus === 'Absent' || manualStatus === 'Leave' ? undefined : manualCheckIn,
        check_out_time: manualStatus === 'Absent' || manualStatus === 'Leave' ? undefined : manualCheckOut,
        notes: manualNotes || 'Admin manual log adjustment',
      });
      setShowManualModal(false);
      fetchAttendance();
    } catch (err: any) {
      setModalError(err.message || 'Failed to submit adjustment.');
    } finally {
      setModalLoading(false);
    }
  };

  // Filtered List based on search query
  const filteredList = attendanceList.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.employee_name?.toLowerCase().includes(q) ||
      item.employee_id.toLowerCase().includes(q) ||
      item.date.includes(q) ||
      item.status.toLowerCase().includes(q)
    );
  });

  // Calculate Metrics
  const totalPresent = attendanceList.filter((a) => a.status === 'Present').length;
  const totalHalfDay = attendanceList.filter((a) => a.status === 'Half-day').length;
  const totalLeave = attendanceList.filter((a) => a.status === 'Leave').length;
  const totalAbsent = attendanceList.filter((a) => a.status === 'Absent').length;
  const onTimePercentage = attendanceList.length > 0
    ? Math.round(((totalPresent + totalHalfDay) / attendanceList.length) * 100)
    : 100;

  const getStatusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case 'Present':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Present
          </span>
        );
      case 'Half-day':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3 h-3 text-amber-600" /> Half-Day
          </span>
        );
      case 'Leave':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Calendar className="w-3 h-3 text-blue-600" /> On Leave
          </span>
        );
      case 'Absent':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" /> Absent
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div id="attendance-section" className="space-y-4">
      {/* 1. Quick-Punch Widget at the Top */}
      <QuickPunchWidget
        user={currentUser}
        todayRecord={todayRecord}
        onAttendanceUpdated={fetchAttendance}
      />

      {/* 2. Attendance Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Present</span>
            <span className="p-1 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5">{totalPresent}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Full shifts logged</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Half-Day</span>
            <span className="p-1 rounded-md bg-amber-50 text-amber-600 border border-amber-200">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5">{totalHalfDay}</p>
          <p className="text-[11px] text-amber-600 font-medium mt-0.5">Partial hours</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">On Leave</span>
            <span className="p-1 rounded-md bg-blue-50 text-blue-600 border border-blue-200">
              <Calendar className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5">{totalLeave}</p>
          <p className="text-[11px] text-blue-600 font-medium mt-0.5">Approved leaves</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Absent</span>
            <span className="p-1 rounded-md bg-rose-50 text-rose-600 border border-rose-200">
              <XCircle className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5">{totalAbsent}</p>
          <p className="text-[11px] text-rose-600 font-medium mt-0.5">Unexcused missed</p>
        </div>

        <div className="col-span-2 sm:col-span-4 lg:col-span-1 bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">On-Time Rate</span>
            <span className="p-1 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-200">
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-indigo-600 mt-1.5">{onTimePercentage}%</p>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">Compliance health</p>
        </div>
      </div>

      {/* 3. Controls & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, ID, status..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg pl-8 pr-3 py-1.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
            />
          </div>

          {/* Admin Employee Filter */}
          {currentUser.role === 'Admin' && (
            <select
              value={selectedEmployeeFilter}
              onChange={(e) => setSelectedEmployeeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
            >
              <option value="">All Employees ({allEmployees.length})</option>
              {allEmployees.map((emp) => (
                <option key={emp.employee_id} value={emp.employee_id}>
                  {emp.full_name} ({emp.employee_id})
                </option>
              ))}
            </select>
          )}

          {/* Date Filter */}
          <input
            type="date"
            value={selectedDateFilter}
            onChange={(e) => setSelectedDateFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
          />

          {(selectedEmployeeFilter || selectedDateFilter || searchQuery) && (
            <button
              onClick={() => {
                setSelectedEmployeeFilter('');
                setSelectedDateFilter('');
                setSearchQuery('');
              }}
              className="text-xs text-indigo-600 hover:underline px-1 py-1 font-medium"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Admin Action: Manual Log Adjustment */}
        {currentUser.role === 'Admin' && (
          <button
            id="admin-manual-attendance-btn"
            onClick={() => {
              setManualEmpId(allEmployees[0]?.employee_id || '');
              setShowManualModal(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors shrink-0 shadow-xs"
          >
            <PlusCircle className="w-3.5 h-3.5 text-indigo-600" />
            <span>Manual Log Adjustment</span>
          </button>
        )}
      </div>

      {/* 4. Attendance Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              {currentUser.role === 'Admin' ? 'Company Attendance Records' : 'My Attendance Logs'}
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            Showing <strong className="text-slate-800">{filteredList.length}</strong> entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Employee</th>
                <th className="px-4 py-2.5">Check-In</th>
                <th className="px-4 py-2.5">Check-Out</th>
                <th className="px-4 py-2.5">Hours</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Remarks / Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    <Clock className="w-4 h-4 animate-spin mx-auto mb-1.5 text-indigo-600" />
                    Loading attendance records...
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No attendance records match your search criteria.
                  </td>
                </tr>
              ) : (
                filteredList.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap font-medium">
                      {rec.date}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{rec.employee_name || rec.employee_id}</div>
                      <div className="text-[10px] font-mono text-slate-400">{rec.employee_id}</div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-indigo-700 font-semibold whitespace-nowrap">
                      {rec.check_in_time || '--'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600 whitespace-nowrap">
                      {rec.check_out_time || '--'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                      {rec.working_hours ? `${rec.working_hours} hrs` : '--'}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{getStatusBadge(rec.status)}</td>
                    <td className="px-4 py-2.5 text-slate-500 truncate max-w-xs">{rec.notes || 'Automated Log'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Manual Log Adjustment Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-5 shadow-xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <UserCheck className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Manual Attendance Adjustment</h3>
              </div>
              <button
                onClick={() => setShowManualModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {modalError}
              </div>
            )}

            <form onSubmit={handleManualSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Select Employee *</label>
                <select
                  value={manualEmpId}
                  onChange={(e) => setManualEmpId(e.target.value)}
                  required
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  {allEmployees.map((emp) => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.full_name} ({emp.employee_id}) - {emp.designation}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Date *</label>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Status *</label>
                  <select
                    value={manualStatus}
                    onChange={(e) => setManualStatus(e.target.value as AttendanceStatus)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Present">Present</option>
                    <option value="Half-day">Half-day</option>
                    <option value="Leave">Leave</option>
                    <option value="Absent">Absent</option>
                  </select>
                </div>
              </div>

              {manualStatus !== 'Absent' && manualStatus !== 'Leave' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Check-in Time</label>
                    <input
                      type="text"
                      placeholder="09:00 AM"
                      value={manualCheckIn}
                      onChange={(e) => setManualCheckIn(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Check-out Time</label>
                    <input
                      type="text"
                      placeholder="05:00 PM"
                      value={manualCheckOut}
                      onChange={(e) => setManualCheckOut(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Admin Audit Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. Approved medical certificate adjustment"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors disabled:opacity-50 text-xs shadow-xs"
                >
                  {modalLoading ? 'Saving...' : 'Save & Log Audit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
