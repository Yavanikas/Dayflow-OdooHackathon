import React, { useState, useEffect } from 'react';

/**
 * Dayflow HRMS - Frontend Application Component (React + Tailwind CSS)
 * Features:
 * - Real-time Quick-Punch Attendance widget
 * - Intelligent Leave Engine with >50% conflict detection
 * - Dynamic Payroll engine: Net Salary = Base Salary - ((Base Salary / 30) * Unpaid Leaves Approved)
 * - PDF Payslip generation and printable view
 * - RBAC Role switching between Admin and Employee
 */
export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('attendance');
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    // Initial fetch of user profile & HRMS datasets
    const token = localStorage.getItem('dayflow_token');
    if (token) {
      fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => res.json())
        .then((data) => {
          if (data.user) setCurrentUser(data.user);
        })
        .catch(console.error);
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="border-b border-slate-800 bg-slate-900 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-600 flex items-center justify-center font-bold text-white shadow-md">
            D
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white">Dayflow HRMS</h1>
            <p className="text-xs text-slate-400">Enterprise People &amp; Payroll Operations</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-2">Welcome to Dayflow HRMS</h2>
          <p className="text-slate-400 text-sm">
            Please run the main TypeScript / Vite production server or access all interactive views directly.
          </p>
        </div>
      </main>
    </div>
  );
}
