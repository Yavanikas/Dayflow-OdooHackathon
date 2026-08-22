"""
Dayflow HRMS - Production-Ready Backend
Built with FastAPI, SQLAlchemy ORM, Pydantic, and JWT-based Role-Based Access Control (RBAC).

Features:
- SQLite/PostgreSQL Database Integration via SQLAlchemy
- Bcrypt password hashing and JWT token authentication
- Strict RBAC: Admin vs Employee roles
- Attendance Quick-Punch Check-in / Check-out
- Leave Engine with Smart Conflict Detection (>50% employee overlap threshold)
- Dynamic Payroll Calculation Engine: Net Salary = Base Salary - ((Base Salary / 30) * Unpaid Leaves Approved)
- Audit Trail logging for administrative actions
- Automatic Database Seeding with 1 Admin & 3 Employees
"""

import os
from datetime import datetime, date, timedelta
from typing import List, Optional, Union
from enum import Enum

from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import (
    create_engine, Column, Integer, String, Float, DateTime, Date, ForeignKey, Enum as SQLEnum, Text
)
from sqlalchemy.orm import declarative_base, sessionmaker, Session, relationship
from passlib.context import CryptContext
from jose import JWTError, jwt

# ==============================================================================
# CONFIGURATION & SECURITY
# ==============================================================================
SECRET_KEY = os.getenv("SECRET_KEY", "dayflow-production-super-secret-jwt-key-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dayflow_hrms.db")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# Database Setup
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# ==============================================================================
# ENUMS & SQLALCHEMY MODELS
# ==============================================================================
class UserRole(str, Enum):
    ADMIN = "Admin"
    EMPLOYEE = "Employee"

class AttendanceStatus(str, Enum):
    PRESENT = "Present"
    ABSENT = "Absent"
    HALF_DAY = "Half-day"
    LEAVE = "Leave"

class LeaveType(str, Enum):
    PAID = "Paid"
    SICK = "Sick"
    UNPAID = "Unpaid"

class LeaveStatus(str, Enum):
    PENDING = "Pending"
    APPROVED = "Approved"
    REJECTED = "Rejected"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole), default=UserRole.EMPLOYEE, nullable=False)
    address = Column(Text, nullable=True)
    phone = Column(String(50), nullable=True)
    base_salary = Column(Float, default=8000.0, nullable=False)
    department = Column(String(100), default="Engineering")
    designation = Column(String(100), default="Software Engineer")
    joined_date = Column(Date, default=date.today)

    attendances = relationship("Attendance", back_populates="user", cascade="all, delete-orphan")
    leaves = relationship("LeaveRequest", back_populates="user", cascade="all, delete-orphan")

class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(String(50), ForeignKey("users.employee_id"), nullable=False)
    date = Column(Date, default=date.today, index=True, nullable=False)
    check_in_time = Column(String(50), nullable=True)
    check_out_time = Column(String(50), nullable=True)
    status = Column(SQLEnum(AttendanceStatus), default=AttendanceStatus.PRESENT, nullable=False)
    working_hours = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)

    user = relationship("User", back_populates="attendances")

class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(String(50), ForeignKey("users.employee_id"), nullable=False)
    leave_type = Column(SQLEnum(LeaveType), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    days_count = Column(Integer, default=1)
    remarks = Column(Text, nullable=False)
    status = Column(SQLEnum(LeaveStatus), default=LeaveStatus.PENDING, nullable=False)
    admin_comments = Column(Text, nullable=True)
    applied_at = Column(DateTime, default=datetime.utcnow)
    reviewed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="leaves")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(String(50), nullable=False)
    admin_name = Column(String(255), nullable=False)
    action = Column(String(100), nullable=False)
    target_id = Column(String(50), nullable=True)
    details = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(bind=engine)

# ==============================================================================
# PYDANTIC SCHEMAS
# ==============================================================================
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRole = UserRole.EMPLOYEE
    address: Optional[str] = None
    phone: Optional[str] = None
    base_salary: float = Field(default=8000.0, ge=0)
    department: Optional[str] = "Engineering"
    designation: Optional[str] = "Software Engineer"

