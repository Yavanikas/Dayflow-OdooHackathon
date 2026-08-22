import { User, AttendanceRecord, LeaveRequest, AuditLog, PayrollRecord, DashboardStats } from '../types';

const TOKEN_KEY = 'dayflow_token';
const USER_KEY = 'dayflow_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const data = localStorage.getItem(USER_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch (e) {
    return null;
  }
}

export function setSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.detail || 'Request failed');
  }

  return data;
}

// Reads a File from an <input type="file"> into a base64 string (no data: prefix stripping needed server-side).
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export const api = {
  // Auth
  login: async (email: string, password: string): Promise<{ token: string; user: User }> => {
    const data = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setSession(data.token, data.user);
    return data;
  },

  register: async (payload: {
    email: string;
    password: string;
    full_name: string;
    role: 'Admin' | 'Employee';
    address?: string;
    phone?: string;
    base_salary?: number;
    department?: string;
    designation?: string;
    avatar_url?: string | null;
  }): Promise<{ token: string; user: User }> => {
    const data = await request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setSession(data.token, data.user);
    return data;
  },

  getMe: async (): Promise<{ user: User }> => {
    return request<{ user: User }>('/api/auth/me');
  },

  // Uploads a file (profile photo, leave attachment, etc). Works pre-login (used during Sign Up).
  uploadFile: async (file: File): Promise<{ url: string }> => {
    const dataUrl = await fileToBase64(file);
    return request<{ url: string }>('/api/upload', {
      method: 'POST',
      body: JSON.stringify({
        file_name: file.name,
        mime_type: file.type,
        data_base64: dataUrl,
      }),
    });
  },

  updateProfile: async (payload: { address?: string; phone?: string; full_name?: string; avatar_url?: string | null }): Promise<{ user: User }> => {
    const data = await request<{ message: string; user: User }>('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const current = getStoredUser();
    if (current) {
      localStorage.setItem(USER_KEY, JSON.stringify({ ...current, ...data.user }));
    }
    return data;
  },

  // Employees
  getEmployees: async (): Promise<{ employees: User[] }> => {
    return request<{ employees: User[] }>('/api/employees');
  },

  updateEmployee: async (
    employeeId: string,
    payload: {
      base_salary?: number;
      department?: string;
      designation?: string;
      role?: 'Admin' | 'Employee';
      full_name?: string;
      address?: string;
      phone?: string;
      avatar_url?: string | null;
    }
  ): Promise<{ employee: User }> => {
    return request<{ employee: User }>(`/api/employees/${employeeId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // Attendance
  getAttendance: async (params?: { employeeId?: string; date?: string }): Promise<{ attendance: AttendanceRecord[] }> => {
    const query = new URLSearchParams();
    if (params?.employeeId) query.append('employeeId', params.employeeId);
    if (params?.date) query.append('date', params.date);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<{ attendance: AttendanceRecord[] }>(`/api/attendance${queryString}`);
  },

  getTodayAttendance: async (): Promise<{ today: string; record: AttendanceRecord | null }> => {
    return request<{ today: string; record: AttendanceRecord | null }>('/api/attendance/today');
  },

  checkIn: async (notes?: string): Promise<{ message: string; record: AttendanceRecord }> => {
    return request<{ message: string; record: AttendanceRecord }>('/api/attendance/check-in', {
      method: 'POST',
      body: JSON.stringify({ notes }),
    });
  },

  checkOut: async (): Promise<{ message: string; record: AttendanceRecord }> => {
    return request<{ message: string; record: AttendanceRecord }>('/api/attendance/check-out', {
      method: 'POST',
    });
  },

  manualAttendance: async (payload: {
    employee_id: string;
    date: string;
    status: 'Present' | 'Absent' | 'Half-day' | 'Leave';
    check_in_time?: string;
    check_out_time?: string;
    notes?: string;
  }): Promise<{ message: string; record: AttendanceRecord }> => {
    return request<{ message: string; record: AttendanceRecord }>('/api/attendance/manual', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Leaves
  getLeaves: async (): Promise<{ leave_requests: LeaveRequest[] }> => {
    return request<{ leave_requests: LeaveRequest[] }>('/api/leaves');
  },

  checkLeaveConflict: async (startDate: string, endDate: string, leaveId?: string): Promise<{
    hasConflict: boolean;
    percentage: number;
    count: number;
    totalEmployees: number;
    conflictingEmployees: string[];
  }> => {
    return request('/api/leaves/check-conflict', {
      method: 'POST',
      body: JSON.stringify({ start_date: startDate, end_date: endDate, leave_id: leaveId }),
    });
  },

  applyLeave: async (payload: {
    leave_type: 'Paid' | 'Sick' | 'Unpaid';
    start_date: string;
    end_date: string;
    remarks: string;
    attachment_url?: string | null;
  }): Promise<{ message: string; leave: LeaveRequest }> => {
    return request<{ message: string; leave: LeaveRequest }>('/api/leaves', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  reviewLeave: async (
    id: string,
    payload: { status: 'Approved' | 'Rejected'; admin_comments?: string }
  ): Promise<{ message: string; leave: LeaveRequest }> => {
    return request<{ message: string; leave: LeaveRequest }>(`/api/leaves/${id}/review`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // Payroll
  getPayroll: async (month?: string): Promise<{ payroll: PayrollRecord[]; total_liability: number; month: string }> => {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return request<{ payroll: PayrollRecord[]; total_liability: number; month: string }>(`/api/payroll${query}`);
  },

  // Audit Logs
  getAuditLogs: async (): Promise<{ audit_logs: AuditLog[] }> => {
    return request<{ audit_logs: AuditLog[] }>('/api/audit-logs');
  },

  // Dashboard Stats
  getDashboardStats: async (): Promise<DashboardStats> => {
    return request<DashboardStats>('/api/dashboard/stats');
  },

  // Reset Demo DB
  resetDemoDb: async (): Promise<{ message: string }> => {
    return request<{ message: string }>('/api/reset-demo', {
      method: 'POST',
    });
  },
};
