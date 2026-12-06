import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  LogIn,
  LogOut,
  MapPin,
} from 'lucide-react';
import { attendanceService } from '@/services/attendanceService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Feedback';
import { formatDate, formatTime, getMonthDaysGrid, toISODate } from '@/utils/date';
import { extractApiError } from '@/utils/format';
import type { AttendanceLog } from '@/types';

function getBrowserCoords(): Promise<{ latitude?: number; longitude?: number }> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({});
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      () => resolve({}),
      { timeout: 4000 },
    );
  });
}

export const AttendanceCalendarPage: React.FC = () => {
  const { showToast } = useToast();

  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);

  const todayStr = toISODate(new Date());
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [calDate, setCalDate] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await attendanceService.getLogs();
      setLogs(res);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load attendance punches.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const logsByDate = useMemo(() => {
    const map: Record<string, AttendanceLog> = {};
    logs.forEach((l) => {
      map[l.date] = l;
    });
    return map;
  }, [logs]);

  const todayLog = logsByDate[todayStr] || null;
  const selectedLog = logsByDate[selectedDate] || null;

  const calendarCells = useMemo(
    () => getMonthDaysGrid(calDate.year, calDate.month),
    [calDate.month, calDate.year],
  );

  const monthLabel = new Date(calDate.year, calDate.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handleClockIn = async () => {
    setPunching(true);
    try {
      const coords = await getBrowserCoords();
      const updated = await attendanceService.clockIn(coords);
      setLogs((prev) => [updated, ...prev.filter((l) => l.date !== updated.date)]);
      setSelectedDate(updated.date);
      showToast('Clocked in successfully!', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Clock-in failed.'), 'error');
    } finally {
      setPunching(false);
    }
  };

  const handleClockOut = async () => {
    setPunching(true);
    try {
      const coords = await getBrowserCoords();
      const updated = await attendanceService.clockOut(coords);
      setLogs((prev) => prev.map((l) => (l.date === updated.date ? updated : l)));
      setSelectedDate(updated.date);
      showToast('Clocked out successfully!', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Clock-out failed.'), 'error');
    } finally {
      setPunching(false);
    }
  };

  const jumpToToday = () => {
    const now = new Date();
    setCalDate({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDate(todayStr);
  };

  if (loading) return <Spinner label="Loading attendance calendar..." />;

  const hasClockedInToday = Boolean(todayLog?.clock_in);
  const hasClockedOutToday = Boolean(todayLog?.clock_out);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">Attendance Calendar</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View your daily punch-in/punch-out timestamps and working hours across the month.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!hasClockedInToday && (
            <Button
              variant="accent"
              isLoading={punching}
              icon={<LogIn className="w-4 h-4" />}
              onClick={handleClockIn}
            >
              Punch In
            </Button>
          )}
          {hasClockedInToday && !hasClockedOutToday && (
            <Button
              variant="primary"
              isLoading={punching}
              icon={<LogOut className="w-4 h-4" />}
              onClick={handleClockOut}
            >
              Punch Out
            </Button>
          )}
          {hasClockedInToday && hasClockedOutToday && (
            <Badge variant="accent" className="px-3 py-1.5 text-xs">
              Completed today ({todayLog?.total_working_hours.toFixed(2)}h)
            </Badge>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-accent-600" />
              <h2 className="text-base font-bold text-brand-900">{monthLabel}</h2>
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={jumpToToday}>
                Today
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setCalDate((d) =>
                    d.month === 0
                      ? { year: d.year - 1, month: 11 }
                      : { year: d.year, month: d.month - 1 },
                  )
                }
                icon={<ChevronLeft className="w-4 h-4" />}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setCalDate((d) =>
                    d.month === 11
                      ? { year: d.year + 1, month: 0 }
                      : { year: d.year, month: d.month + 1 },
                  )
                }
                icon={<ChevronRight className="w-4 h-4" />}
              />
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => {
              const log = logsByDate[cell.dateStr];
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === todayStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`min-h-[84px] rounded-xl border p-2 text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-brand-800 ring-2 ring-brand-800/20 bg-brand-50/50'
                      : !cell.inCurrentMonth
                        ? 'border-slate-100 bg-slate-50/40 text-slate-300'
                        : log
                          ? 'border-accent-200 bg-accent-50/40 hover:border-accent-400'
                          : 'border-slate-200/70 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday
                          ? 'bg-accent-600 text-white'
                          : cell.inCurrentMonth
                            ? 'text-brand-900'
                            : 'text-slate-300'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {log && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          log.attendance_status === 'Present'
                            ? 'bg-accent-600 text-white'
                            : log.attendance_status === 'Half Day'
                              ? 'bg-brand-800 text-white'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {log.total_working_hours > 0 ? `${log.total_working_hours}h` : 'In'}
                      </span>
                    )}
                  </div>

                  {log && (
                    <div className="mt-1 space-y-0.5 text-[10px] text-slate-600 leading-tight">
                      <p className="truncate font-medium">In: {formatTime(log.clock_in)}</p>
                      <p className="truncate">
                        Out: {log.clock_out ? formatTime(log.clock_out) : '—'}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Selected day punch details */}
        <Card className="lg:col-span-1 h-fit">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Selected Day
              </p>
              <h3 className="text-lg font-bold text-brand-900 mt-0.5">
                {formatDate(selectedDate)}
              </h3>
            </div>
            {selectedLog && (
              <Badge
                variant={
                  selectedLog.attendance_status === 'Present'
                    ? 'accent'
                    : selectedLog.attendance_status === 'Half Day'
                      ? 'brand'
                      : 'neutral'
                }
              >
                {selectedLog.attendance_status}
              </Badge>
            )}
          </div>

          {!selectedLog ? (
            <div className="py-10 text-center space-y-2">
              <Clock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-brand-900">No punch recorded</p>
              <p className="text-xs text-slate-500">
                Select a highlighted date on the calendar to inspect punch details.
              </p>
            </div>
          ) : (
            <div className="pt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <p className="text-slate-500 font-medium">Clock In</p>
                  <p className="text-sm font-bold text-brand-900 mt-1">
                    {formatTime(selectedLog.clock_in)}
                  </p>
                  {selectedLog.is_late_login && (
                    <span className="inline-block mt-1 text-[10px] font-semibold text-red-600">
                      Late Login
                    </span>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <p className="text-slate-500 font-medium">Clock Out</p>
                  <p className="text-sm font-bold text-brand-900 mt-1">
                    {formatTime(selectedLog.clock_out)}
                  </p>
                  {selectedLog.is_early_logout && (
                    <span className="inline-block mt-1 text-[10px] font-semibold text-brand-700">
                      Early Logout
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-accent-50/70 border border-accent-100 p-3.5 flex items-center justify-between">
                <span className="font-semibold text-brand-900">Total Working Hours</span>
                <span className="text-base font-bold text-accent-700">
                  {selectedLog.total_working_hours.toFixed(2)} hrs
                </span>
              </div>

              {selectedLog.punch_in_address && (
                <div className="space-y-1">
                  <p className="font-semibold text-brand-800 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-accent-600" />
                    Punch-In Location
                  </p>
                  <p className="text-slate-600 leading-relaxed">{selectedLog.punch_in_address}</p>
                </div>
              )}

              {selectedLog.punch_out_address && (
                <div className="space-y-1">
                  <p className="font-semibold text-brand-800 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-700" />
                    Punch-Out Location
                  </p>
                  <p className="text-slate-600 leading-relaxed">{selectedLog.punch_out_address}</p>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
