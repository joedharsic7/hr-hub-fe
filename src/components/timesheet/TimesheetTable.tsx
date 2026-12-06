import React, { useMemo } from 'react';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FolderKanban,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { toISODate } from '@/utils/date';
import { formatWorkType } from '@/utils/format';
import type { TimesheetEntry, WorkType } from '@/types';

export interface TimesheetGridRow {
  id: string;
  dateStr: string;
  dayMonthLabel: string;
  weekdayLabel: string;
  isWeekend: boolean;
  isToday: boolean;
  isContinuation: boolean;
  workType: WorkType;
  duration: number;
  entry: TimesheetEntry | null;
}

interface TimesheetTableProps {
  selectedMonth: string; // YYYY-MM
  onMonthChange: (nextMonth: string) => void;
  timesheets: TimesheetEntry[];
  totalDuration: number;
  leaveDays: number;
  title?: string;
  subtitle?: string;
  readOnly?: boolean;
  showProjectColumn?: boolean;
  canLog?: boolean;
  headerControls?: React.ReactNode;
  onLogDate?: (dateStr: string) => void;
  onEditEntry?: (entry: TimesheetEntry) => void;
  onDeleteEntry?: (id: string) => void;
}

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, TimesheetGridRow>();

const WEEKDAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function shiftMonth(monthStr: string, delta: -1 | 1): string {
  const [yrStr, moStr] = monthStr.split('-');
  const year = Number(yrStr);
  const month = Number(moStr);
  if (!year || !month) return monthStr;

  let nextYear = year;
  let nextMonth = month + delta;
  if (nextMonth < 1) {
    nextMonth = 12;
    nextYear -= 1;
  } else if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

function getWorkTypeBadgeVariant(
  workType: WorkType,
): 'accent' | 'neutral' | 'brand' | 'danger' | 'rose' {
  switch (workType) {
    case 'working':
      return 'accent';
    case 'weekend':
      return 'rose';
    case 'holiday':
    case 'half_day_leave':
      return 'brand';
    case 'full_day_leave':
      return 'danger';
    default:
      return 'neutral';
  }
}

export const TimesheetTable: React.FC<TimesheetTableProps> = ({
  selectedMonth,
  onMonthChange,
  timesheets,
  totalDuration,
  leaveDays,
  title = 'Detailed View',
  subtitle = 'PROJECT',
  readOnly = false,
  showProjectColumn = false,
  canLog = true,
  headerControls,
  onLogDate,
  onEditEntry,
  onDeleteEntry,
}) => {
  const [year, month] = useMemo(() => {
    const [yrStr, moStr] = selectedMonth.split('-');
    const now = new Date();
    return [Number(yrStr) || now.getFullYear(), Number(moStr) || now.getMonth() + 1];
  }, [selectedMonth]);

  const monthName = useMemo(
    () =>
      new Date(year, month - 1, 1).toLocaleDateString('en-US', {
        month: 'long',
      }),
    [month, year],
  );

  const todayISO = useMemo(() => toISODate(new Date()), []);

  const rowsData = useMemo<TimesheetGridRow[]>(() => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const byDate = new Map<string, TimesheetEntry[]>();

    for (const ts of timesheets) {
      const list = byDate.get(ts.date);
      if (list) {
        list.push(ts);
      } else {
        byDate.set(ts.date, [ts]);
      }
    }

    const rows: TimesheetGridRow[] = [];
    const monthPadded = String(month).padStart(2, '0');
    const shortMonth = SHORT_MONTH_NAMES[month - 1] ?? '';

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${monthPadded}-${String(day).padStart(2, '0')}`;
      const dateObj = new Date(year, month - 1, day);
      const dayOfWeek = dateObj.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const dayMonthLabel = `${day} ${shortMonth}`;
      const weekdayLabel = WEEKDAY_NAMES[dayOfWeek];
      const isToday = dateStr === todayISO;

      const entries = byDate.get(dateStr);
      if (entries && entries.length > 0) {
        entries.forEach((entry, idx) => {
          rows.push({
            id: entry.id,
            dateStr,
            dayMonthLabel,
            weekdayLabel,
            isWeekend,
            isToday,
            isContinuation: idx > 0,
            workType: entry.work_type,
            duration: entry.duration ?? 0,
            entry,
          });
        });
      } else {
        rows.push({
          id: `empty-${dateStr}`,
          dateStr,
          dayMonthLabel,
          weekdayLabel,
          isWeekend,
          isToday,
          isContinuation: false,
          workType: isWeekend ? 'weekend' : 'working',
          duration: 0,
          entry: null,
        });
      }
    }

    return rows;
  }, [month, timesheets, todayISO, year]);

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: 'date',
          header: 'Date',
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className={item.isContinuation ? 'opacity-45' : ''}>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-brand-900">
                    {item.dayMonthLabel}
                  </span>
                  {item.isToday && !item.isContinuation && (
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent-600" title="Today" />
                  )}
                </div>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  {item.weekdayLabel}
                </span>
              </div>
            );
          },
        }),
        ...(showProjectColumn
          ? [
              columnHelper.display({
                id: 'project',
                header: 'Project',
                cell: ({ row }) => {
                  const projectName = row.original.entry?.project_name;
                  return projectName ? (
                    <span className="text-xs font-semibold text-accent-700">
                      {projectName}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  );
                },
              }),
            ]
          : []),
        columnHelper.display({
          id: 'task',
          header: 'Task',
          cell: ({ row }) => {
            const { entry, workType } = row.original;
            if (!entry) {
              return <span className="text-sm text-slate-400">-</span>;
            }
            if (entry.task_name) {
              return (
                <span className="text-sm font-medium text-brand-900">
                  {entry.task_name}
                </span>
              );
            }
            return (
              <span className="text-xs font-medium text-slate-500">
                {formatWorkType(workType)}
              </span>
            );
          },
        }),
        columnHelper.display({
          id: 'description',
          header: 'Description',
          cell: ({ row }) => {
            const desc = row.original.entry?.description;
            return desc ? (
              <p className="text-xs text-slate-600 line-clamp-2 max-w-md">{desc}</p>
            ) : (
              <span className="text-xs text-slate-400">No description provided</span>
            );
          },
        }),
        columnHelper.accessor('duration', {
          id: 'hours',
          header: () => <span className="block text-center">Hours</span>,
          cell: ({ row }) => {
            const hrs = row.original.duration;
            const hasHours = hrs > 0;
            return (
              <div className="flex justify-center">
                <span
                  className={`inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-full border px-2.5 text-xs ${
                    hasHours
                      ? 'border-accent-200 bg-accent-50 font-bold text-accent-800'
                      : 'border-slate-200/80 bg-slate-100 font-semibold text-slate-500'
                  }`}
                >
                  {hrs}
                </span>
              </div>
            );
          },
        }),
        columnHelper.accessor('workType', {
          id: 'type',
          header: () => <span className="block text-center">Type</span>,
          cell: ({ row }) => {
            const wt = row.original.workType;
            return (
              <div className="flex justify-center">
                <Badge
                  variant={getWorkTypeBadgeVariant(wt)}
                  className="uppercase tracking-wider text-[11px] font-semibold whitespace-nowrap"
                >
                  {formatWorkType(wt)}
                </Badge>
              </div>
            );
          },
        }),
        ...(!readOnly
          ? [
              columnHelper.display({
                id: 'actions',
                header: () => <span className="block text-right">Actions</span>,
                cell: ({ row }) => {
                  const item = row.original;
                  if (item.entry) {
                    const entry = item.entry;
                    return (
                      <div
                        className="flex items-center justify-end gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {onEditEntry && (
                          <button
                            type="button"
                            onClick={() => onEditEntry(entry)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-800 transition-colors"
                            title="Edit entry"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onDeleteEntry && (
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      className="flex justify-end"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={!canLog}
                        onClick={() => onLogDate?.(item.dateStr)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-brand-800 hover:border-accent-400 hover:bg-accent-50 hover:text-accent-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                        Log
                      </button>
                    </div>
                  );
                },
              }),
            ]
          : []),
      ]),
    [canLog, onDeleteEntry, onEditEntry, onLogDate, readOnly, showProjectColumn],
  );

  const table = useTable({
    features,
    columns,
    data: rowsData,
    getRowId: (row) => row.id,
  });

  const formattedTotalHours = Number.isInteger(totalDuration)
    ? String(totalDuration)
    : totalDuration.toFixed(1);

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Timesheet Header Bar */}
      <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-brand-50 border border-brand-100 text-brand-800 flex items-center justify-center shrink-0">
              <FolderKanban className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                {subtitle}
              </p>
              <h2 className="text-lg font-bold text-brand-900 truncate">{title}</h2>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-4 py-2.5 flex flex-wrap items-center gap-4 sm:gap-5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onMonthChange(shiftMonth(selectedMonth, -1))}
                className="w-7 h-7 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-brand-50 hover:text-brand-900 flex items-center justify-center transition-colors"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-[96px] text-center">
                <p className="text-sm font-bold text-brand-900 leading-tight">
                  {monthName}
                </p>
                <p className="text-[11px] font-medium text-slate-400 leading-tight">
                  {year}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onMonthChange(shiftMonth(selectedMonth, 1))}
                className="w-7 h-7 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-brand-50 hover:text-brand-900 flex items-center justify-center transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Total Duration
                </p>
                <p className="text-sm font-bold text-brand-900 mt-0.5">
                  {formattedTotalHours}{' '}
                  <span className="text-xs font-medium text-slate-500">hrs</span>
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Leave Days
                </p>
                <p className="text-sm font-bold text-brand-900 mt-0.5">
                  {leaveDays}{' '}
                  <span className="text-xs font-medium text-slate-500">
                    {leaveDays === 1 ? 'day' : 'days'}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {(readOnly || headerControls) && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {readOnly ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2 text-xs font-medium text-amber-800">
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>View-only mode — you are viewing this user&apos;s timesheet as an admin.</span>
              </div>
            ) : (
              <div />
            )}
            {headerControls && (
              <div className="flex flex-wrap items-center gap-2.5">{headerControls}</div>
            )}
          </div>
        )}
      </div>

      {/* Calendar-Day Timesheet Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-5 py-3.5 whitespace-nowrap">
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100">
            {table.getRowModel().rows.map((row) => {
              const item = row.original;
              const isWeekendStyle = item.workType === 'weekend';
              const isClickableEmpty = !readOnly && !item.entry && canLog && Boolean(onLogDate);

              return (
                <tr
                  key={row.id}
                  onClick={
                    isClickableEmpty
                      ? () => onLogDate?.(item.dateStr)
                      : undefined
                  }
                  className={`transition-colors ${
                    isWeekendStyle
                      ? 'bg-red-50/35 bg-[repeating-linear-gradient(-45deg,transparent,transparent_8px,rgba(254,226,226,0.45)_8px,rgba(254,226,226,0.45)_16px)]'
                      : 'bg-white'
                  } ${
                    isClickableEmpty
                      ? isWeekendStyle
                        ? 'cursor-pointer hover:bg-red-50/60'
                        : 'cursor-pointer hover:bg-brand-50/40'
                      : isWeekendStyle
                        ? 'hover:bg-red-50/50'
                        : 'hover:bg-slate-50/70'
                  } ${item.isToday ? 'ring-1 ring-inset ring-accent-200/80' : ''}`}
                >
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id} className="px-5 py-3.5 align-middle">
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