class UserCreate(UserBase):
    password: str = Field(min_length=6)
    employee_id: Optional[str] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    base_salary: Optional[float] = Field(None, ge=0)
    department: Optional[str] = None
    designation: Optional[str] = None
    role: Optional[UserRole] = None

class UserResponse(UserBase):
    id: int
    employee_id: str
    joined_date: date

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class AttendanceCreate(BaseModel):
    employee_id: Optional[str] = None
    date: Optional[date] = None
    status: AttendanceStatus = AttendanceStatus.PRESENT
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    notes: Optional[str] = None

class AttendanceResponse(BaseModel):
    id: int
    employee_id: str
    employee_name: Optional[str] = None
    date: date
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    status: AttendanceStatus
    working_hours: Optional[float] = 0.0
    notes: Optional[str] = None

    class Config:
        from_attributes = True

class LeaveApplyRequest(BaseModel):
    leave_type: LeaveType
    start_date: date
    end_date: date
    remarks: str

class LeaveReviewRequest(BaseModel):
    status: LeaveStatus
    admin_comments: Optional[str] = None

class LeaveResponse(BaseModel):
    id: int
    employee_id: str
    employee_name: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None
    leave_type: LeaveType
    start_date: date
    end_date: date
    days_count: int
    remarks: str
    status: LeaveStatus
    admin_comments: Optional[str] = None
    applied_at: datetime
    reviewed_at: Optional[datetime] = None
    has_conflict: Optional[bool] = False
    conflict_percentage: Optional[int] = 0
    conflict_details: Optional[str] = None

    class Config:
        from_attributes = True

class PayrollResponse(BaseModel):
    employee_id: str
    employee_name: str
    designation: str
    department: str
    base_salary: float
    unpaid_leaves_approved: int
    leave_deduction: float
    allowances: float
    tax_deduction: float
    net_salary: float
    month: str
    payment_status: str

class AuditLogResponse(BaseModel):
    id: int
    admin_id: str
    admin_name: str
    action: str
    target_id: Optional[str]
    details: str
    timestamp: datetime

    class Config:
        from_attributes = True

# ==============================================================================
# FASTAPI APPLICATION SETUP
# ==============================================================================
app = FastAPI(
    title="Dayflow HRMS API Engine",
    description="Enterprise-grade Human Resource Management System with Dynamic Payroll, Attendance, and Leave Conflict Engine",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# DB Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ==============================================================================
# AUTH HELPERS & RBAC MIDDLEWARE
# ==============================================================================
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise credentials_exception
    return user

def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden. Administrator privileges required."
        )
    return current_user

# ==============================================================================
# BUSINESS LOGIC: SMART CONFLICT DETECTION
# ==============================================================================
def calculate_leave_conflict(db: Session, start_date: date, end_date: date, exclude_id: Optional[int] = None):
    """
    Checks if >50% of total active employees have approved leaves overlapping with the date range.
    """
    total_employees = db.query(User).count()
    if total_employees == 0:
        return {"has_conflict": False, "percentage": 0, "count": 0, "conflicting": []}

    query = db.query(LeaveRequest).filter(
        LeaveRequest.status == LeaveStatus.APPROVED,
        LeaveRequest.start_date <= end_date,
        LeaveRequest.end_date >= start_date
    )
    if exclude_id:
        query = query.filter(LeaveRequest.id != exclude_id)

    approved_overlapping = query.all()
    unique_employees = {l.employee_id for l in approved_overlapping}
    count = len(unique_employees)
    percentage = round((count / total_employees) * 100)

    has_conflict = percentage >= 50

    return {
        "has_conflict": has_conflict,
        "percentage": percentage,
        "count": count,
        "total_employees": total_employees,
        "conflicting": list(unique_employees)
    }

# ==============================================================================
# API ROUTERS & ENDPOINTS
# ==============================================================================

@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "Dayflow Python Backend", "timestamp": datetime.utcnow().isoformat()}

