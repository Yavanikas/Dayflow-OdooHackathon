import React, { useState, useEffect } from 'react';
import { AuditLog, User } from '../types';
import { api } from '../lib/api';
import {
  ShieldAlert,
  Search,
  Filter,
  Clock,
  UserCheck,
  DollarSign,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';

interface AuditLogsViewProps {
  currentUser: User;
}

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({ currentUser }) => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.getAuditLogs();
      setLogs(res.audit_logs);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const getActionBadge = (action: string) => {
    if (action.includes('SALARY')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
          <DollarSign className="w-3 h-3" /> Salary Modification
        </span>
      );
    }
    if (action.includes('LEAVE')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
          <Calendar className="w-3 h-3" /> Leave Decision
        </span>
      );
    }
    if (action.includes('ATTENDANCE')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3" /> Attendance Override
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
        <UserCheck className="w-3 h-3" /> System / Auth
      </span>
    );
  };

  const filteredLogs = logs.filter((log) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      log.action.toLowerCase().includes(q) ||
      log.admin_name.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      log.target_id?.toLowerCase().includes(q);

    const matchesAction =
      actionFilter === 'all' ||
      (actionFilter === 'salary' && log.action.includes('SALARY')) ||
      (actionFilter === 'leave' && log.action.includes('LEAVE')) ||
      (actionFilter === 'attendance' && log.action.includes('ATTENDANCE')) ||
      (actionFilter === 'auth' && (log.action.includes('USER') || log.action.includes('SYSTEM')));

    return matchesSearch && matchesAction;
  });

  return (
    <div id="audit-logs-section" className="space-y-4">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-600">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-slate-900">System Security &amp; Audit Logs</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable administrative trail tracking payroll overrides, leave adjudications, and access operations.
          </p>
        </div>

        <span className="text-xs font-mono text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200 font-semibold">
          RBAC Security Active
        </span>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search audit actions, administrator names, target IDs, or details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg pl-8 pr-3 py-1.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center space-x-2.5">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-700 font-medium focus:outline-none focus:border-indigo-500 focus:bg-white"
          >
            <option value="all">All Action Categories</option>
            <option value="salary">Salary Modifications</option>
            <option value="leave">Leave Adjudications</option>
            <option value="attendance">Attendance Adjustments</option>
            <option value="auth">User &amp; System Events</option>
          </select>
        </div>
      </div>

      {/* 3. Audit Log Timeline Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Chronological Event Stream</h3>
          <span className="text-[11px] text-slate-500">
            Total Logged Events: <strong className="text-slate-800">{filteredLogs.length}</strong>
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              <Clock className="w-4 h-4 animate-spin mx-auto mb-1.5 text-indigo-600" />
              Fetching audit records...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              No audit records found for the specified query.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="p-3.5 hover:bg-slate-50/80 transition-colors">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {getActionBadge(log.action)}
                    <span className="text-xs font-bold text-slate-900">{log.admin_name}</span>
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-50 px-1.5 py-0.2 rounded border border-slate-200">
                      {log.admin_id}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5 text-slate-500 font-mono text-[11px]">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{log.timestamp}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-700 mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 font-mono">
                  {log.details}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
