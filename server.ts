import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { DatabaseSync } from 'node:sqlite';

const JWT_SECRET = process.env.JWT_SECRET || 'dayflow-super-secure-jwt-secret-2026';
const DB_FILE = path.join(process.cwd(), 'dayflow.db');
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Allowed file types for uploads (profile photos + leave attachments)
const ALLOWED_UPLOAD_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

// Interface types
interface DBUser {
  id: string;
  employee_id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: 'Admin' | 'Employee';
  address: string;
  phone: string;
  base_salary: number;
  department: string;
  designation: string;
  joined_date: string;
  avatar_url?: string | null;
}

interface DBAttendance {
  id: string;
  employee_id: string;
  date: string; // YYYY-MM-DD
  check_in_time: string | null;
  check_out_time: string | null;
  status: 'Present' | 'Absent' | 'Half-day' | 'Leave';
  working_hours?: number;
  notes?: string;
}

interface DBLeaveRequest {
  id: string;
  employee_id: string;
  leave_type: 'Paid' | 'Sick' | 'Unpaid';
  start_date: string;
  end_date: string;
  days_count: number;
  remarks: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  admin_comments?: string;
  applied_at: string;
  reviewed_at?: string;
  attachment_url?: string | null;
}

interface DBAuditLog {
  id: string;
  admin_id: string;
  admin_name: string;
  action: string;
  target_id?: string;
  details: string;
  timestamp: string;
}

interface DatabaseSchema {
  users: DBUser[];
  attendance: DBAttendance[];
  leave_requests: DBLeaveRequest[];
  audit_logs: DBAuditLog[];
}

