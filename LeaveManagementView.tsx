import React, { useState, useEffect, useRef } from 'react';
import { LeaveRequest, LeaveType, LeaveStatus, User } from '../types';
import { api } from '../lib/api';
import confetti from 'canvas-confetti';
import { TimeOffYearCalendar } from './TimeOffYearCalendar';
import {
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  PlusCircle,
  ShieldAlert,
  Send,
  MessageSquare,
  Sparkles,
  Info,
  Filter,
  UserCheck,
  LayoutGrid,
  ListFilter,
  Plus,
  Upload,
  Loader2,
  Paperclip,
  X,
} from 'lucide-react';

interface LeaveManagementViewProps {
  currentUser: User;
  allEmployees: User[];
  onLeaveActionCompleted: () => void;
}

export const LeaveManagementView: React.FC<LeaveManagementViewProps> = ({
  currentUser,
  allEmployees,
  onLeaveActionCompleted,
}) => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>('calendar');

  // Apply Leave Modal
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [leaveType, setLeaveType] = useState<LeaveType>('Paid');
  const [startDate, setStartDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [remarks, setRemarks] = useState<string>('');
  const [applyLoading, setApplyLoading] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  // Optional attachment (e.g. sick leave certificate)
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [attachmentUploading, setAttachmentUploading] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const handleAttachmentSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAttachmentError(null);
    setAttachmentName(file.name);

    try {
      setAttachmentUploading(true);
      const res = await api.uploadFile(file);
      setAttachmentUrl(res.url);
    } catch (err: any) {
      setAttachmentError(err.message || 'File upload failed. Please try again.');
      setAttachmentName(null);
      setAttachmentUrl(null);
    } finally {
      setAttachmentUploading(false);
    }
  };

  const handleRemoveAttachment = () => {
    setAttachmentName(null);
    setAttachmentUrl(null);
    setAttachmentError(null);
    if (attachmentInputRef.current) attachmentInputRef.current.value = '';
  };
  const [conflictPreCheck, setConflictPreCheck] = useState<{
    hasConflict: boolean;
    percentage: number;
    count: number;
    totalEmployees: number;
  } | null>(null);

  // Admin Review Modal
  const [reviewTarget, setReviewTarget] = useState<LeaveRequest | null>(null);
  const [adminComment, setAdminComment] = useState<string>('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await api.getLeaves();
      setLeaves(res.leave_requests);
    } catch (err) {
      console.error('Failed to load leaves', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleOpenApplyModal = (prefillDate?: string) => {
    if (prefillDate) {
      setStartDate(prefillDate);
      setEndDate(prefillDate);
    } else {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      const dayAfter = new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0];
      setStartDate(tomorrow);
      setEndDate(dayAfter);
    }
    setApplyError(null);
    setAttachmentName(null);
    setAttachmentUrl(null);
    setAttachmentError(null);
    setShowApplyModal(true);
  };


  // Check conflict in real-time when dates change in Apply Modal
  useEffect(() => {
    if (!startDate || !endDate) return;
    if (new Date(endDate) < new Date(startDate)) return;

    let isMounted = true;
    api
      .checkLeaveConflict(startDate, endDate)
      .then((res) => {
        if (isMounted) setConflictPreCheck(res);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [startDate, endDate]);

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveType || !startDate || !endDate || !remarks.trim()) {
      setApplyError('Please fill out all fields.');
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      setApplyError('End date cannot be earlier than start date.');
      return;
    }

    try {
      setApplyLoading(true);
      setApplyError(null);
      await api.applyLeave({
        leave_type: leaveType,
        start_date: startDate,
        end_date: endDate,
        remarks: remarks.trim(),
        attachment_url: attachmentUrl,
      });

      setShowApplyModal(false);
      setRemarks('');
      setAttachmentName(null);
      setAttachmentUrl(null);
      fetchLeaves();
      onLeaveActionCompleted();
    } catch (err: any) {
      setApplyError(err.message || 'Failed to submit leave request.');
    } finally {
      setApplyLoading(false);
    }
  };

  const handleReviewAction = async (status: 'Approved' | 'Rejected') => {
    if (!reviewTarget) return;
    try {
      setReviewLoading(true);
      setReviewError(null);
      await api.reviewLeave(reviewTarget.id, {
        status,
        admin_comments: adminComment.trim() || undefined,
      });

      if (status === 'Approved') {
        confetti({
          particleCount: 50,
          spread: 50,
          origin: { y: 0.6 },
        });
      }

      setReviewTarget(null);
      setAdminComment('');
      setReviewError(null);
      fetchLeaves();
      onLeaveActionCompleted();
    } catch (err: any) {
      setReviewError(err.message || 'Failed to review leave request.');
    } finally {
      setReviewLoading(false);
    }
  };

  // Filtered leaves
  const filteredLeaves = leaves.filter((l) => {
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    if (typeFilter !== 'all' && l.leave_type !== typeFilter) return false;
    return true;
  });

  const pendingCount = leaves.filter((l) => l.status === 'Pending').length;
  const approvedCount = leaves.filter((l) => l.status === 'Approved').length;
  const conflictCount = leaves.filter((l) => l.has_conflict && l.status === 'Pending').length;

  const calculateDays = (start: string, end: string) => {
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    if (isNaN(s) || isNaN(e) || e < s) return 0;
    return Math.ceil((e - s) / (1000 * 60 * 60 * 24)) + 1;
  };

  return (
    <div id="leave-management-section" className="space-y-4">
      {currentUser.role === 'Employee' ? (
        /* ================= EMPLOYEE TIME OFF CALENDAR VIEW ================= */
        <TimeOffYearCalendar
          currentUser={currentUser}
          leaves={leaves}
          onOpenNewLeaveModal={handleOpenApplyModal}
        />
      ) : (
        /* ================= ADMIN WORKFORCE LEAVE MANAGEMENT VIEW ================= */
        <>
          {/* 1. Admin Top Section: Header & Action Button */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div>
              <div className="flex items-center space-x-2">
                <span className="p-1 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-200">
                  <Calendar className="w-4 h-4" />
                </span>
                <h2 className="text-base font-bold text-slate-900">Workforce Leave Management &amp; Conflict Engine</h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Review workforce requests, audit quotas, inspect smart &gt;50% conflict alerts, and manage approvals.
              </p>
            </div>

            <button
              id="apply-leave-btn"
              onClick={() => handleOpenApplyModal()}
              className="inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold px-4 py-2 rounded-lg shadow-xs text-xs transition-all hover:scale-[1.01] active:scale-[0.99]"
            >
              <Plus className="w-3.5 h-3.5 text-white" />
              <span>Record Leave Request</span>
            </button>
          </div>

          {/* 2. Admin High-Priority Conflict Warning Banner (if any pending conflict exists) */}
          {conflictCount > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-amber-900 flex items-start space-x-3 shadow-xs">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-xs">
                <p className="font-bold text-amber-900">
                  High Workforce Absenteeism Alert (&gt;50% Conflict Triggered)
                </p>
                <p className="text-amber-800 leading-relaxed">
                  There is currently <strong>{conflictCount} pending leave request(s)</strong> that overlap with dates where
                  over 50% of the active staff is already on approved leave. Review workforce coverage before approving.
                </p>
              </div>
            </div>
          )}

          {/* 3. Leave Metrics Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Pending Approvals</span>
                <span className="p-1 rounded-md bg-amber-50 text-amber-600 border border-amber-200">
                  <Clock className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xl font-bold text-slate-900 mt-1.5">{pendingCount}</p>
              <p className="text-[11px] text-amber-600 font-medium mt-0.5">Awaiting decision</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Approved Requests</span>
                <span className="p-1 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xl font-bold text-slate-900 mt-1.5">{approvedCount}</p>
              <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Confirmed off-time</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Workforce Total</span>
                <span className="p-1 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-200">
                  <UserCheck className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xl font-bold text-indigo-600 mt-1.5">{allEmployees.length} Staff</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">Active workforce</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Conflict Triggers</span>
                <span className="p-1 rounded-md bg-rose-50 text-rose-600 border border-rose-200">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xl font-bold text-rose-700 mt-1.5">{conflictCount}</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">&gt;50% staff overlap</p>
            </div>
          </div>

          {/* 4. Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
            <div className="flex items-center space-x-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-semibold text-slate-600">Filter Company Requests:</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
              >
                <option value="all">All Leave Types</option>
                <option value="Paid">Paid Leave</option>
                <option value="Sick">Sick Leave</option>
                <option value="Unpaid">Unpaid Leave</option>
              </select>
            </div>
          </div>

          {/* 5. Leaves List / Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Company Leave Requests &amp; Review Queue
              </h3>
              <span className="text-[11px] text-slate-500">
                Showing <strong className="text-slate-800">{filteredLeaves.length}</strong> items
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {loading ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  <Clock className="w-4 h-4 animate-spin mx-auto mb-1.5 text-indigo-600" />
                  Loading leave records...
                </div>
              ) : filteredLeaves.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  No leave requests found matching the current filters.
                </div>
              ) : (
                filteredLeaves.map((req) => {
                  const isPending = req.status === 'Pending';
                  const hasConflict = req.has_conflict;

                  return (
                    <div
                      key={req.id}
                      className={`p-4 transition-colors hover:bg-slate-50/80 ${
                        hasConflict && isPending ? 'bg-amber-50/50 border-l-4 border-amber-500' : ''
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
                        {/* Left Details */}
                        <div className="space-y-1 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">{req.employee_name}</span>
                            <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                              {req.employee_id}
                            </span>
                            {req.department && (
                              <span className="text-[10px] text-slate-600 bg-slate-100 px-2 py-0.2 rounded-full border border-slate-200">
                                {req.department}
                              </span>
                            )}

                            {/* Leave Type Pill */}
                            <span
                              className={`text-[11px] px-2 py-0.2 rounded font-semibold ${
                                req.leave_type === 'Paid'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : req.leave_type === 'Sick'
                                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {req.leave_type} Leave
                            </span>

                            {/* Status Badge */}
                            <span
                              className={`text-[11px] px-2 py-0.2 rounded font-semibold ${
                                req.status === 'Approved'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : req.status === 'Rejected'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {req.status}
                            </span>
                          </div>

                          {/* Date Range & Duration */}
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                            <span className="font-semibold text-slate-800">
                              {req.start_date} to {req.end_date}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="font-mono text-indigo-600 font-bold">{req.days_count} day(s)</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-400 text-[11px]">Applied: {req.applied_at}</span>
                          </div>

                          {/* Reason */}
                          <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2 border border-slate-200 italic">
                            "{req.remarks}"
                          </p>

                          {req.attachment_url && (
                            <a
                              href={req.attachment_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[11px] text-indigo-600 hover:text-indigo-800 font-medium"
                            >
                              <Paperclip className="w-3.5 h-3.5" />
                              <span>View Attachment</span>
                            </a>
                          )}

                          {/* Smart Conflict Banner */}
                          {hasConflict && isPending && (
                            <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold text-amber-900">
                                  Workforce Conflict Alert ({req.conflict_percentage}% Overlap):
                                </span>{' '}
                                {req.conflict_details ||
                                  'More than 50% of the active staff is already on approved leave during this time window.'}
                              </div>
                            </div>
                          )}

                          {/* Admin Review Comments if any */}
                          {req.admin_comments && (
                            <div className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
                              <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                              <span>
                                <strong className="text-slate-700">HR Feedback:</strong> {req.admin_comments}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Right Admin Review Button */}
                        {isPending && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => {
                                setReviewTarget(req);
                                setAdminComment('');
                                setReviewError(null);
                              }}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded-lg transition-colors shadow-xs"
                            >
                              Review &amp; Decide
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}

      {/* Apply Leave Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-5 shadow-xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Apply for Time-Off</h3>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {applyError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {applyError}
              </div>
            )}

            <form onSubmit={handleApplySubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Leave Type *</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Paid', 'Sick', 'Unpaid'] as LeaveType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setLeaveType(t)}
                      className={`py-1.5 px-3 rounded-lg border text-center font-semibold text-xs transition-colors ${
                        leaveType === t
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {t} Leave
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Start Date *</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">End Date *</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Real-time Days Calculation & Pre-check Conflict Warning */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-slate-700">
                  <span className="font-medium">Total Duration:</span>
                  <span className="font-mono font-bold text-indigo-600">
                    {calculateDays(startDate, endDate)} working day(s)
                  </span>
                </div>

                {conflictPreCheck?.hasConflict && (
                  <div className="p-2 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      <strong>High Density Notice:</strong> {conflictPreCheck.percentage}% of the team is already on
                      approved leave for these dates. Management approval may be subject to team coverage.
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Remarks &amp; Reason *</label>
                <textarea
                  rows={3}
                  placeholder="State the purpose of your time-off request and any project handover details..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  required
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Attachment <span className="text-slate-400 font-normal">(Optional — e.g. sick leave certificate)</span>
                </label>
                <input
                  ref={attachmentInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                  onChange={handleAttachmentSelect}
                  className="hidden"
                />
                {!attachmentName ? (
                  <button
                    type="button"
                    onClick={() => attachmentInputRef.current?.click()}
                    disabled={attachmentUploading}
                    className="w-full flex items-center justify-center gap-1.5 border border-dashed border-slate-300 rounded-lg py-2 text-slate-500 hover:border-indigo-400 hover:text-indigo-600 transition-colors disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File (PDF or Image, up to 8MB)</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2 border border-slate-200 rounded-lg px-3 py-1.5 bg-slate-50">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {attachmentUploading ? (
                        <Loader2 className="w-3.5 h-3.5 text-indigo-500 animate-spin shrink-0" />
                      ) : (
                        <Paperclip className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      )}
                      <span className="truncate text-slate-700">
                        {attachmentUploading ? 'Uploading...' : attachmentName}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveAttachment}
                      className="text-slate-400 hover:text-rose-600 shrink-0"
                      aria-label="Remove attachment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {attachmentError && <p className="text-[10px] text-rose-600 mt-1">{attachmentError}</p>}
              </div>

              <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors font-medium text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={applyLoading}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5 text-xs shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{applyLoading ? 'Submitting...' : 'Submit Request'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-5 shadow-xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <UserCheck className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Review Leave Request</h3>
              </div>
              <button
                onClick={() => setReviewTarget(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {reviewError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {reviewError}
              </div>
            )}

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs text-slate-700">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Applicant:</span>
                <span className="font-bold text-slate-900">
                  {reviewTarget.employee_name} ({reviewTarget.employee_id})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Leave Type:</span>
                <span className="font-semibold text-indigo-700">{reviewTarget.leave_type} Leave</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Period:</span>
                <span className="font-mono text-slate-800">
                  {reviewTarget.start_date} to {reviewTarget.end_date} ({reviewTarget.days_count} days)
                </span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Remarks:</span>
                <p className="text-slate-700 italic bg-white p-2 rounded border border-slate-200">
                  "{reviewTarget.remarks}"
                </p>
              </div>

              {reviewTarget.attachment_url && (
                <div>
                  <a
                    href={reviewTarget.attachment_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>View Attachment</span>
                  </a>
                </div>
              )}

              {reviewTarget.has_conflict && (
                <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-800 flex items-start gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Over 50% workforce overlap:</span>{' '}
                    {reviewTarget.conflict_details || 'Multiple colleagues already approved for this period.'}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1 text-xs">
              <label className="block text-slate-700 font-semibold">Admin Comments / Feedback</label>
              <input
                type="text"
                placeholder="e.g. Approved. Coverage aligned with team."
                value={adminComment}
                onChange={(e) => setAdminComment(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium"
              >
                Cancel
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={reviewLoading}
                  onClick={() => handleReviewAction('Rejected')}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors disabled:opacity-50 flex items-center gap-1 shadow-xs"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
                <button
                  type="button"
                  disabled={reviewLoading}
                  onClick={() => handleReviewAction('Approved')}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors disabled:opacity-50 flex items-center gap-1 shadow-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve &amp; Log</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
