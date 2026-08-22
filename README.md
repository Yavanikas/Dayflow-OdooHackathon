# Dayflow HRMS - Enterprise Human Resource & Payroll Management System

**Dayflow** is a production-ready, enterprise-grade Human Resource Management System (HRMS) designed with strict Role-Based Access Control (RBAC), intelligent leave conflict detection, real-time quick-punch attendance, and automated dynamic payroll processing.

---

## 🚀 Key System Features

1. **Strict Role-Based Access Control (RBAC)**
   - **Admin (HR Director / Ops)**: Full visibility into workforce attendance, leave approvals/rejections with smart conflict warnings, base salary modifications, employee onboarding, and system audit logs.
   - **Employee (Staff)**: One-click attendance clock-in/out, personal attendance log, leave application, dynamic salary breakdown, and digital PDF payslip download.

2. **Quick-Punch Attendance Widget**
   - One-click Check-in and Check-out with live digital clock, geolocation/IP simulation, shift elapsed timer, and confetti celebration on check-in.
   - Full daily and weekly attendance matrix with status filtering (Present, Half-day, Leave, Absent) and Admin manual adjustment override with audit logging.

3. **Smart Leave Conflict Engine**
   - Real-time detection that alerts HR and applicants when **>50% of the active staff** is already on approved leave during the selected date window.
   - Admin approval queue with conflict badges and audit logging.

4. **Dynamic Payroll & Digital Payslips**
   - Automated Net Salary formula:
     $$\text{Net Salary} = \text{Base Salary} - \left( \frac{\text{Base Salary}}{30} \times \text{Approved Unpaid Leaves} \right)$$
   - Admin live base salary editor with immediate recalculation.
   - One-click certified PDF Payslip generation (and formatted in-app printable view).

5. **Immutable Audit Trail**
   - Complete historical logging of administrative actions including salary adjustments, leave decisions, attendance overrides, and user onboarding.

---

## 👥 Default Demo Credentials & Roles

| Name | Role | Email | Password | Designation |
| :--- | :--- | :--- | :--- | :--- |
| **Sarah Jenkins** | **Admin** | `admin@dayflow.io` | `admin123` | Director of People Operations |
| **Alex Morgan** | **Employee** | `alex@dayflow.io` | `emp123` | Staff Software Engineer |
| **Priya Sharma** | **Employee** | `priya@dayflow.io` | `emp123` | Lead Product Designer |
| **Marcus Chen** | **Employee** | `marcus@dayflow.io` | `emp123` | Principal Product Manager |

---

## 🛠️ Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide React, jsPDF, Canvas Confetti.
- **Node/Express & Vite Full-Stack**: `server.ts` hosting RESTful endpoints, JWT auth, and persistent SQLite/JSON relational database.
- **Python FastAPI Deliverable**: `backend/main.py` with SQLAlchemy ORM, Pydantic v2 schemas, passlib bcrypt password hashing, and PyJWT.

---

## ⚡ Setup & Execution

### 1. Running Full-Stack Dev Server (Default in AI Studio)
```bash
# Install dependencies
npm install

# Start the dev server on port 3000
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### 2. Running Python FastAPI Backend (Standalone)
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install required Python packages
pip install fastapi uvicorn sqlalchemy pydantic passlib[bcrypt] python-jose[cryptography] python-multipart

# Run FastAPI server
python main.py
# Server will start on http://localhost:8000 (Swagger docs at /docs)
```

---

## 📊 Database Schema

- **Users**: `id`, `employee_id` (unique), `email` (unique), `password_hash`, `full_name`, `role` (Admin/Employee), `address`, `phone`, `base_salary`, `department`, `designation`, `joined_date`.
- **Attendance**: `id`, `employee_id`, `date`, `check_in_time`, `check_out_time`, `status` (Present, Absent, Half-day, Leave), `working_hours`, `notes`.
- **LeaveRequests**: `id`, `employee_id`, `leave_type` (Paid, Sick, Unpaid), `start_date`, `end_date`, `days_count`, `remarks`, `status` (Pending, Approved, Rejected), `admin_comments`, `applied_at`, `reviewed_at`.
- **AuditLogs**: `id`, `admin_id`, `admin_name`, `action`, `target_id`, `details`, `timestamp`.