// Default Seed Data
function getSeedData(): DatabaseSchema {
  const salt = bcrypt.genSaltSync(10);
  const adminPass = bcrypt.hashSync('admin123', salt);
  const empPass = bcrypt.hashSync('emp123', salt);

  const todayStr = '2026-08-21';

  return {
    users: [
      {
        id: 'usr-1',
        employee_id: 'EMP-001',
        email: 'admin@dayflow.io',
        password_hash: adminPass,
        full_name: 'Sarah Jenkins',
        role: 'Admin',
        address: '142 Market Street, San Francisco, CA 94103',
        phone: '+1 (555) 234-5678',
        base_salary: 12500,
        department: 'Human Resources',
        designation: 'Director of People Operations',
        joined_date: '2024-01-15',
      },
      {
        id: 'usr-2',
        employee_id: 'EMP-002',
        email: 'alex@dayflow.io',
        password_hash: empPass,
        full_name: 'Alex Morgan',
        role: 'Employee',
        address: '784 Howard St, San Francisco, CA 94105',
        phone: '+1 (555) 345-6789',
        base_salary: 9500,
        department: 'Engineering',
        designation: 'Staff Software Engineer',
        joined_date: '2024-03-01',
      },
      {
        id: 'usr-3',
        employee_id: 'EMP-003',
        email: 'priya@dayflow.io',
        password_hash: empPass,
        full_name: 'Priya Sharma',
        role: 'Employee',
        address: '520 Mission St, San Francisco, CA 94105',
        phone: '+1 (555) 456-7890',
        base_salary: 8800,
        department: 'Product Design',
        designation: 'Lead Product Designer',
        joined_date: '2024-04-10',
      },
      {
        id: 'usr-4',
        employee_id: 'EMP-004',
        email: 'marcus@dayflow.io',
        password_hash: empPass,
        full_name: 'Marcus Chen',
        role: 'Employee',
        address: '1098 Folsom St, San Francisco, CA 94103',
        phone: '+1 (555) 567-8901',
        base_salary: 9200,
        department: 'Product Management',
        designation: 'Principal Product Manager',
        joined_date: '2024-02-20',
      },
    ],
    attendance: [
      {
        id: 'att-1',
        employee_id: 'EMP-001',
        date: todayStr,
        check_in_time: '08:50 AM',
        check_out_time: null,
        status: 'Present',
        working_hours: 4.5,
        notes: 'On-site Office Check-in',
      },
      {
        id: 'att-2',
        employee_id: 'EMP-002',
        date: todayStr,
        check_in_time: '09:12 AM',
        check_out_time: null,
        status: 'Present',
        working_hours: 4.2,
        notes: 'Remote Quick Punch',
      },
      {
        id: 'att-3',
        employee_id: 'EMP-003',
        date: todayStr,
        check_in_time: null,
        check_out_time: null,
        status: 'Leave',
        notes: 'Approved Medical Leave',
      },
      {
        id: 'att-4',
        employee_id: 'EMP-004',
        date: todayStr,
        check_in_time: '09:00 AM',
        check_out_time: '01:00 PM',
        status: 'Half-day',
        working_hours: 4.0,
        notes: 'Afternoon Client Offsite',
      },
      // Previous days for history
      {
        id: 'att-5',
        employee_id: 'EMP-002',
        date: '2026-08-20',
        check_in_time: '08:55 AM',
        check_out_time: '05:30 PM',
        status: 'Present',
        working_hours: 8.5,
      },
      {
        id: 'att-6',
        employee_id: 'EMP-002',
        date: '2026-08-19',
        check_in_time: '09:05 AM',
        check_out_time: '05:45 PM',
        status: 'Present',
        working_hours: 8.6,
      },
      {
        id: 'att-7',
        employee_id: 'EMP-003',
        date: '2026-08-20',
        check_in_time: '09:00 AM',
        check_out_time: '06:00 PM',
        status: 'Present',
        working_hours: 9.0,
      },
      {
        id: 'att-8',
        employee_id: 'EMP-004',
        date: '2026-08-20',
        check_in_time: '09:15 AM',
        check_out_time: '05:20 PM',
        status: 'Present',
        working_hours: 8.1,
      },
    ],
    leave_requests: [
      {
        id: 'lev-1',
        employee_id: 'EMP-003',
        leave_type: 'Sick',
        start_date: '2026-08-21',
        end_date: '2026-08-22',
        days_count: 2,
        remarks: 'Seasonal flu and fever recovery.',
        status: 'Approved',
        admin_comments: 'Take care and rest well. Medical cert received.',
        applied_at: '2026-08-20 04:30 PM',
        reviewed_at: '2026-08-20 05:15 PM',
      },
      {
        id: 'lev-2',
        employee_id: 'EMP-002',
        leave_type: 'Paid',
        start_date: '2026-08-25',
        end_date: '2026-08-28',
        days_count: 4,
        remarks: 'Annual family vacation trip.',
        status: 'Approved',
        admin_comments: 'Approved. Handover coverage aligned with Marcus.',
        applied_at: '2026-08-18 10:00 AM',
        reviewed_at: '2026-08-19 11:30 AM',
      },
      {
        id: 'lev-3',
        employee_id: 'EMP-004',
        leave_type: 'Unpaid',
        start_date: '2026-08-26',
        end_date: '2026-08-28',
        days_count: 3,
        remarks: 'Personal urgent family commitment overseas.',
        status: 'Pending',
        admin_comments: '',
        applied_at: '2026-08-21 09:15 AM',
      },
      {
        id: 'lev-4',
        employee_id: 'EMP-002',
        leave_type: 'Paid',
        start_date: '2026-01-15',
        end_date: '2026-01-16',
        days_count: 2,
        remarks: 'Winter family getaway after kite festival.',
        status: 'Approved',
        admin_comments: 'Approved. Enjoy the break!',
        applied_at: '2026-01-05 11:00 AM',
        reviewed_at: '2026-01-06 02:30 PM',
      },
      {
        id: 'lev-5',
        employee_id: 'EMP-003',
        leave_type: 'Paid',
        start_date: '2026-03-30',
        end_date: '2026-03-30',
        days_count: 1,
        remarks: 'Spring design conference attendance.',
        status: 'Approved',
        admin_comments: 'Approved under professional development.',
        applied_at: '2026-03-15 03:00 PM',
        reviewed_at: '2026-03-16 09:45 AM',
      },
      {
        id: 'lev-6',
        employee_id: 'EMP-004',
        leave_type: 'Paid',
        start_date: '2026-04-21',
        end_date: '2026-04-21',
        days_count: 1,
        remarks: 'Annual dental checkup and personal appointment.',
        status: 'Pending',
        admin_comments: '',
        applied_at: '2026-04-10 10:20 AM',
      },
      {
        id: 'lev-7',
        employee_id: 'EMP-002',
        leave_type: 'Paid',
        start_date: '2026-06-15',
        end_date: '2026-06-15',
        days_count: 1,
        remarks: 'Child school sports day.',
        status: 'Approved',
        admin_comments: 'Approved.',
        applied_at: '2026-06-02 09:00 AM',
        reviewed_at: '2026-06-03 10:00 AM',
      },
      {
        id: 'lev-8',
        employee_id: 'EMP-003',
        leave_type: 'Sick',
        start_date: '2026-06-28',
        end_date: '2026-06-29',
        days_count: 2,
        remarks: 'Dental surgery and recovery.',
        status: 'Pending',
        admin_comments: '',
        applied_at: '2026-06-20 02:15 PM',
      },
      {
        id: 'lev-9',
        employee_id: 'EMP-002',
        leave_type: 'Paid',
        start_date: '2026-07-01',
        end_date: '2026-07-01',
        days_count: 1,
        remarks: 'Mid-year project release break.',
        status: 'Rejected',
        admin_comments: 'Cannot approve due to critical Q3 deployment milestone on July 1.',
        applied_at: '2026-06-18 11:30 AM',
        reviewed_at: '2026-06-19 04:00 PM',
      },
    ],
    audit_logs: [
      {
        id: 'aud-1',
        admin_id: 'EMP-001',
        admin_name: 'Sarah Jenkins',
        action: 'LEAVE_APPROVAL',
        target_id: 'lev-1',
        details: 'Approved Sick leave for Priya Sharma (EMP-003) for 2 days.',
        timestamp: '2026-08-20 05:15 PM',
      },
      {
        id: 'aud-2',
        admin_id: 'EMP-001',
        admin_name: 'Sarah Jenkins',
        action: 'LEAVE_APPROVAL',
        target_id: 'lev-2',
        details: 'Approved Paid leave for Alex Morgan (EMP-002) for 4 days.',
        timestamp: '2026-08-19 11:30 AM',
      },
      {
        id: 'aud-3',
        admin_id: 'EMP-001',
        admin_name: 'Sarah Jenkins',
        action: 'SALARY_ADJUSTMENT',
        target_id: 'EMP-002',
        details: 'Updated base salary for Alex Morgan to $9,500/month following Q2 review.',
        timestamp: '2026-08-15 02:00 PM',
      },
    ],
  };
}