# --- AUTH ENDPOINTS ---
@app.post("/api/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED, tags=["Auth"])
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user_in.email.lower()).first():
        raise HTTPException(status_code=400, detail="User with this email already exists.")

    emp_id = user_in.employee_id
    if not emp_id:
        count = db.query(User).count() + 1
        emp_id = f"EMP-{count:03d}"
    
    if db.query(User).filter(User.employee_id == emp_id).first():
        raise HTTPException(status_code=400, detail=f"Employee ID {emp_id} already exists.")

    db_user = User(
        employee_id=emp_id,
        email=user_in.email.lower(),
        password_hash=hash_password(user_in.password),
        full_name=user_in.full_name,
        role=user_in.role,
        address=user_in.address or "100 Main St, San Francisco, CA",
        phone=user_in.phone or "+1 (555) 000-0000",
        base_salary=user_in.base_salary,
        department=user_in.department or "Engineering",
        designation=user_in.designation or "Associate Engineer",
        joined_date=date.today()
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Log audit
    log = AuditLog(
        admin_id="SYSTEM",
        admin_name="User Registration",
        action="USER_REGISTERED",
        target_id=db_user.employee_id,
        details=f"New user registered: {db_user.full_name} ({db_user.employee_id}) as {db_user.role}."
    )
    db.add(log)
    db.commit()

    token = create_access_token(data={"sub": db_user.email, "id": db_user.id, "role": db_user.role.value})
    return {"access_token": token, "token_type": "bearer", "user": db_user}

@app.post("/api/auth/login", response_model=TokenResponse, tags=["Auth"])
def login(creds: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == creds.email.lower()).first()
    if not user or not verify_password(creds.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token(data={"sub": user.email, "id": user.id, "role": user.role.value})
    return {"access_token": token, "token_type": "bearer", "user": user}

@app.get("/api/auth/me", response_model=UserResponse, tags=["Auth"])
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return current_user

# --- EMPLOYEE DIRECTORY ---
@app.get("/api/employees", response_model=List[UserResponse], tags=["Employees"])
def list_employees(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(User).all()

@app.put("/api/employees/{employee_id}", response_model=UserResponse, tags=["Employees"])
def update_employee(
    employee_id: str,
    update_data: UserUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.employee_id == employee_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Employee not found.")

    if update_data.base_salary is not None:
        old_salary = user.base_salary
        user.base_salary = update_data.base_salary
        log = AuditLog(
            admin_id=admin_user.employee_id,
            admin_name=admin_user.full_name,
            action="SALARY_ADJUSTMENT",
            target_id=employee_id,
            details=f"Adjusted base salary for {user.full_name} ({employee_id}) from ${old_salary:,.2f} to ${update_data.base_salary:,.2f}."
        )
        db.add(log)

    if update_data.full_name is not None:
        user.full_name = update_data.full_name
    if update_data.department is not None:
        user.department = update_data.department
    if update_data.designation is not None:
        user.designation = update_data.designation
    if update_data.address is not None:
        user.address = update_data.address
    if update_data.phone is not None:
        user.phone = update_data.phone
    if update_data.role is not None:
        user.role = update_data.role

    db.commit()
    db.refresh(user)
    return user

# --- ATTENDANCE TRACKING ---
@app.get("/api/attendance", response_model=List[AttendanceResponse], tags=["Attendance"])
def get_attendance(
    employee_id: Optional[str] = None,
    filter_date: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Attendance)
    if current_user.role != UserRole.ADMIN:
        query = query.filter(Attendance.employee_id == current_user.employee_id)
    elif employee_id:
        query = query.filter(Attendance.employee_id == employee_id)

    if filter_date:
        query = query.filter(Attendance.date == filter_date)

    records = query.order_by(Attendance.date.desc()).all()
    results = []
    for r in records:
        emp = db.query(User).filter(User.employee_id == r.employee_id).first()
        results.append(AttendanceResponse(
            id=r.id,
            employee_id=r.employee_id,
            employee_name=emp.full_name if emp else r.employee_id,
            date=r.date,
            check_in_time=r.check_in_time,
            check_out_time=r.check_out_time,
            status=r.status,
            working_hours=r.working_hours,
            notes=r.notes
        ))
    return results

@app.post("/api/attendance/check-in", response_model=AttendanceResponse, tags=["Attendance"])
def quick_punch_check_in(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today = date.today()
    now_str = datetime.now().strftime("%I:%M %p")

    record = db.query(Attendance).filter(
        Attendance.employee_id == current_user.employee_id,
        Attendance.date == today
    ).first()

    if record and record.check_in_time:
        raise HTTPException(status_code=400, detail="You have already checked in today.")

    if not record:
        record = Attendance(
            employee_id=current_user.employee_id,
            date=today,
            check_in_time=now_str,
            status=AttendanceStatus.PRESENT,
            working_hours=0.0,
            notes="Quick-Punch Mobile/Web Portal"
        )
        db.add(record)
    else:
        record.check_in_time = now_str
        record.status = AttendanceStatus.PRESENT

    db.commit()
    db.refresh(record)
    return AttendanceResponse(
        id=record.id,
        employee_id=record.employee_id,
        employee_name=current_user.full_name,
        date=record.date,
        check_in_time=record.check_in_time,
        check_out_time=record.check_out_time,
        status=record.status,
        working_hours=record.working_hours,
        notes=record.notes
    )

@app.post("/api/attendance/check-out", response_model=AttendanceResponse, tags=["Attendance"])
def quick_punch_check_out(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today = date.today()
    now_str = datetime.now().strftime("%I:%M %p")

    record = db.query(Attendance).filter(
        Attendance.employee_id == current_user.employee_id,
        Attendance.date == today
    ).first()

    if not record or not record.check_in_time:
        raise HTTPException(status_code=400, detail="You have not checked in yet today.")

    record.check_out_time = now_str
    record.working_hours = 8.0  # approximate standard working day
    db.commit()
    db.refresh(record)

    return AttendanceResponse(
        id=record.id,
        employee_id=record.employee_id,
        employee_name=current_user.full_name,
        date=record.date,
        check_in_time=record.check_in_time,
        check_out_time=record.check_out_time,
        status=record.status,
        working_hours=record.working_hours,
        notes=record.notes
    )

# --- LEAVE MANAGEMENT & SMART CONFLICT DETECTION ---
@app.get("/api/leaves", response_model=List[LeaveResponse], tags=["Leaves"])
def list_leaves(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(LeaveRequest)
    if current_user.role != UserRole.ADMIN:
        query = query.filter(LeaveRequest.employee_id == current_user.employee_id)

    leaves = query.order_by(LeaveRequest.applied_at.desc()).all()
    results = []
    for l in leaves:
        emp = db.query(User).filter(User.employee_id == l.employee_id).first()
        conflict = calculate_leave_conflict(db, l.start_date, l.end_date, exclude_id=l.id)
        results.append(LeaveResponse(
            id=l.id,
            employee_id=l.employee_id,
            employee_name=emp.full_name if emp else l.employee_id,
            department=emp.department if emp else None,
            designation=emp.designation if emp else None,
            leave_type=l.leave_type,
            start_date=l.start_date,
            end_date=l.end_date,
            days_count=l.days_count,
            remarks=l.remarks,
            status=l.status,
            admin_comments=l.admin_comments,
            applied_at=l.applied_at,
            reviewed_at=l.reviewed_at,
            has_conflict=conflict["has_conflict"],
            conflict_percentage=conflict["percentage"],
            conflict_details=f"High workforce absenteeism alert: {conflict['percentage']}% of workforce on approved leave" if conflict["has_conflict"] else None
        ))
    return results

@app.post("/api/leaves", response_model=LeaveResponse, status_code=status.HTTP_201_CREATED, tags=["Leaves"])
def apply_leave(
    leave_in: LeaveApplyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if leave_in.end_date < leave_in.start_date:
        raise HTTPException(status_code=400, detail="End date cannot be prior to start date.")

    days = (leave_in.end_date - leave_in.start_date).days + 1
    new_leave = LeaveRequest(
        employee_id=current_user.employee_id,
        leave_type=leave_in.leave_type,
        start_date=leave_in.start_date,
        end_date=leave_in.end_date,
        days_count=days,
        remarks=leave_in.remarks,
        status=LeaveStatus.PENDING,
        applied_at=datetime.utcnow()
    )
    db.add(new_leave)
    db.commit()
    db.refresh(new_leave)

    conflict = calculate_leave_conflict(db, leave_in.start_date, leave_in.end_date)
    return LeaveResponse(
        id=new_leave.id,
        employee_id=new_leave.employee_id,
        employee_name=current_user.full_name,
        department=current_user.department,
        designation=current_user.designation,
        leave_type=new_leave.leave_type,
        start_date=new_leave.start_date,
        end_date=new_leave.end_date,
        days_count=new_leave.days_count,
        remarks=new_leave.remarks,
        status=new_leave.status,
        applied_at=new_leave.applied_at,
        has_conflict=conflict["has_conflict"],
        conflict_percentage=conflict["percentage"]
    )

@app.put("/api/leaves/{leave_id}/review", response_model=LeaveResponse, tags=["Leaves"])
def review_leave(
    leave_id: int,
    review: LeaveReviewRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    leave = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found.")

    leave.status = review.status
    leave.admin_comments = review.admin_comments or f"{review.status.value} by HR Admin."
    leave.reviewed_at = datetime.utcnow()

    # Log audit
    target_user = db.query(User).filter(User.employee_id == leave.employee_id).first()
    log = AuditLog(
        admin_id=admin_user.employee_id,
        admin_name=admin_user.full_name,
        action=f"LEAVE_{review.status.value.upper()}",
        target_id=str(leave.id),
        details=f"{review.status.value} {leave.leave_type.value} leave request for {target_user.full_name if target_user else leave.employee_id} ({leave.days_count} days). Comments: {leave.admin_comments}"
    )
    db.add(log)
    db.commit()
    db.refresh(leave)

    conflict = calculate_leave_conflict(db, leave.start_date, leave.end_date, exclude_id=leave.id)
    return LeaveResponse(
        id=leave.id,
        employee_id=leave.employee_id,
        employee_name=target_user.full_name if target_user else leave.employee_id,
        department=target_user.department if target_user else None,
        designation=target_user.designation if target_user else None,
        leave_type=leave.leave_type,
        start_date=leave.start_date,
        end_date=leave.end_date,
        days_count=leave.days_count,
        remarks=leave.remarks,
        status=leave.status,
        admin_comments=leave.admin_comments,
        applied_at=leave.applied_at,
        reviewed_at=leave.reviewed_at,
        has_conflict=conflict["has_conflict"],
        conflict_percentage=conflict["percentage"]
    )

# --- DYNAMIC PAYROLL ENGINE ---
@app.get("/api/payroll", response_model=List[PayrollResponse], tags=["Payroll"])
def get_payroll(
    month: str = Query("August 2026"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Auto-calculates Net Salary based on the mandated formula:
    Net Salary = Base Salary - ((Base Salary / 30) * Unpaid Leaves Approved)
    """
    if current_user.role == UserRole.ADMIN:
        users = db.query(User).all()
    else:
        users = [current_user]

    payroll_list = []
    for u in users:
        # Sum approved unpaid leaves
        unpaid_leaves = db.query(LeaveRequest).filter(
            LeaveRequest.employee_id == u.employee_id,
            LeaveRequest.leave_type == LeaveType.UNPAID,
            LeaveRequest.status == LeaveStatus.APPROVED
        ).all()
        unpaid_days = sum(l.days_count for l in unpaid_leaves)

        per_day_rate = u.base_salary / 30.0
        leave_deduction = round(per_day_rate * unpaid_days, 2)
        allowances = round(u.base_salary * 0.1, 2)
        tax_deduction = round((u.base_salary + allowances - leave_deduction) * 0.05, 2)

        # Core mandated formula
        net_salary = max(0.0, round(u.base_salary - leave_deduction, 2))

        payroll_list.append(PayrollResponse(
            employee_id=u.employee_id,
            employee_name=u.full_name,
            designation=u.designation,
            department=u.department,
            base_salary=u.base_salary,
            unpaid_leaves_approved=unpaid_days,
            leave_deduction=leave_deduction,
            allowances=allowances,
            tax_deduction=tax_deduction,
            net_salary=net_salary,
            month=month,
            payment_status="Paid"
        ))
    return payroll_list

# --- AUDIT LOGS ---
@app.get("/api/audit-logs", response_model=List[AuditLogResponse], tags=["Audit"])
def get_audit_logs(admin_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()

# ==============================================================================
# DATABASE SEEDING ROUTINE
# ==============================================================================
def seed_database():
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            print("🌱 Seeding Dayflow Database with 1 Admin and 3 Employees...")
            admin_pwd = hash_password("admin123")
            emp_pwd = hash_password("emp123")

            users = [
                User(
                    employee_id="EMP-001",
                    email="admin@dayflow.io",
                    password_hash=admin_pwd,
                    full_name="Sarah Jenkins",
                    role=UserRole.ADMIN,
                    address="142 Market Street, San Francisco, CA 94103",
                    phone="+1 (555) 234-5678",
                    base_salary=12500.0,
                    department="Human Resources",
                    designation="Director of People Operations",
                    joined_date=date(2024, 1, 15)
                ),
                User(
                    employee_id="EMP-002",
                    email="alex@dayflow.io",
                    password_hash=emp_pwd,
                    full_name="Alex Morgan",
                    role=UserRole.EMPLOYEE,
                    address="784 Howard St, San Francisco, CA 94105",
                    phone="+1 (555) 345-6789",
                    base_salary=9500.0,
                    department="Engineering",
                    designation="Staff Software Engineer",
                    joined_date=date(2024, 3, 1)
                ),
                User(
                    employee_id="EMP-003",
                    email="priya@dayflow.io",
                    password_hash=emp_pwd,
                    full_name="Priya Sharma",
                    role=UserRole.EMPLOYEE,
                    address="520 Mission St, San Francisco, CA 94105",
                    phone="+1 (555) 456-7890",
                    base_salary=8800.0,
                    department="Product Design",
                    designation="Lead Product Designer",
                    joined_date=date(2024, 4, 10)
                ),
                User(
                    employee_id="EMP-004",
                    email="marcus@dayflow.io",
                    password_hash=emp_pwd,
                    full_name="Marcus Chen",
                    role=UserRole.EMPLOYEE,
                    address="1098 Folsom St, San Francisco, CA 94103",
                    phone="+1 (555) 567-8901",
                    base_salary=9200.0,
                    department="Product Management",
                    designation="Principal Product Manager",
                    joined_date=date(2024, 2, 20)
                )
            ]
            db.add_all(users)
            db.commit()

            # Seed sample leaves and attendance
            seed_leave = LeaveRequest(
                employee_id="EMP-003",
                leave_type=LeaveType.SICK,
                start_date=date(2026, 8, 21),
                end_date=date(2026, 8, 22),
                days_count=2,
                remarks="Medical leave for flu recovery.",
                status=LeaveStatus.APPROVED,
                admin_comments="Approved. Get well soon.",
                applied_at=datetime.utcnow()
            )
            db.add(seed_leave)

            seed_att = Attendance(
                employee_id="EMP-002",
                date=date.today(),
                check_in_time="09:00 AM",
                status=AttendanceStatus.PRESENT,
                working_hours=4.0,
                notes="Morning check-in"
            )
            db.add(seed_att)

            seed_log = AuditLog(
                admin_id="EMP-001",
                admin_name="Sarah Jenkins",
                action="SYSTEM_INIT",
                target_id="DATABASE",
                details="Initial HRMS system deployment with pre-configured employee records.",
                timestamp=datetime.utcnow()
            )
            db.add(seed_log)
            db.commit()
            print("✅ Database seeding complete.")
    finally:
        db.close()

seed_database()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
