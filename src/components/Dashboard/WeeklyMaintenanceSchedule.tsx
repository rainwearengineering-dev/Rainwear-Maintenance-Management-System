import React, { useMemo, useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Printer,
  Plus,
  Search,
  Calendar,
  ChevronsDownUp,
  ChevronsUpDown,
  ArrowRight,
  Loader2,
  Pencil,
  Check,
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { WorkOrder } from '../../types';
import {
  buildWeeklyScheduleData,
  findNearestActiveWeekMonday,
  getISOWeekStart,
  shiftWeek,
  weekInputToMondayYmd,
  WeeklyDiscipline,
  WeeklyScheduleRow,
  WeeklyStatusCode,
} from '../../utils/weeklySchedule';
import { exportWeeklyScheduleToXlsx } from '../../utils/exportWeeklyScheduleXlsx';

interface WeeklyMaintenanceScheduleProps {
  onSelectWorkOrder: (wo: WorkOrder) => void;
  onOpenCreateModal: () => void;
}

const META_STORAGE_KEY = 'mms_weekly_schedule_meta_v1';

const DEFAULT_META = {
  plantName: 'RAINWEAR PVT LTD',
  engineerName: 'Nipuna Elkaduwa',
  managerName: 'Sandamini Hettiarachchi',
};

const STATUS_STYLE: Record<WeeklyStatusCode, string> = {
  SCH: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  INP: 'bg-amber-50 text-amber-800 border-amber-200',
  PEN: 'bg-slate-100 text-slate-700 border-slate-300',
  COM: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLS: 'bg-slate-200/80 text-slate-800 border-slate-300',
};

const formatHours = (val: number | null): string => {
  if (val === null || val === undefined) return '';
  return val.toFixed(2);
};

export const WeeklyMaintenanceSchedule: React.FC<WeeklyMaintenanceScheduleProps> = ({
  onSelectWorkOrder,
  onOpenCreateModal,
}) => {
  const { workOrders, equipment } = useMaintenance();

  const [mondayYmd, setMondayYmd] = useState<string>(() => getISOWeekStart());
  const [searchQuery, setSearchQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState<'all' | WeeklyDiscipline>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | WeeklyStatusCode>('all');
  const [hideEmptyDays, setHideEmptyDays] = useState(false);
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});
  const [isExporting, setIsExporting] = useState(false);
  const [isEditingMeta, setIsEditingMeta] = useState(false);

  const [meta, setMeta] = useState(() => {
    try {
      const saved = localStorage.getItem(META_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          plantName: parsed.plantName || DEFAULT_META.plantName,
          engineerName: parsed.engineerName || DEFAULT_META.engineerName,
          managerName: parsed.managerName || DEFAULT_META.managerName,
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_META;
  });

  useEffect(() => {
    try {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // ignore storage errors
    }
  }, [meta]);

  const summary = useMemo(
    () =>
      buildWeeklyScheduleData(mondayYmd, workOrders, equipment, {
        disciplineFilter,
        statusFilter,
        searchQuery,
      }),
    [mondayYmd, workOrders, equipment, disciplineFilter, statusFilter, searchQuery]
  );

  const nearestActiveMonday = useMemo(
    () => (summary.totalTasks === 0 ? findNearestActiveWeekMonday(workOrders, mondayYmd) : null),
    [summary.totalTasks, workOrders, mondayYmd]
  );

  const visibleDayGroups = useMemo(
    () => (hideEmptyDays ? summary.dayGroups.filter(g => g.totalTasks > 0) : summary.dayGroups),
    [summary.dayGroups, hideEmptyDays]
  );

  const allCollapsed = useMemo(
    () => visibleDayGroups.length > 0 && visibleDayGroups.every(g => collapsedDays[g.day.ymd]),
    [visibleDayGroups, collapsedDays]
  );

  const toggleDay = (ymd: string) => {
    setCollapsedDays(prev => ({ ...prev, [ymd]: !prev[ymd] }));
  };

  const toggleAllDays = () => {
    if (allCollapsed) {
      setCollapsedDays({});
    } else {
      const next: Record<string, boolean> = {};
      summary.dayGroups.forEach(g => {
        next[g.day.ymd] = true;
      });
      setCollapsedDays(next);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await exportWeeklyScheduleToXlsx(summary, meta);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const renderTaskRow = (r: WeeklyScheduleRow) => {
    return (
      <tr
        key={r.wo.id}
        className="cursor-default hover:bg-slate-50 transition-colors text-[11px] leading-snug text-slate-900 border-b border-slate-200"
      >
        <td className="px-2 py-1.5 border-r border-slate-200 font-mono text-[10.5px] whitespace-nowrap">
          <button
            type="button"
            onClick={() => onSelectWorkOrder(r.wo)}
            title="Open Work Order details"
            className="text-slate-900 hover:text-emerald-700 hover:underline font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded px-0.5"
          >
            {r.woNumber || '—'}
          </button>
        </td>
        <td className="px-1.5 py-1.5 border-r border-slate-200 text-center font-mono text-[10.5px] text-slate-700 whitespace-nowrap">
          {r.woTypeCode}
        </td>
        <td className="px-2 py-1.5 border-r border-slate-200 font-mono text-[10.5px] text-slate-700 whitespace-nowrap max-w-[130px] truncate" title={r.equipmentCode}>
          {r.equipmentCode}
        </td>
        <td className="px-2 py-1.5 border-r border-slate-200 text-center text-slate-700 whitespace-nowrap tabular-nums">
          {r.scheduledShortDate}
        </td>
        <td
          className={`px-1.5 py-1.5 border-r border-slate-200 text-center font-semibold text-[10px] whitespace-nowrap ${
            r.shift === 'NIGHT' ? 'bg-indigo-50 text-indigo-800' : 'text-slate-700'
          }`}
        >
          {r.shift}
        </td>
        <td className="px-2.5 py-1.5 border-r border-slate-300 font-medium text-slate-900 min-w-[260px] max-w-[340px]">
          <button
            type="button"
            onClick={() => onSelectWorkOrder(r.wo)}
            className="text-left hover:text-emerald-700 hover:underline focus:outline-none line-clamp-2"
            title={r.description}
          >
            {r.description}
          </button>
        </td>
        <td className="px-1.5 py-1.5 border-r border-slate-200 text-center tabular-nums text-slate-800">
          {r.memberCount}
        </td>
        <td className="px-2 py-1.5 border-r border-slate-200 text-right tabular-nums text-slate-800">
          {formatHours(r.durationHrs)}
        </td>
        <td className="px-2 py-1.5 border-r border-slate-200 text-right tabular-nums font-medium text-slate-900">
          {formatHours(r.labourHrs)}
        </td>
        <td
          className={`px-1.5 py-1.5 border-r border-slate-300 text-center font-bold text-[10px] tracking-wide whitespace-nowrap ${STATUS_STYLE[r.statusCode]}`}
          title={r.statusLabel}
        >
          {r.statusCode}
        </td>
        {r.dayPlanHrs.map((hrs, idx) => (
          <td
            key={idx}
            className={`px-1.5 py-1.5 border-r border-slate-200 text-right tabular-nums whitespace-nowrap ${
              hrs !== null
                ? 'bg-emerald-50/90 text-emerald-900 font-semibold'
                : idx >= 5
                ? 'bg-slate-50/60'
                : ''
            }`}
          >
            {hrs !== null ? formatHours(hrs) : ''}
          </td>
        ))}
        {[0, 1, 2, 3, 4].map(slot => (
          <td
            key={slot}
            className={`px-2 py-1.5 border-r border-slate-200 text-slate-700 whitespace-nowrap max-w-[110px] truncate ${
              slot === 4 ? 'border-r-0' : ''
            }`}
            title={r.members[slot] || ''}
          >
            {r.members[slot] || ''}
          </td>
        ))}
      </tr>
    );
  };

  const firstDay = summary.days[0];
  const lastDay = summary.days[6];

  return (
    <div className="space-y-4">
      {/* Compact Toolbar (hidden in print) */}
      <div className="print:hidden bg-white border border-slate-200 rounded-lg p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        {/* Left: Week Navigator */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center border border-slate-300 rounded-md bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setMondayYmd(shiftWeek(mondayYmd, -1))}
              className="px-2 py-1.5 text-slate-700 hover:bg-slate-100 border-r border-slate-200 transition-colors"
              title="Previous Week"
              aria-label="Previous Week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMondayYmd(getISOWeekStart())}
              className="px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 border-r border-slate-200 transition-colors"
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => setMondayYmd(shiftWeek(mondayYmd, 1))}
              className="px-2 py-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
              title="Next Week"
              aria-label="Next Week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <label className="inline-flex items-center gap-1.5 border border-slate-300 rounded-md px-2 py-1 bg-white text-xs text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="week"
              value={summary.weekInputValue}
              onChange={e => {
                const next = weekInputToMondayYmd(e.target.value);
                if (next) setMondayYmd(next);
              }}
              aria-label="Select ISO Week"
              className="text-xs font-medium text-slate-800 focus:outline-none bg-transparent cursor-pointer"
            />
          </label>
        </div>

        {/* Right: Filters & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search WO, equipment, member..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 w-48 sm:w-56"
            />
          </div>

          <select
            value={disciplineFilter}
            onChange={e => setDisciplineFilter(e.target.value as 'all' | WeeklyDiscipline)}
            aria-label="Filter by discipline"
            className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="all">All Disciplines</option>
            <option value="mechanical">Mechanical</option>
            <option value="electrical">Electrical</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | WeeklyStatusCode)}
            aria-label="Filter by status"
            className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="all">All Statuses</option>
            <option value="SCH">SCH - Scheduled</option>
            <option value="INP">INP - In-Progress</option>
            <option value="PEN">PEN - Pending</option>
            <option value="COM">COM - Completed</option>
            <option value="CLS">CLS - Closed</option>
          </select>

          <button
            type="button"
            onClick={() => setHideEmptyDays(v => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              hideEmptyDays
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            {hideEmptyDays ? 'Showing Active Days' : 'Hide Empty Days'}
          </button>

          <button
            type="button"
            onClick={toggleAllDays}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
            title={allCollapsed ? 'Expand all days' : 'Collapse all days'}
          >
            {allCollapsed ? (
              <>
                <ChevronsUpDown className="w-3.5 h-3.5" /> Expand
              </>
            ) : (
              <>
                <ChevronsDownUp className="w-3.5 h-3.5" /> Collapse
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-700 hover:bg-emerald-800 text-white transition-colors disabled:opacity-60"
          >
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
            title="Print landscape schedule"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 hover:bg-slate-800 text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New WO</span>
          </button>
        </div>
      </div>

      {/* Inline KPI Strip */}
      <div className="print:hidden bg-white border border-slate-200 rounded-lg px-4 py-2.5 grid grid-cols-2 sm:grid-cols-5 gap-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 text-xs">
        <div className="pt-1 sm:pt-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Total Tasks</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">{summary.totalTasks}</p>
        </div>
        <div className="pt-1 sm:pt-0 sm:pl-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Planned Hrs</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">{summary.totalDurationHrs.toFixed(2)}</p>
        </div>
        <div className="pt-1 sm:pt-0 sm:pl-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Labour Hrs</p>
          <p className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">{summary.totalLabourHrs.toFixed(2)}</p>
        </div>
        <div className="pt-1 sm:pt-0 sm:pl-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Discipline Split</p>
          <p className="text-sm font-semibold text-slate-800 tabular-nums mt-1">
            Mech {summary.mechanicalCount} <span className="text-slate-300 mx-1">/</span> Elec {summary.electricalCount}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 pt-1 sm:pt-0 sm:pl-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Status Mix</p>
          <p className="text-[11px] font-semibold text-slate-700 tabular-nums mt-1 flex flex-wrap gap-x-2">
            <span>SCH {summary.statusCounts.SCH}</span>
            <span>INP {summary.statusCounts.INP}</span>
            <span>COM {summary.statusCounts.COM}</span>
            <span>PEN {summary.statusCounts.PEN}</span>
            <span>CLS {summary.statusCounts.CLS}</span>
          </p>
        </div>
      </div>

      {/* Empty Week Banner with Quick Jump */}
      {summary.totalTasks === 0 && nearestActiveMonday && (
        <div className="print:hidden bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900">
          <span>
            No work orders scheduled for Week {summary.weekNumber} ({firstDay.dotDate} – {lastDay.dotDate}).
          </span>
          <button
            type="button"
            onClick={() => setMondayYmd(nearestActiveMonday)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs transition-colors"
          >
            <span>Jump to Active Week ({nearestActiveMonday})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Excel-Formatted Weekly Schedule Sheet */}
      <div className="bg-white border border-slate-300 rounded-lg shadow-2xs overflow-hidden print:border-slate-500 print:rounded-none print:shadow-none">
        {/* Sheet Title Header Block (matching rows 1-2 of Excel CSV) */}
        <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold tracking-wide uppercase">
              WEEKLY SCHEDULE FOR MAINTENANCE WORK
            </h2>
            <div className="text-[11px] text-slate-300 mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <strong className="text-slate-100">PLANT :</strong>{' '}
                {isEditingMeta ? (
                  <input
                    type="text"
                    value={meta.plantName}
                    onChange={e => setMeta(m => ({ ...m, plantName: e.target.value }))}
                    className="bg-slate-800 border border-slate-600 rounded px-1.5 py-0.5 text-[11px] text-white focus:outline-none focus:border-emerald-400"
                  />
                ) : (
                  meta.plantName
                )}
              </span>
              <span className="font-semibold text-emerald-300">
                WEEK OF : {summary.weekNumber}, &nbsp;FROM {firstDay.dotDate} &nbsp;TO {lastDay.dotDate}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3 text-[11px]">
            <div className="space-y-1 text-right">
              <div className="flex items-center justify-end gap-2">
                <span className="text-slate-400">Maintenance Engineer :</span>
                {isEditingMeta ? (
                  <input
                    type="text"
                    value={meta.engineerName}
                    onChange={e => setMeta(m => ({ ...m, engineerName: e.target.value }))}
                    className="bg-slate-800 border border-slate-600 rounded px-1.5 py-0.5 text-[11px] text-white w-40 focus:outline-none focus:border-emerald-400"
                  />
                ) : (
                  <span className="font-semibold text-white">{meta.engineerName}</span>
                )}
              </div>
              <div className="flex items-center justify-end gap-2">
                <span className="text-slate-400">Maintenance Manager :</span>
                {isEditingMeta ? (
                  <input
                    type="text"
                    value={meta.managerName}
                    onChange={e => setMeta(m => ({ ...m, managerName: e.target.value }))}
                    className="bg-slate-800 border border-slate-600 rounded px-1.5 py-0.5 text-[11px] text-white w-40 focus:outline-none focus:border-emerald-400"
                  />
                ) : (
                  <span className="font-semibold text-white">{meta.managerName}</span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsEditingMeta(v => !v)}
              className="print:hidden p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
              title={isEditingMeta ? 'Save sheet header details' : 'Edit plant / engineer / manager'}
            >
              {isEditingMeta ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Pencil className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Horizontally Scrollable 22-Column Spreadsheet */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[1480px]">
            <thead>
              {/* Tier 1: Weekday Names */}
              <tr className="bg-slate-200 text-slate-900 text-[10px] font-bold uppercase tracking-wide border-b border-slate-300">
                <th rowSpan={3} className="px-2 py-2 border-r border-slate-300 text-center w-[106px] min-w-[106px]">
                  WO NUMBER
                </th>
                <th rowSpan={3} className="px-1.5 py-2 border-r border-slate-300 text-center w-[64px]">
                  WO TYPE
                </th>
                <th rowSpan={3} className="px-2 py-2 border-r border-slate-300 text-center w-[120px]">
                  EQUIPMENT
                </th>
                <th rowSpan={3} className="px-2 py-2 border-r border-slate-300 text-center w-[76px] leading-tight">
                  SCHEDULED<br />DATE
                </th>
                <th rowSpan={3} className="px-1.5 py-2 border-r border-slate-300 text-center w-[56px]">
                  SHIFT
                </th>
                <th rowSpan={3} className="px-2.5 py-2 border-r border-slate-400 text-left min-w-[260px]">
                  WO DESCRIPTION
                </th>
                <th rowSpan={3} className="px-1.5 py-2 border-r border-slate-300 text-center w-[60px] leading-tight">
                  NO. OF<br />MEMBERS
                </th>
                <th rowSpan={3} className="px-2 py-2 border-r border-slate-300 text-center w-[68px]">
                  DURATION
                </th>
                <th rowSpan={3} className="px-2 py-2 border-r border-slate-300 text-center w-[68px] leading-tight">
                  LABOUR<br />HOURS
                </th>
                <th rowSpan={3} className="px-1.5 py-2 border-r border-slate-400 text-center w-[56px]">
                  STATUS
                </th>
                {summary.days.map((d, idx) => (
                  <th
                    key={d.ymd}
                    className={`px-1.5 py-1 border-r border-slate-300 text-center w-[64px] ${
                      idx >= 5 ? 'bg-slate-300/80' : 'bg-teal-100/80 text-teal-950'
                    }`}
                  >
                    {d.dayShort}
                  </th>
                ))}
                {[1, 2, 3, 4, 5].map(n => (
                  <th
                    key={n}
                    rowSpan={3}
                    className={`px-2 py-2 border-r border-slate-300 text-center w-[86px] ${
                      n === 5 ? 'border-r-0' : ''
                    }`}
                  >
                    Mem -{n}
                  </th>
                ))}
              </tr>
              {/* Tier 2: Day Dates */}
              <tr className="text-[10px] font-semibold text-slate-800 border-b border-slate-300">
                {summary.days.map((d, idx) => (
                  <th
                    key={d.ymd}
                    className={`px-1.5 py-0.5 border-r border-slate-300 text-center tabular-nums whitespace-nowrap ${
                      idx >= 5 ? 'bg-slate-200' : 'bg-teal-50 text-teal-900'
                    }`}
                  >
                    {d.shortDate}
                  </th>
                ))}
              </tr>
              {/* Tier 3: Plan(Hrs) */}
              <tr className="text-[9.5px] italic font-medium text-slate-600 border-b-2 border-slate-400">
                {summary.days.map((d, idx) => (
                  <th
                    key={d.ymd}
                    className={`px-1 py-0.5 border-r border-slate-300 text-center whitespace-nowrap ${
                      idx >= 5 ? 'bg-slate-200/70' : 'bg-teal-50/70 text-teal-800'
                    }`}
                  >
                    Plan(Hrs)
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {visibleDayGroups.map(g => {
                const isCollapsed = Boolean(collapsedDays[g.day.ymd]);
                return (
                  <React.Fragment key={g.day.ymd}>
                    {/* Day Banner Row */}
                    <tr className="bg-blue-100/90 border-b border-blue-200">
                      <td colSpan={22} className="p-0">
                        <button
                          type="button"
                          onClick={() => toggleDay(g.day.ymd)}
                          className="w-full px-3 py-1.5 flex items-center justify-between text-left hover:bg-blue-200/60 transition-colors focus:outline-none focus:ring-inset focus:ring-2 focus:ring-blue-500"
                        >
                          <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900">
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-slate-700 transition-transform ${
                                isCollapsed ? '-rotate-90' : ''
                              }`}
                            />
                            DATE : {g.day.fullDateLabel}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-700 tabular-nums flex items-center gap-3">
                            <span>{g.totalTasks} WO{g.totalTasks === 1 ? '' : 's'}</span>
                            <span className="text-slate-400">|</span>
                            <span>Plan: {g.totalPlanHrs.toFixed(2)} hrs</span>
                            <span className="text-slate-400">|</span>
                            <span>Labour: {g.totalLabourHrs.toFixed(2)} hrs</span>
                            <span className="text-slate-400">|</span>
                            <span className="text-emerald-800">
                              Done: {g.completedTasks}/{g.totalTasks}
                            </span>
                          </span>
                        </button>
                      </td>
                    </tr>

                    {!isCollapsed && (
                      <>
                        {/* Mechanical Sub-band */}
                        <tr className="bg-amber-100/75 border-b border-amber-200 text-[10.5px] font-bold text-amber-950">
                          <td colSpan={3} className="px-3 py-1 uppercase tracking-wide border-r border-amber-200">
                            MECHANICAL WORK ORDERS
                          </td>
                          <td className="px-2 py-1 text-center tabular-nums border-r border-amber-200">
                            {g.day.bannerDate}
                          </td>
                          <td colSpan={18} className="px-2.5 py-1 text-[10px] font-medium text-amber-900/80">
                            {g.mechanical.length} task{g.mechanical.length === 1 ? '' : 's'}
                          </td>
                        </tr>
                        {g.mechanical.length === 0 ? (
                          <tr className="border-b border-slate-200 text-[10.5px] italic text-slate-400">
                            <td colSpan={3} className="px-2 py-1 border-r border-slate-200" />
                            <td className="px-2 py-1 text-center border-r border-slate-200 tabular-nums">
                              {g.day.shortDate}
                            </td>
                            <td className="border-r border-slate-200" />
                            <td className="px-2.5 py-1 border-r border-slate-300">
                              No mechanical work orders scheduled
                            </td>
                            <td className="border-r border-slate-200" />
                            <td className="px-2 py-1 text-right tabular-nums border-r border-slate-200">0.00</td>
                            <td className="px-2 py-1 text-right tabular-nums border-r border-slate-200">0.00</td>
                            <td colSpan={13} />
                          </tr>
                        ) : (
                          g.mechanical.map(renderTaskRow)
                        )}

                        {/* Electrical Sub-band */}
                        <tr className="bg-sky-100/80 border-b border-sky-200 text-[10.5px] font-bold text-sky-950">
                          <td colSpan={3} className="px-3 py-1 uppercase tracking-wide border-r border-sky-200">
                            ELECTRICAL WORK ORDERS
                          </td>
                          <td className="px-2 py-1 text-center tabular-nums border-r border-sky-200">
                            {g.day.bannerDate}
                          </td>
                          <td colSpan={18} className="px-2.5 py-1 text-[10px] font-medium text-sky-900/80">
                            {g.electrical.length} task{g.electrical.length === 1 ? '' : 's'}
                          </td>
                        </tr>
                        {g.electrical.length === 0 ? (
                          <tr className="border-b border-slate-200 text-[10.5px] italic text-slate-400">
                            <td colSpan={3} className="px-2 py-1 border-r border-slate-200" />
                            <td className="px-2 py-1 text-center border-r border-slate-200 tabular-nums">
                              {g.day.shortDate}
                            </td>
                            <td className="border-r border-slate-200" />
                            <td className="px-2.5 py-1 border-r border-slate-300">
                              No electrical work orders scheduled
                            </td>
                            <td className="border-r border-slate-200" />
                            <td className="px-2 py-1 text-right tabular-nums border-r border-slate-200">0.00</td>
                            <td className="px-2 py-1 text-right tabular-nums border-r border-slate-200">0.00</td>
                            <td colSpan={13} />
                          </tr>
                        ) : (
                          g.electrical.map(renderTaskRow)
                        )}
                      </>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>

            {/* Weekly Totals Footer Row */}
            <tfoot>
              <tr className="bg-slate-900 text-white text-[11px] font-bold border-t-2 border-slate-900">
                <td colSpan={6} className="px-3 py-2 text-left tracking-wide">
                  WEEKLY TOTAL &nbsp;—&nbsp; {summary.totalTasks} Work Order{summary.totalTasks === 1 ? '' : 's'}
                  <span className="ml-4 font-normal text-slate-300 text-[10.5px]">
                    SCH: {summary.statusCounts.SCH} &nbsp;|&nbsp; INP: {summary.statusCounts.INP} &nbsp;|&nbsp; PEN:{' '}
                    {summary.statusCounts.PEN} &nbsp;|&nbsp; COM: {summary.statusCounts.COM} &nbsp;|&nbsp; CLS:{' '}
                    {summary.statusCounts.CLS}
                  </span>
                </td>
                <td className="px-1.5 py-2 border-l border-slate-700" />
                <td className="px-2 py-2 text-right tabular-nums border-l border-slate-700">
                  {summary.totalDurationHrs.toFixed(2)}
                </td>
                <td className="px-2 py-2 text-right tabular-nums border-l border-slate-700 text-emerald-300">
                  {summary.totalLabourHrs.toFixed(2)}
                </td>
                <td className="px-1.5 py-2 border-l border-slate-700" />
                {summary.dailyPlanTotals.map((total, idx) => (
                  <td
                    key={idx}
                    className="px-1.5 py-2 text-right tabular-nums border-l border-slate-700 text-teal-200"
                  >
                    {total.toFixed(2)}
                  </td>
                ))}
                <td colSpan={5} className="px-2 py-2 border-l border-slate-700" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Bottom Technician Normal / Over Time Summary Table (matching CSV rows 151-172) */}
      <div className="bg-white border border-slate-300 rounded-lg shadow-2xs overflow-hidden print:border-slate-500 print:rounded-none print:shadow-none">
        <div className="bg-slate-800 text-white px-4 py-2 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider">
            Technician Weekly Hours Summary (Normal / Over Time)
          </h3>
          <span className="text-[10.5px] text-slate-300">
            DAY shift = Normal &nbsp;|&nbsp; NIGHT shift = Over Time
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px] min-w-[780px]">
            <thead>
              <tr className="bg-slate-200 text-slate-900 border-b border-slate-300 text-[10px] font-bold uppercase">
                <th className="px-3 py-1.5 text-left border-r border-slate-300 w-44">Technician</th>
                <th className="px-2 py-1.5 text-center border-r border-slate-300 w-24">Category</th>
                {summary.days.map(d => (
                  <th
                    key={d.ymd}
                    className="px-2 py-1.5 text-right border-r border-slate-300 tabular-nums whitespace-nowrap"
                  >
                    {d.dayShort} <span className="font-normal text-slate-600">{d.shortDate}</span>
                  </th>
                ))}
                <th className="px-3 py-1.5 text-right">Total (Hrs)</th>
              </tr>
            </thead>
            <tbody>
              {summary.technicianRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-6 text-center text-xs text-slate-500">
                    No technicians assigned to work orders in Week {summary.weekNumber}.
                  </td>
                </tr>
              ) : (
                summary.technicianRows.map(tech => (
                  <React.Fragment key={tech.name}>
                    <tr className="border-b border-slate-200 hover:bg-slate-50 cursor-default">
                      <td
                        rowSpan={2}
                        className="px-3 py-1.5 font-semibold text-slate-900 border-r border-slate-300 align-middle bg-white"
                      >
                        {tech.name}
                      </td>
                      <td className="px-2 py-1 text-center font-semibold text-[10px] text-slate-700 border-r border-slate-200">
                        NORMAL
                      </td>
                      {tech.normalByDay.map((h, i) => (
                        <td
                          key={i}
                          className={`px-2 py-1 text-right tabular-nums border-r border-slate-200 ${
                            h > 0 ? 'font-semibold text-slate-900 bg-emerald-50/50' : 'text-slate-400'
                          }`}
                        >
                          {h.toFixed(2)}
                        </td>
                      ))}
                      <td className="px-3 py-1 text-right tabular-nums font-bold text-slate-900">
                        {tech.normalTotal.toFixed(2)}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300 bg-slate-50/60 hover:bg-slate-100/70 cursor-default">
                      <td className="px-2 py-1 text-center font-semibold text-[10px] text-indigo-800 border-r border-slate-200">
                        OVER TIME
                      </td>
                      {tech.overtimeByDay.map((h, i) => (
                        <td
                          key={i}
                          className={`px-2 py-1 text-right tabular-nums border-r border-slate-200 ${
                            h > 0 ? 'font-semibold text-indigo-900 bg-indigo-50/60' : 'text-slate-400'
                          }`}
                        >
                          {h.toFixed(2)}
                        </td>
                      ))}
                      <td className="px-3 py-1 text-right tabular-nums font-bold text-indigo-900">
                        {tech.overtimeTotal.toFixed(2)}
                      </td>
                    </tr>
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
