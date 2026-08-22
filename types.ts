export type Role = 'Admin' | 'Employee';

export type AttendanceStatus = 'Present' | 'Absent' | 'Half-day' | 'Leave';

export type LeaveType = 'Paid' | 'Sick' | 'Unpaid';

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export interface User {
  id: string;
  employee_id: string; // e.g. EMP-001
  email: string;
  full_name: string;
  role: Role;
  address: string;
  phone: string;
  base_salary: number;
  department: string;
  designation: string;
  joined_date: string;
  avatar_url?: string;
}

export interface AttendanceRecord {
  id: string;
  employee_id: string;
  employee_name?: string;
  date: string; // YYYY-MM-DD
  check_in_time: string | null; // e.g. "09:04 AM"
  check_out_time: string | null; // e.g. "05:45 PM"
  status: AttendanceStatus;
  working_hours?: number;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name?: string;
  employee_designation?: string;
  department?: string;
  leave_type: LeaveType;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  days_count: number;
  remarks: string;
  status: LeaveStatus;
  admin_comments?: string;
  applied_at: string;
  reviewed_at?: string;
  attachment_url?: string | null;
  has_conflict?: boolean;
  conflict_percentage?: number;
  conflict_details?: string;
}

export interface AuditLog {
  id: string;
  admin_id: string;
  admin_name: string;
  action: string;
  target_id?: string;
  details: string;
  timestamp: string;
}

export interface PayrollRecord {
  employee_id: string;
  employee_name: string;
  designation: string;
  department: string;
  base_salary: number;
  unpaid_leaves_approved: number;
  leave_deduction: number;
  allowances: number;
  tax_deduction: number;
  net_salary: number;
  month: string; // e.g. "August 2026"
  payment_status: 'Paid' | 'Pending' | 'Processing';
  generated_at: string;
}

export interface DashboardStats {
  total_employees: number;
  today_present: number;
  today_absent: number;
  today_on_leave: number;
  pending_leaves: number;
  total_monthly_payroll: number;
}

export interface PublicHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  description?: string;
  type?: 'National' | 'Festival' | 'Optional';
}

