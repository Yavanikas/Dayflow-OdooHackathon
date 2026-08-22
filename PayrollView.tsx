import React, { useState, useEffect } from 'react';
import { PayrollRecord, User } from '../types';
import { api } from '../lib/api';
import { generatePayslipPDF } from '../lib/pdf';
import {
  DollarSign,
  Download,
  Printer,
  Edit3,
  Calendar,
  Sparkles,
  Calculator,
  TrendingUp,
  FileCheck,
  Building,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

interface PayrollViewProps {
  currentUser: User;
  allEmployees: User[];
  onSalaryUpdated: () => void;
}

export const PayrollView: React.FC<PayrollViewProps> = ({
  currentUser,
  allEmployees,
  onSalaryUpdated,
}) => {
  const [payrollList, setPayrollList] = useState<PayrollRecord[]>([]);
  const [totalLiability, setTotalLiability] = useState<number>(0);
  const [selectedMonth, setSelectedMonth] = useState<string>('August 2026');
  const [loading, setLoading] = useState(true);

  // Admin Edit Salary Modal
  const [editTarget, setEditTarget] = useState<PayrollRecord | null>(null);
  const [newSalary, setNewSalary] = useState<number>(0);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Payslip Preview Modal
  const [previewRecord, setPreviewRecord] = useState<PayrollRecord | null>(null);

  const fetchPayroll = async () => {
    try {
      setLoading(true);
      const res = await api.getPayroll(selectedMonth);
      setPayrollList(res.payroll);
      setTotalLiability(res.total_liability);
    } catch (err) {
      console.error('Failed to load payroll records', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayroll();
  }, [selectedMonth]);

  const handleSalarySave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;

    if (isNaN(newSalary) || newSalary < 0) {
      setEditError('Base salary must be a positive number.');
      return;
    }

    try {
      setEditLoading(true);
      setEditError(null);
      await api.updateEmployee(editTarget.employee_id, {
        base_salary: newSalary,
      });

      setEditTarget(null);
      fetchPayroll();
      onSalaryUpdated();
    } catch (err: any) {
      setEditError(err.message || 'Failed to update base salary.');
    } finally {
      setEditLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div id="payroll-section" className="space-y-4">
      {/* 1. Header & Pay Period Selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-600">
              <DollarSign className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-slate-900">Dynamic Payroll Engine</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {currentUser.role === 'Admin'
              ? 'Real-time corporate salary computation with automated unpaid leave deductions.'
              : 'View monthly compensation breakdown and download certified digital payslips.'}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer text-xs"
            >
              <option value="August 2026">August 2026 (Current)</option>
              <option value="July 2026">July 2026</option>
              <option value="June 2026">June 2026</option>
              <option value="May 2026">May 2026</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Payroll Matrix / Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            {currentUser.role === 'Admin' ? 'Workforce Payroll Register' : 'My Compensation Register'}
          </h3>
          <span className="text-[11px] text-slate-500">
            Pay Period: <strong className="text-slate-800">{selectedMonth}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Employee</th>
                <th className="px-4 py-2.5">Department / Title</th>
                <th className="px-4 py-2.5">Base Salary</th>
                <th className="px-4 py-2.5">Unpaid Leaves</th>
                <th className="px-4 py-2.5">Deduction</th>
                <th className="px-4 py-2.5 text-right">Net Salary</th>
                <th className="px-4 py-2.5 text-center">Payslip</th>
                {currentUser.role === 'Admin' && <th className="px-4 py-2.5 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    <Sparkles className="w-4 h-4 animate-spin mx-auto mb-1.5 text-indigo-600" />
                    Calculating payroll summaries...
                  </td>
                </tr>
              ) : payrollList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No payroll records available for this cycle.
                  </td>
                </tr>
              ) : (
                payrollList.map((rec) => (
                  <tr key={rec.employee_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-xs text-slate-900">{rec.employee_name}</div>
                      <div className="text-[10px] font-mono text-slate-500">{rec.employee_id}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-slate-800 font-medium text-xs">{rec.designation}</div>
                      <div className="text-[10px] text-slate-500">{rec.department}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-800 whitespace-nowrap font-medium text-xs">
                      ${rec.base_salary.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {rec.unpaid_leaves_approved > 0 ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          {rec.unpaid_leaves_approved} day(s)
                        </span>
                      ) : (
                        <span className="text-slate-400 font-mono text-xs">0 days</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap text-xs">
                      {rec.leave_deduction > 0 ? (
                        <span className="text-rose-600 font-semibold">
                          -${rec.leave_deduction.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      ) : (
                        <span className="text-slate-400">$0.00</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-right whitespace-nowrap">
                      <span className="text-emerald-600 font-bold text-xs">
                        ${rec.net_salary.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          onClick={() => setPreviewRecord(rec)}
                          className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
                          title="Preview Formatted Payslip"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => generatePayslipPDF(rec)}
                          className="inline-flex items-center gap-1 px-2 py-0.8 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-semibold transition-colors"
                          title="Generate &amp; Download Certified PDF"
                        >
                          <Download className="w-3 h-3" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                    {currentUser.role === 'Admin' && (
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <button
                          onClick={() => {
                            setEditTarget(rec);
                            setNewSalary(rec.base_salary);
                            setEditError(null);
                          }}
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-indigo-600 transition-colors text-[11px] font-semibold px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit Base</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Edit Base Salary Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-5 shadow-xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <Edit3 className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Adjust Base Compensation</h3>
              </div>
              <button
                onClick={() => setEditTarget(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {editError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleSalarySave} className="space-y-3.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Employee:</span>
                  <span className="font-bold text-slate-900">
                    {editTarget.employee_name} ({editTarget.employee_id})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Designation:</span>
                  <span className="text-slate-800">{editTarget.designation}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Approved Unpaid Leaves:</span>
                  <span className="text-rose-600 font-mono font-semibold">{editTarget.unpaid_leaves_approved} days</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">New Monthly Base Salary ($) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={newSalary}
                    onChange={(e) => setNewSalary(Number(e.target.value))}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-slate-800 font-mono text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Dynamic Projected Formula preview */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-slate-700 text-xs">
                <p className="font-semibold text-slate-500">Projected Dynamic Net Salary:</p>
                <div className="flex items-center justify-between font-mono">
                  <span>Gross Base:</span>
                  <span>${newSalary.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between font-mono text-rose-600">
                  <span>Unpaid Deductions:</span>
                  <span>-${Math.round((newSalary / 30) * editTarget.unpaid_leaves_approved).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between font-mono font-bold text-emerald-600 pt-1 border-t border-slate-200">
                  <span>Net Payable:</span>
                  <span>
                    $
                    {Math.max(
                      0,
                      Math.round(newSalary - (newSalary / 30) * editTarget.unpaid_leaves_approved)
                    ).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors disabled:opacity-50 shadow-xs"
                >
                  {editLoading ? 'Saving...' : 'Save & Log Audit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Formatted Printable Payslip Modal */}
      {previewRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Digital Certified Payslip Preview</h3>
              </div>
              <button
                onClick={() => setPreviewRecord(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {/* Printable Payslip Body */}
            <div id="printable-payslip-content" className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-slate-800">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-lg font-black tracking-tight text-slate-900 flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-indigo-600" />
                    DAYFLOW HRMS
                  </h2>
                  <p className="text-xs text-slate-500">Enterprise People Operations &amp; Payroll</p>
                  <p className="text-[11px] text-slate-400">100 Market St, San Francisco, CA | payroll@dayflow.io</p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md text-xs font-bold uppercase tracking-wider">
                    Official Payslip
                  </span>
                  <p className="text-xs font-semibold text-slate-500 mt-1">Period: {previewRecord.month}</p>
                </div>
              </div>

              {/* Employee Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 uppercase text-[10px] font-bold block">Employee Name</span>
                  <span className="font-bold text-slate-900">{previewRecord.employee_name}</span>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[10px] font-bold block">Employee ID</span>
                  <span className="font-mono text-indigo-600 font-bold">{previewRecord.employee_id}</span>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[10px] font-bold block">Designation</span>
                  <span className="text-slate-800">{previewRecord.designation}</span>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[10px] font-bold block">Department</span>
                  <span className="text-slate-800">{previewRecord.department}</span>
                </div>
              </div>

              {/* Earnings and Deductions Table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Earnings */}
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5">
                  <h4 className="font-bold text-slate-800 uppercase text-[11px] border-b border-slate-200 pb-1.5">
                    Gross Earnings
                  </h4>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Base Salary</span>
                    <span className="font-mono font-semibold text-slate-900">${previewRecord.base_salary.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Allowances &amp; Health</span>
                    <span className="font-mono font-semibold text-slate-900">${previewRecord.allowances.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-indigo-700 pt-1">
                    <span>Total Gross</span>
                    <span className="font-mono">
                      ${(previewRecord.base_salary + previewRecord.allowances).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Deductions */}
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5">
                  <h4 className="font-bold text-slate-800 uppercase text-[11px] border-b border-slate-200 pb-1.5">
                    Deductions &amp; Penalties
                  </h4>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">
                      Unpaid Leaves ({previewRecord.unpaid_leaves_approved}d × ${((previewRecord.base_salary / 30)).toFixed(2)})
                    </span>
                    <span className="font-mono font-semibold text-rose-600">
                      -${previewRecord.leave_deduction.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Statutory Tax (5%)</span>
                    <span className="font-mono font-semibold text-rose-600">
                      -${previewRecord.tax_deduction.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-rose-600 pt-1">
                    <span>Total Deductions</span>
                    <span className="font-mono">
                      -${(previewRecord.leave_deduction + previewRecord.tax_deduction).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Net Salary Payable Callout */}
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-emerald-800">Net Salary Payable</span>
                  <p className="text-[11px] text-emerald-700">Computed on 30-day base minus unpaid leave penalty</p>
                </div>
                <div className="text-xl font-bold font-mono text-emerald-700">
                  ${previewRecord.net_salary.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium"
              >
                Close
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print View</span>
                </button>
                <button
                  type="button"
                  onClick={() => generatePayslipPDF(previewRecord)}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF Payslip</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
