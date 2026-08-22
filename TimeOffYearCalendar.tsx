import React, { useState, useMemo } from 'react';
import { LeaveRequest, User, PublicHoliday } from '../types';
import { OFFICIAL_PUBLIC_HOLIDAYS } from '../data/holidays';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Info,
  Sparkles,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  Gift,
  Check,
} from 'lucide-react';

interface TimeOffYearCalendarProps {
  currentUser: User;
  leaves: LeaveRequest[];
  onOpenNewLeaveModal: (prefillDate?: string) => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS_OF_WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Helper to get ISO week number for a given date
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

// Helper to check if a date string YYYY-MM-DD falls within a start_date and end_date
function isDateInRange(dateStr: string, start: string, end: string): boolean {
  return dateStr >= start && dateStr <= end;
}

export const TimeOffYearCalendar: React.FC<TimeOffYearCalendarProps> = ({
  currentUser,
  leaves,
  onOpenNewLeaveModal,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [activeDayDetails, setActiveDayDetails] = useState<{
    dateStr: string;
    holiday?: PublicHoliday;
    dayLeaves: LeaveRequest[];
  } | null>(null);
  const [highlightedHolidayDate, setHighlightedHolidayDate] = useState<string | null>(null);

  // Filter leaves strictly for the current employee
  const relevantLeaves = useMemo(() => {
    return leaves.filter((leave) => leave.employee_id === currentUser.employee_id);
  }, [leaves, currentUser.employee_id]);

  // Public holidays lookup map for selected year
  const holidaysMap = useMemo(() => {
    const map = new Map<string, PublicHoliday>();
    OFFICIAL_PUBLIC_HOLIDAYS.forEach((h) => {
      if (h.date.startsWith(`${selectedYear}-`)) {
        map.set(h.date, h);
      }
    });
    return map;
  }, [selectedYear]);

  // Compute available quotas dynamically for this employee
  const quotaStats = useMemo(() => {
    const empLeaves = leaves.filter((l) => l.employee_id === currentUser.employee_id);
    
    // Total base allowances
    const totalPaid = 28;
    const totalSick = 10;

    const usedPaid = empLeaves
      .filter((l) => l.leave_type === 'Paid' && l.status === 'Approved')
      .reduce((acc, curr) => acc + curr.days_count, 0);

    const usedSick = empLeaves
      .filter((l) => l.leave_type === 'Sick' && l.status === 'Approved')
      .reduce((acc, curr) => acc + curr.days_count, 0);

    const availablePaid = Math.max(0, totalPaid - usedPaid);
    const availableSick = Math.max(0, totalSick - usedSick);

    return {
      availablePaid: availablePaid < 10 ? `0${availablePaid}` : `${availablePaid}`,
      availableSick: availableSick < 10 ? `0${availableSick}` : `${availableSick}`,
      totalPaid,
      totalSick,
    };
  }, [leaves, currentUser.employee_id]);

  // Generate calendar data for all 12 months
  const calendarMonths = useMemo(() => {
    return MONTH_NAMES.map((monthName, monthIndex) => {
      const firstDayOfMonth = new Date(selectedYear, monthIndex, 1);
      const lastDayOfMonth = new Date(selectedYear, monthIndex + 1, 0);
      const totalDays = lastDayOfMonth.getDate();
      const startDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sun, 1 = Mon ...

      // Build grid rows (weeks)
      const weeks: Array<{
        weekNumber: number;
        days: Array<{
          dayNumber: number | null;
          dateStr: string | null;
          isWeekend: boolean;
          status: 'Approved' | 'Pending' | 'Rejected' | 'Holiday' | null;
          holiday?: PublicHoliday;
          matchingLeaves: LeaveRequest[];
        }>;
      }> = [];

      let currentDay = 1;
      // At most 6 weeks per month
      for (let w = 0; w < 6; w++) {
        if (currentDay > totalDays) break;

        // Week number for the current week's reference day
        const refDate = new Date(selectedYear, monthIndex, Math.min(currentDay + 2, totalDays));
        const weekNumber = getWeekNumber(refDate);

        const days: Array<{
          dayNumber: number | null;
          dateStr: string | null;
          isWeekend: boolean;
          status: 'Approved' | 'Pending' | 'Rejected' | 'Holiday' | null;
          holiday?: PublicHoliday;
          matchingLeaves: LeaveRequest[];
        }> = [];

        for (let d = 0; d < 7; d++) {
          if (w === 0 && d < startDayOfWeek) {
            days.push({
              dayNumber: null,
              dateStr: null,
              isWeekend: d === 0 || d === 6,
              status: null,
              matchingLeaves: [],
            });
          } else if (currentDay > totalDays) {
            days.push({
              dayNumber: null,
              dateStr: null,
              isWeekend: d === 0 || d === 6,
              status: null,
              matchingLeaves: [],
            });
          } else {
            const formattedMonth = String(monthIndex + 1).padStart(2, '0');
            const formattedDay = String(currentDay).padStart(2, '0');
            const dateStr = `${selectedYear}-${formattedMonth}-${formattedDay}`;

            const holiday = holidaysMap.get(dateStr);
            const matchingLeaves = relevantLeaves.filter((l) =>
              isDateInRange(dateStr, l.start_date, l.end_date)
            );

            let status: 'Approved' | 'Pending' | 'Rejected' | 'Holiday' | null = null;
            if (matchingLeaves.length > 0) {
              if (matchingLeaves.some((l) => l.status === 'Approved')) {
                status = 'Approved';
              } else if (matchingLeaves.some((l) => l.status === 'Pending')) {
                status = 'Pending';
              } else if (matchingLeaves.some((l) => l.status === 'Rejected')) {
                status = 'Rejected';
              }
            } else if (holiday) {
              status = 'Holiday';
            }

            days.push({
              dayNumber: currentDay,
              dateStr,
              isWeekend: d === 0 || d === 6,
              status,
              holiday,
              matchingLeaves,
            });

            currentDay++;
          }
        }
        weeks.push({ weekNumber, days });
      }

      return {
        monthIndex,
        monthName,
        weeks,
      };
    });
  }, [selectedYear, relevantLeaves, holidaysMap]);

  const handleDayClick = (day: {
    dayNumber: number | null;
    dateStr: string | null;
    holiday?: PublicHoliday;
    matchingLeaves: LeaveRequest[];
  }) => {
    if (!day.dateStr) return;

    if (day.matchingLeaves.length > 0 || day.holiday) {
      setActiveDayDetails({
        dateStr: day.dateStr,
        holiday: day.holiday,
        dayLeaves: day.matchingLeaves,
      });
    } else {
      onOpenNewLeaveModal(day.dateStr);
    }
  };

  return (
    <div id="time-off-year-calendar-container" className="space-y-4">
      {/* 1. Header Toolbar matching Excalidraw Sketch */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: Time Off Pill & NEW Button */}
          <div className="flex items-center space-x-3">
            {/* Sketch Pink/Salmon Time Off Badge */}
            <div className="bg-rose-100/90 text-rose-900 border border-rose-200 px-4 py-1.5 rounded-lg font-bold text-sm tracking-tight shadow-2xs">
              Time Off
            </div>

            {/* Sketch Purple NEW Button */}
            <button
              id="sketch-new-time-off-btn"
              onClick={() => onOpenNewLeaveModal()}
              className="bg-fuchsia-600 hover:bg-fuchsia-700 active:bg-fuchsia-800 text-white font-extrabold text-xs px-5 py-2 rounded-lg shadow-sm transition-all hover:scale-105 active:scale-95 flex items-center space-x-1.5 uppercase tracking-wider"
              title="Apply for new time off request"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>NEW</span>
            </button>
          </div>

          {/* Center/Right: Year Navigation & Employee Filter */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Year Switcher */}
            <div className="flex items-center space-x-1 bg-slate-100 border border-slate-200 rounded-lg p-1">
              <button
                onClick={() => setSelectedYear((prev) => prev - 1)}
                className="p-1 rounded hover:bg-white text-slate-700 hover:text-indigo-600 transition-colors"
                title="Previous Year"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono font-bold text-xs px-2 text-slate-900">{selectedYear}</span>
              <button
                onClick={() => setSelectedYear((prev) => prev + 1)}
                className="p-1 rounded hover:bg-white text-slate-700 hover:text-indigo-600 transition-colors"
                title="Next Year"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Quick 2026 Jump */}
            {selectedYear !== 2026 && (
              <button
                onClick={() => setSelectedYear(2026)}
                className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-1 rounded-md transition-colors"
              >
                Reset to 2026
              </button>
            )}

            {/* Employee Identification */}
            <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="font-semibold text-slate-800">{currentUser.full_name}</span>
              <span className="font-mono text-[10px] text-slate-400">({currentUser.employee_id})</span>
            </div>
          </div>
        </div>

        {/* 2. Leave Balances Banner matching the exact Sketch styling */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Paid Time Off Available Banner */}
          <div className="bg-sky-50/80 border border-sky-200/90 rounded-xl p-3.5 flex items-center justify-between shadow-2xs">
            <div>
              <p className="text-xs font-bold text-sky-800 tracking-tight">Paid time Off</p>
              <p className="text-2xl font-extrabold text-sky-900 mt-0.5 tracking-tight">
                {quotaStats.availablePaid} <span className="text-xs font-semibold text-sky-700">Days Available</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-xs font-mono font-bold text-sm">
              PTO
            </div>
          </div>

          {/* Sick Time Off Available Banner */}
          <div className="bg-indigo-50/80 border border-indigo-200/90 rounded-xl p-3.5 flex items-center justify-between shadow-2xs">
            <div>
              <p className="text-xs font-bold text-indigo-800 tracking-tight">Sick time off</p>
              <p className="text-2xl font-extrabold text-indigo-900 mt-0.5 tracking-tight">
                {quotaStats.availableSick} <span className="text-xs font-semibold text-indigo-700">Days Available</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs font-mono font-bold text-sm">
              STO
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Split View: 12-Month Calendar Grid on Left, Legend & Public Holidays on Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left 9-Column: 12 Months Matrix */}
        <div className="xl:col-span-9 bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {calendarMonths.map((m) => (
              <div
                key={m.monthIndex}
                className={`border rounded-xl p-3 transition-all duration-200 ${
                  highlightedHolidayDate &&
                  highlightedHolidayDate.startsWith(
                    `${selectedYear}-${String(m.monthIndex + 1).padStart(2, '0')}`
                  )
                    ? 'border-indigo-400 ring-2 ring-indigo-200 bg-indigo-50/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {/* Month Title */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
                  <h4 className="text-xs font-extrabold text-slate-800">
                    {m.monthName} {selectedYear}
                  </h4>
                  <span className="text-[10px] font-mono text-slate-400">
                    M{m.monthIndex + 1}
                  </span>
                </div>

                {/* Table Header: Week Col + 7 Days of Week */}
                <div className="grid grid-cols-8 gap-0.5 text-center text-[10px] font-bold text-slate-400 mb-1">
                  <div className="text-slate-300 font-mono text-[9px]">Wk</div>
                  {DAYS_OF_WEEK.map((d, i) => (
                    <div
                      key={i}
                      className={i === 0 || i === 6 ? 'text-slate-400' : 'text-slate-600'}
                    >
                      {d}
                    </div>
                  ))}
                </div>

                {/* Days Grid with Week Numbers */}
                <div className="space-y-0.5">
                  {m.weeks.map((week, wIdx) => (
                    <div key={wIdx} className="grid grid-cols-8 gap-0.5 items-center">
                      {/* Week number label */}
                      <div className="text-[9px] font-mono text-slate-300 text-center select-none">
                        {week.weekNumber}
                      </div>

                      {/* 7 Days in Week */}
                      {week.days.map((day, dIdx) => {
                        if (!day.dayNumber) {
                          return <div key={dIdx} className="h-6 w-full" />;
                        }

                        const isHoliday = !!day.holiday;
                        const isApproved = day.status === 'Approved';
                        const isPending = day.status === 'Pending';
                        const isRejected = day.status === 'Rejected';
                        const isHighlighted = highlightedHolidayDate === day.dateStr;

                        let cellStyle =
                          'text-slate-700 hover:bg-slate-100 hover:text-slate-900 border-transparent';
                        let bubbleBadge = null;

                        if (isApproved) {
                          // Validated: Green circle/pill matching sketch
                          cellStyle =
                            'bg-emerald-500 text-white font-bold shadow-2xs hover:bg-emerald-600 scale-105';
                        } else if (isPending) {
                          // To Approve: Purple highlight matching sketch
                          cellStyle =
                            'bg-violet-100 text-violet-900 border border-violet-300 font-bold hover:bg-violet-200';
                        } else if (isRejected) {
                          // Refused: Red highlighted circle matching the red July 1 in sketch!
                          cellStyle =
                            'bg-rose-500 text-white font-bold shadow-2xs hover:bg-rose-600 scale-105';
                        } else if (isHoliday) {
                          // Public Holiday
                          cellStyle =
                            'bg-amber-100 text-amber-900 border border-amber-300 font-bold hover:bg-amber-200';
                          bubbleBadge = (
                            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          );
                        }

                        if (isHighlighted) {
                          cellStyle += ' ring-2 ring-indigo-500 ring-offset-1 font-extrabold';
                        }

                        return (
                          <button
                            key={dIdx}
                            onClick={() => handleDayClick(day)}
                            className={`h-6 w-full rounded-md text-[11px] flex items-center justify-center transition-all relative select-none cursor-pointer ${cellStyle}`}
                            title={
                              isHoliday
                                ? `Public Holiday: ${day.holiday?.name}`
                                : isApproved
                                ? `Approved Leave: ${day.matchingLeaves.map((l) => l.employee_name || l.employee_id).join(', ')}`
                                : isPending
                                ? `Pending Leave Request (${day.matchingLeaves.length})`
                                : isRejected
                                ? `Refused Leave: ${day.matchingLeaves.map((l) => l.employee_name || l.employee_id).join(', ')}`
                                : `Click to request time off starting ${day.dateStr}`
                            }
                          >
                            <span>{day.dayNumber}</span>
                            {bubbleBadge}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 3-Column: Legend & Public Holidays list exactly matching sketch */}
        <div className="xl:col-span-3 space-y-4">
          {/* Legend Panel */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-100 pb-2">
              Legend
            </h3>
            <div className="space-y-2.5 text-xs text-slate-700">
              {/* Validated */}
              <div className="flex items-center space-x-2.5">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shadow-xs shrink-0" />
                <span className="font-semibold text-slate-800">Validated</span>
                <span className="text-[10px] text-slate-400 ml-auto">Approved</span>
              </div>

              {/* To Approve */}
              <div className="flex items-center space-x-2.5">
                <span className="w-3.5 h-3.5 rounded-full bg-violet-400 border border-violet-500 shadow-xs shrink-0" />
                <span className="font-semibold text-slate-800">To Approve</span>
                <span className="text-[10px] text-slate-400 ml-auto">Pending</span>
              </div>

              {/* Refused */}
              <div className="flex items-center space-x-2.5">
                <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shadow-xs shrink-0" />
                <span className="font-semibold text-slate-800">Refused</span>
                <span className="text-[10px] text-slate-400 ml-auto">Rejected</span>
              </div>

              {/* Public Holiday */}
              <div className="flex items-center space-x-2.5 pt-1 border-t border-slate-100">
                <span className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-amber-500 shadow-xs shrink-0" />
                <span className="font-semibold text-slate-800">Public Holiday</span>
                <span className="text-[10px] text-slate-400 ml-auto">Official</span>
              </div>
            </div>
          </div>

          {/* Public Holidays Panel with exact dates from sketch */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center space-x-1.5">
                <Gift className="w-3.5 h-3.5 text-indigo-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Public Holidays
                </h3>
              </div>
              <span className="text-[10px] font-mono bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-200">
                {selectedYear}
              </span>
            </div>

            <p className="text-[11px] text-slate-500">
              Official company-wide paid non-working holidays for {selectedYear}:
            </p>

            <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
              {OFFICIAL_PUBLIC_HOLIDAYS.map((holiday) => {
                const isSelected = highlightedHolidayDate === holiday.date;
                const d = new Date(holiday.date);
                const formattedDate = d.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                return (
                  <div
                    key={holiday.id}
                    onClick={() => {
                      setHighlightedHolidayDate(isSelected ? null : holiday.date);
                      setActiveDayDetails({
                        dateStr: holiday.date,
                        holiday,
                        dayLeaves: relevantLeaves.filter((l) =>
                          isDateInRange(holiday.date, l.start_date, l.end_date)
                        ),
                      });
                    }}
                    className={`p-2 rounded-lg text-xs cursor-pointer transition-all border ${
                      isSelected
                        ? 'bg-indigo-50/90 border-indigo-300 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-semibold text-slate-800 text-[11px]">
                        {holiday.name}
                      </span>
                      <span className="text-[10px] font-mono text-indigo-600 whitespace-nowrap font-medium">
                        {formattedDate}
                      </span>
                    </div>
                    {holiday.description && (
                      <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                        {holiday.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Active Day Popover / Modal Details */}
      {activeDayDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-5 shadow-xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <CalendarIcon className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {new Date(activeDayDetails.dateStr).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </h3>
              </div>
              <button
                onClick={() => setActiveDayDetails(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            {/* Public Holiday information if any */}
            {activeDayDetails.holiday && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                <div className="flex items-center space-x-1.5 text-amber-900 font-bold text-xs">
                  <Gift className="w-3.5 h-3.5 text-amber-600" />
                  <span>Public Holiday: {activeDayDetails.holiday.name}</span>
                </div>
                <p className="text-xs text-amber-800">{activeDayDetails.holiday.description}</p>
              </div>
            )}

            {/* Leaves on this date */}
            {activeDayDetails.dayLeaves.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">Workforce Leaves on this Date:</p>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {activeDayDetails.dayLeaves.map((l) => (
                    <div
                      key={l.id}
                      className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {l.employee_name || l.employee_id}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            l.status === 'Approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : l.status === 'Rejected'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-violet-100 text-violet-800'
                          }`}
                        >
                          {l.status === 'Approved'
                            ? 'Validated'
                            : l.status === 'Rejected'
                            ? 'Refused'
                            : 'To Approve'}
                        </span>
                      </div>
                      <p className="text-slate-600 text-[11px]">
                        <strong>Type:</strong> {l.leave_type} Leave ({l.start_date} to {l.end_date})
                      </p>
                      {l.remarks && (
                        <p className="text-slate-500 italic text-[11px]">"{l.remarks}"</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              !activeDayDetails.holiday && (
                <p className="text-xs text-slate-500">No scheduled leaves on this date.</p>
              )
            )}

            {/* Action Button */}
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const targetDate = activeDayDetails.dateStr;
                  setActiveDayDetails(null);
                  onOpenNewLeaveModal(targetDate);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-3.5 py-1.5 rounded-lg transition-colors flex items-center space-x-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Request Leave from {activeDayDetails.dateStr}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