// Database Manager Helper (backed by a real SQLite file via Node's built-in node:sqlite)
class Database {
  private data: DatabaseSchema;
  private sqlite: DatabaseSync;

  constructor() {
    this.sqlite = new DatabaseSync(DB_FILE);
    this.sqlite.exec('PRAGMA journal_mode = WAL;');
    this.initSchema();
    this.data = this.load();
  }

  private initSchema() {
    this.sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT NOT NULL,
        address TEXT,
        phone TEXT,
        base_salary REAL,
        department TEXT,
        designation TEXT,
        joined_date TEXT,
        avatar_url TEXT
      );

      CREATE TABLE IF NOT EXISTS attendance (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL,
        date TEXT NOT NULL,
        check_in_time TEXT,
        check_out_time TEXT,
        status TEXT NOT NULL,
        working_hours REAL,
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS leave_requests (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL,
        leave_type TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        days_count INTEGER,
        remarks TEXT,
        status TEXT NOT NULL,
        admin_comments TEXT,
        applied_at TEXT,
        reviewed_at TEXT,
        attachment_url TEXT
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        admin_id TEXT,
        admin_name TEXT,
        action TEXT,
        target_id TEXT,
        details TEXT,
        timestamp TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_attendance_employee ON attendance(employee_id);
      CREATE INDEX IF NOT EXISTS idx_leave_employee ON leave_requests(employee_id);
    `);

    // Defensive migration: add new columns if this DB file predates them.
    try {
      this.sqlite.exec('ALTER TABLE users ADD COLUMN avatar_url TEXT;');
    } catch (e) {
      /* column already exists */
    }
    try {
      this.sqlite.exec('ALTER TABLE leave_requests ADD COLUMN attachment_url TEXT;');
    } catch (e) {
      /* column already exists */
    }
  }

  private isEmpty(): boolean {
    const row = this.sqlite.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    return row.count === 0;
  }

  private load(): DatabaseSchema {
    if (this.isEmpty()) {
      const seed = getSeedData();
      this.writeAll(seed);
      return seed;
    }
    return this.readAll();
  }

  private readAll(): DatabaseSchema {
    return {
      users: this.sqlite.prepare('SELECT * FROM users').all() as DBUser[],
      attendance: this.sqlite.prepare('SELECT * FROM attendance ORDER BY rowid DESC').all() as DBAttendance[],
      leave_requests: this.sqlite.prepare('SELECT * FROM leave_requests ORDER BY rowid DESC').all() as DBLeaveRequest[],
      audit_logs: this.sqlite.prepare('SELECT * FROM audit_logs ORDER BY rowid DESC').all() as DBAuditLog[],
    };
  }

  // Fully re-syncs the SQLite tables with the given in-memory schema.
  // (The rest of the app mutates `this.data` in place and calls save(),
  // so this replace-all-rows approach keeps that pattern working untouched.)
  private writeAll(data: DatabaseSchema) {
    this.sqlite.exec('BEGIN');
    try {
      this.sqlite.exec('DELETE FROM users; DELETE FROM attendance; DELETE FROM leave_requests; DELETE FROM audit_logs;');

      const insertUser = this.sqlite.prepare(`
        INSERT INTO users (id, employee_id, email, password_hash, full_name, role, address, phone, base_salary, department, designation, joined_date, avatar_url)
        VALUES ($id, $employee_id, $email, $password_hash, $full_name, $role, $address, $phone, $base_salary, $department, $designation, $joined_date, $avatar_url)
      `);
      for (const u of data.users) {
        insertUser.run({
          $id: u.id, $employee_id: u.employee_id, $email: u.email, $password_hash: u.password_hash,
          $full_name: u.full_name, $role: u.role, $address: u.address ?? null, $phone: u.phone ?? null,
          $base_salary: u.base_salary, $department: u.department, $designation: u.designation, $joined_date: u.joined_date,
          $avatar_url: u.avatar_url ?? null,
        });
      }

      const insertAtt = this.sqlite.prepare(`
        INSERT INTO attendance (id, employee_id, date, check_in_time, check_out_time, status, working_hours, notes)
        VALUES ($id, $employee_id, $date, $check_in_time, $check_out_time, $status, $working_hours, $notes)
      `);
      for (const a of data.attendance) {
        insertAtt.run({
          $id: a.id, $employee_id: a.employee_id, $date: a.date,
          $check_in_time: a.check_in_time ?? null, $check_out_time: a.check_out_time ?? null,
          $status: a.status, $working_hours: a.working_hours ?? null, $notes: a.notes ?? null,
        });
      }

      const insertLeave = this.sqlite.prepare(`
        INSERT INTO leave_requests (id, employee_id, leave_type, start_date, end_date, days_count, remarks, status, admin_comments, applied_at, reviewed_at, attachment_url)
        VALUES ($id, $employee_id, $leave_type, $start_date, $end_date, $days_count, $remarks, $status, $admin_comments, $applied_at, $reviewed_at, $attachment_url)
      `);
      for (const l of data.leave_requests) {
        insertLeave.run({
          $id: l.id, $employee_id: l.employee_id, $leave_type: l.leave_type, $start_date: l.start_date,
          $end_date: l.end_date, $days_count: l.days_count, $remarks: l.remarks, $status: l.status,
          $admin_comments: l.admin_comments ?? null, $applied_at: l.applied_at, $reviewed_at: l.reviewed_at ?? null,
          $attachment_url: l.attachment_url ?? null,
        });
      }

      const insertAudit = this.sqlite.prepare(`
        INSERT INTO audit_logs (id, admin_id, admin_name, action, target_id, details, timestamp)
        VALUES ($id, $admin_id, $admin_name, $action, $target_id, $details, $timestamp)
      `);
      for (const a of data.audit_logs) {
        insertAudit.run({
          $id: a.id, $admin_id: a.admin_id, $admin_name: a.admin_name, $action: a.action,
          $target_id: a.target_id ?? null, $details: a.details, $timestamp: a.timestamp,
        });
      }

      this.sqlite.exec('COMMIT');
    } catch (e) {
      this.sqlite.exec('ROLLBACK');
      throw e;
    }
  }

  public get(): DatabaseSchema {
    return this.data;
  }

  public save() {
    this.writeAll(this.data);
  }

  public resetToSeed() {
    this.data = getSeedData();
    this.save();
    return this.data;
  }
}

const db = new Database();

// Express App Setup
async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '12mb' }));

  // Serve uploaded files (profile photos, leave attachments, etc.)
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Helper: Conflict calculation
  // Check if >50% of total active employees are on approved leave for overlapping dates
  function checkLeaveConflict(startDate: string, endDate: string, excludeLeaveId?: string) {
    const totalEmployees = db.get().users.length;
    if (totalEmployees === 0) return { hasConflict: false, percentage: 0, count: 0, conflictingEmployees: [] };

    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();

    // Find all approved leaves that overlap with [start, end]
    const approvedLeaves = db.get().leave_requests.filter((l) => {
      if (excludeLeaveId && l.id === excludeLeaveId) return false;
      if (l.status !== 'Approved') return false;

      const lStart = new Date(l.start_date).getTime();
      const lEnd = new Date(l.end_date).getTime();
      return (start <= lEnd && end >= lStart);
    });

    const uniqueApprovedEmployees = new Set(approvedLeaves.map((l) => l.employee_id));
    const count = uniqueApprovedEmployees.size;
    const percentage = Math.round((count / totalEmployees) * 100);

    const conflictingNames = Array.from(uniqueApprovedEmployees).map((empId) => {
      const u = db.get().users.find((user) => user.employee_id === empId);
      return u ? `${u.full_name} (${empId})` : empId;
    });

    return {
      hasConflict: percentage >= 50,
      percentage,
      count,
      totalEmployees,
      conflictingEmployees: conflictingNames,
    };
  }

  // Helper: Format User without password_hash
  function sanitizeUser(user: DBUser) {
    const { password_hash, ...rest } = user;
    return rest;
  }

  // Auth Middleware
  interface AuthenticatedRequest extends Request {
    user?: DBUser;
  }

  function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({ error: 'Authentication required. Token missing.' });
      return;
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string; employee_id: string; role: string };
      const user = db.get().users.find((u) => u.id === decoded.id || u.employee_id === decoded.employee_id);
      if (!user) {
        res.status(401).json({ error: 'Invalid token: user not found.' });
        return;
      }
      req.user = user;
      next();
    } catch (err) {
      res.status(403).json({ error: 'Invalid or expired token.' });
      return;
    }
  }

  function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    if (!req.user || req.user.role !== 'Admin') {
      res.status(403).json({ error: 'Access denied. Administrator role required.' });
      return;
    }
    next();
  }

  // =====================
  // API ROUTES
  // =====================

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'Dayflow HRMS Engine', timestamp: new Date().toISOString() });
  });

  // =====================
  // FILE UPLOADS (profile photos, sign-up avatars, leave attachments)
  // =====================
  // Accepts a base64-encoded file (no multipart dependency required).
  // Public endpoint: profile photo upload happens during Sign Up, before a JWT exists.
  app.post('/api/upload', (req: Request, res: Response) => {
    try {
      const { file_name, mime_type, data_base64 } = req.body || {};

      if (!data_base64 || typeof data_base64 !== 'string') {
        return res.status(400).json({ error: 'No file data provided.' });
      }

      const ext = ALLOWED_UPLOAD_MIME[mime_type] || (file_name ? path.extname(file_name).toLowerCase() : '');
      if (!ext || !Object.values(ALLOWED_UPLOAD_MIME).includes(ext)) {
        return res.status(400).json({ error: 'Unsupported file type. Please upload a PNG, JPG, WEBP, GIF, or PDF.' });
      }

      // Strip any data URL prefix (e.g. "data:image/png;base64,")
      const rawBase64 = data_base64.includes(',') ? data_base64.split(',')[1] : data_base64;
      const buffer = Buffer.from(rawBase64, 'base64');

      // ~8MB cap per file
      if (buffer.length > 8 * 1024 * 1024) {
        return res.status(400).json({ error: 'File is too large. Maximum size is 8MB.' });
      }

      const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, uniqueName), buffer);

      return res.status(201).json({ message: 'File uploaded successfully', url: `/uploads/${uniqueName}` });
    } catch (err) {
      return res.status(500).json({ error: 'File upload failed due to an internal error.' });
    }
  });

  // Auth: Register (Sign Up)
  app.post('/api/auth/register', (req, res) => {
    try {
      const { email, password, full_name, role, address, phone, base_salary, department, designation, avatar_url } = req.body;

      if (!email || !password || !full_name) {
        return res.status(400).json({ error: 'Email, password, and full name are required.' });
      }

      const existingUser = db.get().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (existingUser) {
        return res.status(400).json({ error: 'User with this email already exists.' });
      }

      // Generate next employee ID
      const count = db.get().users.length + 1;
      const employee_id = req.body.employee_id || `EMP-${String(count).padStart(3, '0')}`;

      // Check employee ID uniqueness
      if (db.get().users.some((u) => u.employee_id === employee_id)) {
        return res.status(400).json({ error: `Employee ID ${employee_id} is already in use.` });
      }

      const salt = bcrypt.genSaltSync(10);
      const password_hash = bcrypt.hashSync(password, salt);

      const newUser: DBUser = {
        id: `usr-${Date.now()}`,
        employee_id,
        email: email.toLowerCase(),
        password_hash,
        full_name,
        role: role === 'Admin' ? 'Admin' : 'Employee',
        address: address || '100 Main St, San Francisco, CA',
        phone: phone || '+1 (555) 000-0000',
        base_salary: Number(base_salary) > 0 ? Number(base_salary) : 8000,
        department: department || 'Engineering',
        designation: designation || 'Associate Engineer',
        joined_date: new Date().toISOString().split('T')[0],
        avatar_url: avatar_url || null,
      };

      db.get().users.push(newUser);
      db.save();

      // Log action
      db.get().audit_logs.unshift({
        id: `aud-${Date.now()}`,
        admin_id: 'SYSTEM',
        admin_name: 'Registration Flow',
        action: 'USER_REGISTERED',
        target_id: newUser.employee_id,
        details: `New ${newUser.role} profile registered: ${newUser.full_name} (${newUser.employee_id}).`,
        timestamp: new Date().toLocaleString(),
      });
      db.save();

      const token = jwt.sign(
        { id: newUser.id, employee_id: newUser.employee_id, role: newUser.role, email: newUser.email },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.status(201).json({
        message: 'Registration successful',
        token,
        user: sanitizeUser(newUser),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Registration failed due to an internal error.' });
    }
  });

  // Auth: Login (Sign In)
  app.post('/api/auth/login', (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }

      const user = db.get().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const isMatch = bcrypt.compareSync(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const token = jwt.sign(
        { id: user.id, employee_id: user.employee_id, role: user.role, email: user.email },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.json({
        message: 'Login successful',
        token,
        user: sanitizeUser(user),
      });
    } catch (err) {
      return res.status(500).json({ error: 'Login failed due to an internal error.' });
    }
  });

  // Auth: Get Current User profile
  app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res) => {
    res.json({ user: sanitizeUser(req.user!) });
  });

  // Update Profile (Address, Phone, etc.)
  app.put('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res) => {
    const { address, phone, full_name, avatar_url } = req.body;
    const user = db.get().users.find((u) => u.id === req.user!.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (address !== undefined) user.address = address;
    if (phone !== undefined) user.phone = phone;
    if (full_name !== undefined) user.full_name = full_name;
    if (avatar_url !== undefined) user.avatar_url = avatar_url;

    db.save();
    return res.json({ message: 'Profile updated successfully', user: sanitizeUser(user) });
  });

  // =====================
  // USERS / EMPLOYEES
  // =====================

  // List all employees (Admin only or summary for list)
  app.get('/api/employees', authenticateToken, (req: AuthenticatedRequest, res) => {
    const users = db.get().users.map((u) => sanitizeUser(u));
    res.json({ employees: users });
  });

  // Admin: Update Employee Base Salary or Details
  app.put('/api/employees/:employeeId', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res) => {
    const { employeeId } = req.params;
    const { base_salary, department, designation, role, full_name, address, phone, avatar_url } = req.body;

    const user = db.get().users.find((u) => u.employee_id === employeeId);
    if (!user) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    if (base_salary !== undefined) {
      const numSalary = Number(base_salary);
      if (isNaN(numSalary) || numSalary < 0) {
        return res.status(400).json({ error: 'Base salary must be a valid non-negative number.' });
      }
      const oldSalary = user.base_salary;
      user.base_salary = numSalary;

      // Log salary audit
      db.get().audit_logs.unshift({
        id: `aud-${Date.now()}`,
        admin_id: req.user!.employee_id,
        admin_name: req.user!.full_name,
        action: 'SALARY_ADJUSTMENT',
        target_id: employeeId,
        details: `Adjusted base salary for ${user.full_name} (${employeeId}) from $${oldSalary.toLocaleString()} to $${numSalary.toLocaleString()}/mo.`,
        timestamp: new Date().toLocaleString(),
      });
    }

    if (department !== undefined) user.department = department;
    if (designation !== undefined) user.designation = designation;
    if (role !== undefined && (role === 'Admin' || role === 'Employee')) user.role = role;
    if (full_name !== undefined) user.full_name = full_name;
    if (address !== undefined) user.address = address;
    if (phone !== undefined) user.phone = phone;
    if (avatar_url !== undefined) user.avatar_url = avatar_url;

    db.save();
    return res.json({ message: 'Employee updated successfully', employee: sanitizeUser(user) });
  });

  // =====================
  // ATTENDANCE ENGINE
  // =====================

  // Get attendance records (For logged-in user, or all if Admin)
  app.get('/api/attendance', authenticateToken, (req: AuthenticatedRequest, res) => {
    const { employeeId, date } = req.query;
    let records = db.get().attendance;

    if (req.user!.role !== 'Admin') {
      // Non-admins only view their own attendance
      records = records.filter((a) => a.employee_id === req.user!.employee_id);
    } else if (employeeId) {
      records = records.filter((a) => a.employee_id === employeeId);
    }

    if (date) {
      records = records.filter((a) => a.date === date);
    }

    // Attach employee names
    const enriched = records.map((r) => {
      const emp = db.get().users.find((u) => u.employee_id === r.employee_id);
      return {
        ...r,
        employee_name: emp ? emp.full_name : r.employee_id,
      };
    });

    res.json({ attendance: enriched });
  });

  // Get Today's Status for Quick-Punch Widget
  app.get('/api/attendance/today', authenticateToken, (req: AuthenticatedRequest, res) => {
    const today = new Date().toISOString().split('T')[0];
    const record = db.get().attendance.find(
      (a) => a.employee_id === req.user!.employee_id && a.date === today
    );
    res.json({ today, record: record || null });
  });

  // Quick-Punch Check-In
  app.post('/api/attendance/check-in', authenticateToken, (req: AuthenticatedRequest, res) => {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    let record = db.get().attendance.find(
      (a) => a.employee_id === req.user!.employee_id && a.date === today
    );

    if (record && record.check_in_time) {
      return res.status(400).json({ error: 'You have already checked in today.' });
    }

    if (!record) {
      record = {
        id: `att-${Date.now()}`,
        employee_id: req.user!.employee_id,
        date: today,
        check_in_time: nowTime,
        check_out_time: null,
        status: 'Present',
        working_hours: 0,
        notes: req.body.notes || 'Quick-Punch Web Portal',
      };
      db.get().attendance.unshift(record);
    } else {
      record.check_in_time = nowTime;
      record.status = 'Present';
    }

    db.save();
    return res.json({ message: 'Checked in successfully!', record });
  });

  // Quick-Punch Check-Out
  app.post('/api/attendance/check-out', authenticateToken, (req: AuthenticatedRequest, res) => {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    const record = db.get().attendance.find(
      (a) => a.employee_id === req.user!.employee_id && a.date === today
    );

    if (!record || !record.check_in_time) {
      return res.status(400).json({ error: 'You have not checked in yet today.' });
    }

    record.check_out_time = nowTime;

    // Approximate calculation of working hours
    record.working_hours = 8.0;

    db.save();
    return res.json({ message: 'Checked out successfully!', record });
  });

  // Admin Manual Attendance Adjustment
  app.post('/api/attendance/manual', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res) => {
    const { employee_id, date, status, check_in_time, check_out_time, notes } = req.body;

    if (!employee_id || !date || !status) {
      return res.status(400).json({ error: 'employee_id, date, and status are required.' });
    }

    let record = db.get().attendance.find(
      (a) => a.employee_id === employee_id && a.date === date
    );

    if (record) {
      record.status = status;
      if (check_in_time !== undefined) record.check_in_time = check_in_time;
      if (check_out_time !== undefined) record.check_out_time = check_out_time;
      if (notes !== undefined) record.notes = notes;
    } else {
      record = {
        id: `att-${Date.now()}`,
        employee_id,
        date,
        check_in_time: check_in_time || '09:00 AM',
        check_out_time: check_out_time || '05:00 PM',
        status,
        working_hours: status === 'Half-day' ? 4 : status === 'Present' ? 8 : 0,
        notes: notes || 'Admin manual entry',
      };
      db.get().attendance.unshift(record);
    }

    // Log admin audit
    db.get().audit_logs.unshift({
      id: `aud-${Date.now()}`,
      admin_id: req.user!.employee_id,
      admin_name: req.user!.full_name,
      action: 'ATTENDANCE_OVERRIDE',
      target_id: employee_id,
      details: `Modified attendance for ${employee_id} on ${date}: Status set to ${status}.`,
      timestamp: new Date().toLocaleString(),
    });

    db.save();
    return res.json({ message: 'Attendance record saved', record });
  });

  // =====================
  // LEAVE ENGINE & CONFLICT DETECTION
  // =====================

  // Check Conflict API (can be queried before submitting or when admin reviews)
  app.post('/api/leaves/check-conflict', authenticateToken, (req: AuthenticatedRequest, res) => {
    const { start_date, end_date, leave_id } = req.body;
    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date are required.' });
    }

    const conflict = checkLeaveConflict(start_date, end_date, leave_id);
    return res.json(conflict);
  });

  // Get Leave Requests (Role filtered)
  app.get('/api/leaves', authenticateToken, (req: AuthenticatedRequest, res) => {
    let leaves = db.get().leave_requests;

    if (req.user!.role !== 'Admin') {
      leaves = leaves.filter((l) => l.employee_id === req.user!.employee_id);
    }

    // Enrich with user info and live conflict detection
    const enriched = leaves.map((l) => {
      const emp = db.get().users.find((u) => u.employee_id === l.employee_id);
      const conflict = checkLeaveConflict(l.start_date, l.end_date, l.id);

      return {
        ...l,
        employee_name: emp ? emp.full_name : l.employee_id,
        employee_designation: emp ? emp.designation : '',
        department: emp ? emp.department : '',
        has_conflict: conflict.hasConflict,
        conflict_percentage: conflict.percentage,
        conflict_details: conflict.hasConflict
          ? `High Leave Density Warning: ${conflict.percentage}% of the workforce (${conflict.count}/${conflict.totalEmployees}) is already on approved leave during this time window (${conflict.conflictingEmployees.join(', ') || 'multiple colleagues'}).`
          : undefined,
      };
    });

    res.json({ leave_requests: enriched });
  });

  // Submit Leave Request
  app.post('/api/leaves', authenticateToken, (req: AuthenticatedRequest, res) => {
    const { leave_type, start_date, end_date, remarks, attachment_url } = req.body;

    if (!leave_type || !start_date || !end_date || !remarks) {
      return res.status(400).json({ error: 'leave_type, start_date, end_date, and remarks are required.' });
    }

    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return res.status(400).json({ error: 'Invalid start or end date format.' });
    }

    if (endDate < startDate) {
      return res.status(400).json({ error: 'End date cannot be prior to start date.' });
    }

    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const days_count = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    const newLeave: DBLeaveRequest = {
      id: `lev-${Date.now()}`,
      employee_id: req.user!.employee_id,
      leave_type,
      start_date,
      end_date,
      days_count,
      remarks,
      status: 'Pending',
      admin_comments: '',
      applied_at: new Date().toLocaleString(),
      attachment_url: attachment_url || null,
    };

    db.get().leave_requests.unshift(newLeave);
    db.save();

    const conflict = checkLeaveConflict(start_date, end_date);

    return res.status(201).json({
      message: 'Leave request submitted successfully',
      leave: {
        ...newLeave,
        employee_name: req.user!.full_name,
        has_conflict: conflict.hasConflict,
        conflict_percentage: conflict.percentage,
      },
    });
  });

  // Admin: Approve or Reject Leave Request
  app.put('/api/leaves/:id/review', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res) => {
    const { id } = req.params;
    const { status, admin_comments } = req.body;

    if (!status || !['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "Approved" or "Rejected".' });
    }

    const leave = db.get().leave_requests.find((l) => l.id === id);
    if (!leave) {
      return res.status(404).json({ error: 'Leave request not found.' });
    }

    leave.status = status;
    leave.admin_comments = admin_comments || (status === 'Approved' ? 'Approved by HR.' : 'Rejected by HR.');
    leave.reviewed_at = new Date().toLocaleString();

    // If approved, update attendance entries for the date range
    if (status === 'Approved') {
      const start = new Date(leave.start_date);
      const end = new Date(leave.end_date);
      const cur = new Date(start);

      while (cur <= end) {
        const dateStr = cur.toISOString().split('T')[0];
        let att = db.get().attendance.find((a) => a.employee_id === leave.employee_id && a.date === dateStr);
        if (att) {
          att.status = 'Leave';
          att.notes = `Approved ${leave.leave_type} Leave`;
        } else {
          db.get().attendance.push({
            id: `att-${Date.now()}-${dateStr}`,
            employee_id: leave.employee_id,
            date: dateStr,
            check_in_time: null,
            check_out_time: null,
            status: 'Leave',
            working_hours: 0,
            notes: `Approved ${leave.leave_type} Leave`,
          });
        }
        cur.setDate(cur.getDate() + 1);
      }
    }

    // Audit Log
    const targetUser = db.get().users.find((u) => u.employee_id === leave.employee_id);
    db.get().audit_logs.unshift({
      id: `aud-${Date.now()}`,
      admin_id: req.user!.employee_id,
      admin_name: req.user!.full_name,
      action: status === 'Approved' ? 'LEAVE_APPROVAL' : 'LEAVE_REJECTION',
      target_id: leave.id,
      details: `${status} ${leave.leave_type} leave request for ${targetUser?.full_name || leave.employee_id} (${leave.days_count} days: ${leave.start_date} to ${leave.end_date}). Comments: "${leave.admin_comments}"`,
      timestamp: new Date().toLocaleString(),
    });

    db.save();
    return res.json({ message: `Leave request ${status.toLowerCase()} successfully`, leave });
  });

  // =====================
  // DYNAMIC PAYROLL ENGINE
  // =====================

  // Calculate Payroll Records
  app.get('/api/payroll', authenticateToken, (req: AuthenticatedRequest, res) => {
    const { month } = req.query;
    const currentMonth = (month as string) || 'August 2026';

    const usersToCalculate =
      req.user!.role === 'Admin'
        ? db.get().users
        : db.get().users.filter((u) => u.employee_id === req.user!.employee_id);

    const payrollRecords = usersToCalculate.map((user) => {
      // Calculate approved unpaid leaves
      const approvedUnpaidLeaves = db.get().leave_requests.filter(
        (l) => l.employee_id === user.employee_id && l.status === 'Approved' && l.leave_type === 'Unpaid'
      );

      const unpaidDaysCount = approvedUnpaidLeaves.reduce((acc, curr) => acc + curr.days_count, 0);

      // Mandatory Formula: Net Salary = Base Salary - ((Base Salary / 30) * Unpaid Leaves Approved)
      const perDayRate = user.base_salary / 30;
      const leaveDeduction = Math.round(perDayRate * unpaidDaysCount * 100) / 100;
      const allowances = Math.round(user.base_salary * 0.1); // 10% standard health & tech allowance
      const taxDeduction = Math.round((user.base_salary + allowances - leaveDeduction) * 0.05); // standard 5% tax

      const calculatedNet = Math.max(0, user.base_salary - leaveDeduction + allowances - taxDeduction);
      const pureFormulaNet = Math.max(0, user.base_salary - leaveDeduction);

      return {
        employee_id: user.employee_id,
        employee_name: user.full_name,
        designation: user.designation,
        department: user.department,
        base_salary: user.base_salary,
        unpaid_leaves_approved: unpaidDaysCount,
        leave_deduction: leaveDeduction,
        allowances,
        tax_deduction: taxDeduction,
        net_salary: pureFormulaNet, // as specified strictly: Base - ((Base / 30) * Unpaid)
        month: currentMonth,
        payment_status: 'Paid' as const,
        generated_at: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      };
    });

    res.json({
      payroll: payrollRecords,
      total_liability: payrollRecords.reduce((sum, p) => sum + p.net_salary, 0),
      month: currentMonth,
    });
  });

  // =====================
  // AUDIT LOGS (Admin Only)
  // =====================
  app.get('/api/audit-logs', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({ audit_logs: db.get().audit_logs });
  });

  // =====================
  // DASHBOARD STATS
  // =====================
  app.get('/api/dashboard/stats', authenticateToken, (req: AuthenticatedRequest, res) => {
    const today = new Date().toISOString().split('T')[0];
    const total_employees = db.get().users.length;
    const todayRecords = db.get().attendance.filter((a) => a.date === today);

    const today_present = todayRecords.filter((a) => a.status === 'Present' || a.status === 'Half-day').length;
    const today_on_leave = todayRecords.filter((a) => a.status === 'Leave').length;
    const today_absent = total_employees - today_present - today_on_leave;

    const pending_leaves = db.get().leave_requests.filter((l) => l.status === 'Pending').length;
    const total_monthly_payroll = db.get().users.reduce((sum, u) => sum + u.base_salary, 0);

    res.json({
      total_employees,
      today_present,
      today_absent: Math.max(0, today_absent),
      today_on_leave,
      pending_leaves,
      total_monthly_payroll,
    });
  });

  // Reset demo database endpoint
  app.post('/api/reset-demo', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res) => {
    db.resetToSeed();
    res.json({ message: 'Database reset to initial sample state with 1 Admin and 3 Employees.' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      // Middleware mode must not create a standalone HMR WebSocket server.
      // The preview proxy does not forward that socket reliably.
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dayflow HRMS server running on http://localhost:${PORT}`);
  });
}

startServer();
