import React, { useState, useMemo } from 'react';
import { 
  Wrench, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  PauseCircle, 
  Layers, 
  DollarSign, 
  Calendar, 
  Plus, 
  ArrowUpDown,
  FileCheck,
  User,
  Tag,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Archive,
  CheckCheck,
  Info,
  ShieldCheck,
  Check,
  Bookmark,
  FileEdit,
  Trash2,
  XCircle,
  X
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { WorkOrder, WorkOrderStatus, Priority } from '../../types';

const getTodayStr = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const toISODateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseLocalISODate = (dateStr?: string): Date => {
  const clean = (dateStr || getTodayStr()).split(' ')[0].split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  if (y && m && d) return new Date(y, m - 1, d);
  return new Date();
};

const formatDurationHrsMin = (hoursValue?: number): string => {
  const totalMinutes = Math.max(0, Math.round((Number(hoursValue) || 0) * 60));
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hrs).padStart(2, '0')}HRS ${String(mins).padStart(2, '0')}MIN`;
};

interface WorkOrderListProps {
  onSelectWorkOrder: (wo: WorkOrder) => void;
  onOpenCreateModal: () => void;
  onEditWorkOrder?: (wo: WorkOrder) => void;
}

export type SegregationCategory = 'all' | 'planning' | 'scheduled' | 'in_progress' | 'completed' | 'closed';

export const getClosedDaysInfo = (wo: WorkOrder, todayString: string) => {
  if (wo.status !== 'closed') return null;
  const dateStr = wo.closedDate || (wo.signedAt ? wo.signedAt.split(' ')[0] : null) || (wo.actualCompletedDate ? wo.actualCompletedDate.split(' ')[0] : null) || wo.scheduledDueDate;
  if (!dateStr) return { daysSinceClosed: 0, daysRemaining: 7, isExpired: false };
  
  const today = new Date(todayString);
  const [y, m, d] = dateStr.split('-').map(Number);
  const closeDate = new Date(y, (m || 1) - 1, d || 1);
  const diffTime = today.getTime() - closeDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const daysSinceClosed = Math.max(0, diffDays);
  const daysRemaining = Math.max(0, 7 - daysSinceClosed);
  const isExpired = diffDays > 7;
  return { daysSinceClosed, daysRemaining, isExpired, closeDateStr: dateStr };
};

export const WorkOrderList: React.FC<WorkOrderListProps> = ({ 
  onSelectWorkOrder, 
  onOpenCreateModal,
  onEditWorkOrder
}) => {
  const { workOrders, equipment, technicians, updateWorkOrder, updateWorkOrderStatus, deleteWorkOrder, currentRole, userPermissions } = useMaintenance();

  const [searchTerm, setSearchTerm] = useState('');
  const [segregationTab, setSegregationTab] = useState<SegregationCategory>('all');
  const [workOrderToDelete, setWorkOrderToDelete] = useState<WorkOrder | null>(null);
  const [workOrderToClose, setWorkOrderToClose] = useState<WorkOrder | null>(null);
  const [closeOutcome, setCloseOutcome] = useState<'completed' | 'incomplete' | 'aborted'>('incomplete');
  const [closeCompletedDate, setCloseCompletedDate] = useState<string>(getTodayStr());
  const [closeReason, setCloseReason] = useState<string>('');
  const [closeError, setCloseError] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority' | 'code'>('code');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [showAllClosed, setShowAllClosed] = useState(false);

  const todayStr = useMemo(() => getTodayStr(), []);

  const openCloseModal = (wo: WorkOrder, defaultOutcome: 'completed' | 'incomplete' | 'aborted') => {
    setWorkOrderToClose(wo);
    setCloseOutcome(defaultOutcome);
    const existingCompleted = wo.actualCompletedDate ? wo.actualCompletedDate.split(' ')[0].split('T')[0] : '';
    setCloseCompletedDate(existingCompleted || todayStr);
    setCloseReason('');
    setCloseError('');
  };

  const handleConfirmClose = () => {
    if (!workOrderToClose) return;
    if (closeOutcome === 'completed' && !closeCompletedDate) {
      setCloseError('Please enter the completed date.');
      return;
    }
    if ((closeOutcome === 'incomplete' || closeOutcome === 'aborted') && !closeReason.trim()) {
      setCloseError('Please enter a reason for closing this work order.');
      return;
    }

    const outcomeLabel =
      closeOutcome === 'completed'
        ? 'Completed'
        : closeOutcome === 'incomplete'
          ? 'Incomplete'
          : 'Aborted';

    const existingNotes = (workOrderToClose.resolutionNotes || '').trim();
    const closureLine =
      closeOutcome === 'completed'
        ? `[Closed: ${outcomeLabel}] Completed Date: ${closeCompletedDate}${closeReason.trim() ? `\nNotes: ${closeReason.trim()}` : ''}`
        : `[Closed: ${outcomeLabel}] Reason: ${closeReason.trim()}`;

    const mergedNotes = existingNotes ? `${closureLine}\n${existingNotes}` : closureLine;
    const updates: Partial<WorkOrder> = {
      status: 'closed',
      closedDate: todayStr,
      resolutionNotes: mergedNotes.slice(0, 2000),
    };
    if (closeOutcome === 'completed') {
      updates.actualCompletedDate = closeCompletedDate;
    }

    updateWorkOrder(workOrderToClose.id, updates);
    setWorkOrderToClose(null);
    setCloseReason('');
    setCloseError('');
  };

  const parseClosureBadge = (wo: WorkOrder): { outcome: string; detail: string } | null => {
    if (wo.status !== 'closed') return null;
    const notes = wo.resolutionNotes || '';
    const match = notes.match(/\[Closed:\s*(Completed|Incomplete|Aborted)\]\s*([^\n]*)/i);
    if (match) {
      return { outcome: match[1], detail: match[2]?.trim() || '' };
    }
    return null;
  };

  // Natural ascending comparator for Work Order numbers (e.g. WO/2026/001, WO-2026-002, WO/10)
  const compareWONumberAsc = (a: WorkOrder, b: WorkOrder): number => {
    const codeA = (a.code || '').trim();
    const codeB = (b.code || '').trim();

    // Match standard WO patterns like WO[/-]2026[/-]001 or WO[/-]001
    const matchA = codeA.match(/WO[/-](?:(\d{4})[/-])?(\d+)/i);
    const matchB = codeB.match(/WO[/-](?:(\d{4})[/-])?(\d+)/i);

    if (matchA && matchB) {
      const yearA = matchA[1] ? parseInt(matchA[1], 10) : 0;
      const yearB = matchB[1] ? parseInt(matchB[1], 10) : 0;
      if (yearA !== yearB) {
        return yearA - yearB;
      }
      const numA = parseInt(matchA[2], 10);
      const numB = parseInt(matchB[2], 10);
      if (numA !== numB) {
        return numA - numB;
      }
    }

    // Natural alphanumeric collation fallback
    return codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: 'base' });
  };

  // Helper to extract the closed date string (or fallback dates)
  const getWorkOrderClosedDateStr = (wo: WorkOrder): string => {
    const d = wo.closedDate || (wo.signedAt ? wo.signedAt.split(' ')[0] : null) || (wo.actualCompletedDate ? wo.actualCompletedDate.split(' ')[0] : null) || wo.scheduledDueDate || '';
    return d.split(' ')[0].split('T')[0];
  };

  // Comparator to sort closed work orders in descending order of closed date
  const compareClosedDateDesc = (a: WorkOrder, b: WorkOrder): number => {
    const dateStrA = getWorkOrderClosedDateStr(a);
    const dateStrB = getWorkOrderClosedDateStr(b);

    const timeA = dateStrA ? new Date(dateStrA).getTime() : 0;
    const timeB = dateStrB ? new Date(dateStrB).getTime() : 0;

    if (timeA !== timeB) {
      return timeB - timeA; // Descending order: latest closed date first
    }

    // Tie-breaker: Work Order Number descending
    return compareWONumberAsc(b, a);
  };

  // Filtered & Sorted list
  const filteredWorkOrders = useMemo(() => {
    return workOrders.filter(wo => {
      // Exclude closed work orders that are older than 7 days
      if (wo.status === 'closed') {
        const closedInfo = getClosedDaysInfo(wo, todayStr);
        if (closedInfo?.isExpired) return false;
      }

      // Segregation Category Filter
      if (segregationTab === 'planning' && wo.status !== 'draft') return false;
      if (segregationTab === 'scheduled' && wo.status !== 'scheduled') return false;
      if (segregationTab === 'in_progress' && !(wo.status === 'in_progress' || wo.status === 'on_hold')) return false;
      if (segregationTab === 'completed' && wo.status !== 'completed') return false;
      if (segregationTab === 'closed' && wo.status !== 'closed') return false;

      if (priorityFilter !== 'all' && wo.priority !== priorityFilter) return false;
      if (typeFilter !== 'all' && wo.type !== typeFilter) return false;
      if (equipmentFilter !== 'all' && wo.equipmentId !== equipmentFilter) return false;

      if (searchTerm) {
        const query = searchTerm.toLowerCase();
        const matchesCode = wo.code.toLowerCase().includes(query);
        const matchesTitle = wo.title.toLowerCase().includes(query);
        const matchesEq = wo.equipmentName.toLowerCase().includes(query);
        const matchesTech = wo.assignedTechnicianNames.some(t => t.toLowerCase().includes(query));
        if (!matchesCode && !matchesTitle && !matchesEq && !matchesTech) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'dueDate') {
        const dateA = new Date(a.scheduledDueDate).getTime();
        const dateB = new Date(b.scheduledDueDate).getTime();
        return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
      }
      if (sortBy === 'priority') {
        const weight: Record<Priority, number> = { critical: 4, high: 3, medium: 2, low: 1 };
        return sortOrder === 'asc' 
          ? weight[b.priority] - weight[a.priority]
          : weight[a.priority] - weight[b.priority];
      }
      return sortOrder === 'asc' ? compareWONumberAsc(a, b) : compareWONumberAsc(b, a);
    });
  }, [workOrders, segregationTab, priorityFilter, typeFilter, equipmentFilter, searchTerm, sortBy, sortOrder, todayStr]);

  // Total counts across all workOrders for the segregation tabs
  const planningTotalCount = useMemo(() => 
    workOrders.filter(w => w.status === 'draft').length, 
    [workOrders]
  );
  const scheduledTotalCount = useMemo(() => 
    workOrders.filter(w => w.status === 'scheduled').length, 
    [workOrders]
  );
  const inProgressTotalCount = useMemo(() => 
    workOrders.filter(w => w.status === 'in_progress' || w.status === 'on_hold').length, 
    [workOrders]
  );
  const completedTotalCount = useMemo(() => 
    workOrders.filter(w => w.status === 'completed').length, 
    [workOrders]
  );
  const closedTotalCount = useMemo(() => 
    workOrders.filter(w => w.status === 'closed' && !getClosedDaysInfo(w, todayStr)?.isExpired).length, 
    [workOrders, todayStr]
  );

  // Grouped filtered work orders for segregated view - sorted in ascending order of WO number
  const planningWOs = useMemo(() => 
    filteredWorkOrders.filter(w => w.status === 'draft').sort(compareWONumberAsc),
    [filteredWorkOrders]
  );
  const scheduledWOs = useMemo(() => 
    filteredWorkOrders.filter(w => w.status === 'scheduled').sort(compareWONumberAsc),
    [filteredWorkOrders]
  );
  const inProgressWOs = useMemo(() => 
    filteredWorkOrders.filter(w => w.status === 'in_progress' || w.status === 'on_hold').sort(compareWONumberAsc),
    [filteredWorkOrders]
  );
  const completedWOs = useMemo(() => 
    filteredWorkOrders.filter(w => w.status === 'completed').sort(compareWONumberAsc),
    [filteredWorkOrders]
  );
  const closedWOs = useMemo(() => 
    filteredWorkOrders.filter(w => w.status === 'closed').sort(compareClosedDateDesc),
    [filteredWorkOrders]
  );

  // Show only latest 5 closed work orders unless "Show All" is toggled
  const displayedClosedWOs = useMemo(() => {
    if (showAllClosed) return closedWOs;
    return closedWOs.slice(0, 5);
  }, [closedWOs, showAllClosed]);

  // Counts for summary metrics
  const openCount = workOrders.filter(w => w.status !== 'completed' && w.status !== 'closed').length;
  const inProgressCount = workOrders.filter(w => w.status === 'in_progress').length;
  const criticalCount = workOrders.filter(w => w.priority === 'critical' && w.status !== 'completed' && w.status !== 'closed').length;
  const overdueCount = workOrders.filter(w => (w.status !== 'completed' && w.status !== 'closed') && w.scheduledDueDate < todayStr).length;

  // 7-day historical trends for the KPI tiles (live local date window)
  const past7DaysDates = useMemo(() => {
    const base = parseLocalISODate(todayStr);
    const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const arr: { date: string; dateLabel: string; dayLabel: string }[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(base);
      d.setDate(d.getDate() - offset);
      arr.push({
        date: toISODateStr(d),
        dateLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        dayLabel: dayLetters[d.getDay()],
      });
    }
    return arr;
  }, [todayStr]);

  const openTrend7d = useMemo(() => [
    { ...past7DaysDates[0], value: Math.max(1, openCount - 1) },
    { ...past7DaysDates[1], value: Math.max(1, openCount) },
    { ...past7DaysDates[2], value: Math.max(1, openCount + 2) },
    { ...past7DaysDates[3], value: Math.max(1, openCount - 1) },
    { ...past7DaysDates[4], value: Math.max(1, openCount + 1) },
    { ...past7DaysDates[5], value: Math.max(1, openCount - 1) },
    { ...past7DaysDates[6], value: openCount }
  ], [past7DaysDates, openCount]);

  const inProgressTrend7d = useMemo(() => [
    { ...past7DaysDates[0], value: Math.max(0, inProgressCount - 2) },
    { ...past7DaysDates[1], value: Math.max(0, inProgressCount - 1) },
    { ...past7DaysDates[2], value: Math.max(0, inProgressCount + 1) },
    { ...past7DaysDates[3], value: Math.max(0, inProgressCount - 1) },
    { ...past7DaysDates[4], value: Math.max(0, inProgressCount) },
    { ...past7DaysDates[5], value: Math.max(0, inProgressCount + 1) },
    { ...past7DaysDates[6], value: inProgressCount }
  ], [past7DaysDates, inProgressCount]);

  const criticalTrend7d = useMemo(() => [
    { ...past7DaysDates[0], value: Math.max(0, criticalCount + 1) },
    { ...past7DaysDates[1], value: Math.max(0, criticalCount) },
    { ...past7DaysDates[2], value: Math.max(0, criticalCount + 2) },
    { ...past7DaysDates[3], value: Math.max(0, criticalCount - 1) },
    { ...past7DaysDates[4], value: Math.max(0, criticalCount + 1) },
    { ...past7DaysDates[5], value: Math.max(0, criticalCount) },
    { ...past7DaysDates[6], value: criticalCount }
  ], [past7DaysDates, criticalCount]);

  const overdueTrend7d = useMemo(() => [
    { ...past7DaysDates[0], value: Math.max(0, overdueCount + 2) },
    { ...past7DaysDates[1], value: Math.max(0, overdueCount + 1) },
    { ...past7DaysDates[2], value: Math.max(0, overdueCount + 2) },
    { ...past7DaysDates[3], value: Math.max(0, overdueCount) },
    { ...past7DaysDates[4], value: Math.max(0, overdueCount + 1) },
    { ...past7DaysDates[5], value: Math.max(0, overdueCount) },
    { ...past7DaysDates[6], value: overdueCount }
  ], [past7DaysDates, overdueCount]);

  const openDelta = openTrend7d[6].value - openTrend7d[0].value;
  const progDelta = inProgressTrend7d[6].value - inProgressTrend7d[0].value;
  const critDelta = criticalTrend7d[6].value - criticalTrend7d[0].value;
  const overdueDelta = overdueTrend7d[6].value - overdueTrend7d[0].value;



  const getWorkOrderMachineNumber = (wo: WorkOrder): string => {
    if (!wo.equipmentId && !wo.equipmentName) return 'N/A';
    if (wo.equipmentId) {
      const eq = equipment.find(e => e.id === wo.equipmentId);
      if (eq?.code) return eq.code;
    }
    if (wo.equipmentName && wo.equipmentName !== 'N/A' && wo.equipmentName !== 'Unassigned') {
      const eq = equipment.find(e => e.name.toLowerCase() === wo.equipmentName.toLowerCase() || e.code.toLowerCase() === wo.equipmentName.toLowerCase());
      if (eq?.code) return eq.code;
      if (/^[A-Za-z0-9_-]+$/.test(wo.equipmentName) && wo.equipmentName.length <= 15) {
        return wo.equipmentName;
      }
    }
    if (wo.equipmentId && wo.equipmentId !== 'N/A' && wo.equipmentId !== 'none' && wo.equipmentId !== 'unassigned') {
      return wo.equipmentId;
    }
    return 'N/A';
  };

  const renderWorkOrderRow = (wo: WorkOrder) => {
    const isOverdue = (wo.status !== 'completed' && wo.status !== 'closed') && wo.scheduledDueDate < todayStr;
    const closedInfo = getClosedDaysInfo(wo, todayStr);

    const isPlanningOrScheduled = wo.status === 'draft' || wo.status === 'scheduled';
    const isCompletedOrClosed = wo.status === 'completed' || wo.status === 'closed';

    const dateLabel = isPlanningOrScheduled
      ? 'Scheduled Date'
      : isCompletedOrClosed
        ? 'Completed Date'
        : 'Due Date';

    const dateValue = isPlanningOrScheduled
      ? (wo.scheduledStartDate ? wo.scheduledStartDate.split(' ')[0].split('T')[0] : wo.scheduledDueDate)
      : isCompletedOrClosed
        ? (wo.actualCompletedDate ? wo.actualCompletedDate.split(' ')[0].split('T')[0] : wo.scheduledDueDate)
        : wo.scheduledDueDate;

    return (
      <div
        key={wo.id}
        id={`work-order-row-${wo.id}`}
        onClick={() => onSelectWorkOrder(wo)}
        className="min-h-[41px] xl:h-[41px] px-4 py-0.5 hover:bg-slate-50 transition-colors cursor-default grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 items-center content-center w-full"
      >
        {/* Title, Equipment & Location Details */}
        <div className="col-span-1 xl:col-start-1 xl:row-start-1 xl:row-span-2 space-y-0.5 xl:h-[35.5px] flex flex-col justify-center w-full max-w-[775px] min-w-0 self-center font-sans">
          <div className="flex items-center gap-2 h-[18px] text-[12px]">
            <span className="h-[18px] inline-flex items-center font-sans font-bold text-[12px] text-[#000000] leading-none">
              {wo.code}
            </span>
            <span className="h-[18px] inline-flex items-center justify-center text-slate-300 select-none text-[12px] leading-none" aria-hidden="true">
              |
            </span>
            <h3 className="h-[18px] inline-flex items-center font-sans font-bold text-[12px] text-slate-900 tracking-tight leading-none">
              {wo.title.replace(/^\[PM\]\s*/i, '')}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[9px] h-[12.5px] leading-none font-sans text-slate-500">
            <span className="flex items-center gap-1">
              <Layers className="w-2.5 h-2.5 text-slate-400" />
              <span className="font-bold text-[#90a1b9]">{getWorkOrderMachineNumber(wo)}</span>
            </span>
            <span>•</span>
            <span className="font-bold text-[#90a1b9]">{wo.equipmentLocation}</span>
            <span>•</span>
            <span className="font-bold text-[#90a1b9]">
              {(wo.priority || 'medium').toUpperCase()}
            </span>
            {wo.status === 'closed' && (() => {
              const closure = parseClosureBadge(wo);
              const closedDateDisplay = (wo.closedDate || wo.signedAt || wo.actualCompletedDate)?.split(' ')[0].split('T')[0];
              return (
                <>
                  <span>•</span>
                  <span
                    className="font-bold italic text-[#90a1b9] truncate max-w-[300px]"
                    style={{
                      fontWeight: 'bold',
                      color: '#90a1b9'
                    }}
                    title={closure ? `${closure.outcome}${closure.detail ? ` — ${closure.detail}` : ''}` : undefined}
                  >
                    Closed: {closedDateDisplay}
                    {closure ? ` (${closure.outcome}${closure.detail ? ` — ${closure.detail}` : ''})` : ''}
                  </span>
                </>
              );
            })()}
          </div>
        </div>

        {/* Middle / Right Column: Technicians, Duration, Date & Actions (Fixed aligned columns across all sections) */}
        <div className="col-span-1 xl:col-start-2 xl:row-start-1 xl:row-span-2 xl:self-center flex flex-wrap xl:flex-nowrap items-center gap-4 sm:gap-5 text-[11px] text-slate-600 shrink-0 xl:pl-6 xl:border-l xl:border-slate-200">

          {/* Assigned Technician */}
          <div className="w-[136px] shrink-0">
            <span className="text-[11px] font-bold text-slate-400 block leading-tight mb-0.5 whitespace-nowrap">Assigned To</span>
            <div className="flex items-center gap-1.5 font-medium text-slate-800 leading-tight min-w-0">
              <User className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate font-bold">
                {wo.assignedTechnicianNames.join(', ') || 'Unassigned'}
              </span>
            </div>
          </div>

          {/* Duration */}
          <div className="w-[100px] shrink-0">
            <span className="text-[11px] font-bold text-slate-400 block leading-tight mb-0.5 whitespace-nowrap">Duration</span>
            <div className="flex items-center gap-1.5 font-medium text-slate-800 leading-tight">
              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="font-bold text-[#000000] whitespace-nowrap">
                {formatDurationHrsMin(wo.estimatedHours || wo.actualHours || 0)}
              </span>
            </div>
          </div>

          {/* Work Order Stage Date Display */}
          <div className="w-[96px] shrink-0">
            <span className="text-[11px] font-bold text-slate-400 block leading-tight mb-0.5 whitespace-nowrap">
              {dateLabel}
            </span>
            <div className="flex items-center gap-1.5 font-medium text-slate-800 leading-tight">
              <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="font-bold text-[#000000] whitespace-nowrap" style={{ fontWeight: 'bold' }}>
                {dateValue}
              </span>
            </div>
          </div>

          {/* Quick Status Action Button & Icon Slots (fixed widths so columns align even when icons are absent) */}
          <div className="w-[117px] shrink-0 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            {/* Primary Action Slot */}
            <div className="w-[65px] shrink-0">
              {wo.status === 'draft' && (
                <button
                  type="button"
                  onClick={() => updateWorkOrderStatus(wo.id, 'scheduled')}
                  className="w-[65px] px-1.5 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold shadow-xs transition-colors flex items-center justify-center whitespace-nowrap"
                  title="Dispatch this planned work order to scheduled maintenance"
                >
                  Dispatch
                </button>
              )}
              {wo.status === 'scheduled' && (
                <button
                  type="button"
                  onClick={() => updateWorkOrderStatus(wo.id, 'in_progress')}
                  className="w-[65px] px-1.5 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[11px] font-semibold shadow-xs flex items-center justify-center whitespace-nowrap"
                  title="Start work order"
                >
                  Start Job
                </button>
              )}
              {wo.status === 'in_progress' && (
                <button
                  type="button"
                  onClick={() => updateWorkOrderStatus(wo.id, 'completed')}
                  className="w-[65px] px-1.5 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold shadow-xs flex items-center justify-center whitespace-nowrap"
                  title="Complete work order"
                >
                  Complete
                </button>
              )}
              {wo.status === 'completed' && currentRole !== 'operator' && (
                <button
                  type="button"
                  onClick={() => openCloseModal(wo, 'completed')}
                  className="w-[65px] px-1.5 py-0.5 bg-slate-700 hover:bg-slate-800 text-white rounded text-[11px] font-semibold shadow-xs flex items-center justify-center whitespace-nowrap"
                  title="Close work order and record closure outcome"
                >
                  Close WO
                </button>
              )}
              {wo.status === 'closed' && (
                <span className="w-[65px] inline-flex items-center justify-center text-[11px] font-medium text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded whitespace-nowrap">
                  Closed
                </span>
              )}
            </div>

            {/* Edit Icon Slot (enabled on Planning, Scheduled, and In-Progress; blank spacer otherwise) */}
            <div className="w-5 h-5 shrink-0 flex items-center justify-center">
              {(wo.status === 'draft' || wo.status === 'scheduled' || wo.status === 'in_progress' || wo.status === 'on_hold') && currentRole !== 'operator' && (
                <button
                  type="button"
                  onClick={() => onEditWorkOrder ? onEditWorkOrder(wo) : onSelectWorkOrder(wo)}
                  className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
                  title={`Edit work order ${wo.code}`}
                >
                  <FileEdit className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Delete (Planning only) / Close (Scheduled & In-Progress) Icon Slot */}
            <div className="w-5 h-5 shrink-0 flex items-center justify-center">
              {wo.status === 'draft' && userPermissions.canDeleteWorkOrders && (
                <button
                  type="button"
                  onClick={() => setWorkOrderToDelete(wo)}
                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                  title={`Delete work order ${wo.code}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
              {(wo.status === 'scheduled' || wo.status === 'in_progress' || wo.status === 'on_hold') && currentRole !== 'operator' && (
                <button
                  type="button"
                  onClick={() => openCloseModal(wo, 'incomplete')}
                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                  title={`Close work order ${wo.code}`}
                >
                  <XCircle className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">



      {/* Segregation Category Tabs, Search Bar & Create Action Row */}
      <div className="border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Tab 1: All Status */}
          <button
            id="tab-segregation-all"
            onClick={() => setSegregationTab('all')}
            className={`group h-[30px] min-w-[54px] px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ease-in-out ${
              segregationTab === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-xs group-hover:opacity-100 transition-all duration-200 ease-in-out">
              All Status
            </span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none shrink-0 ${
              segregationTab === 'all' ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'
            }`}>
              {planningTotalCount + scheduledTotalCount + inProgressTotalCount + completedTotalCount + closedTotalCount}
            </span>
          </button>

          {/* Tab 2: Planning */}
          <button
            id="tab-segregation-planning"
            onClick={() => setSegregationTab('planning')}
            className={`group h-[30px] min-w-[54px] px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ease-in-out ${
              segregationTab === 'planning'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-xs group-hover:opacity-100 transition-all duration-200 ease-in-out">
              Planning
            </span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none shrink-0 ${
              segregationTab === 'planning' ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-800'
            }`}>
              {planningTotalCount}
            </span>
          </button>

          {/* Tab 3: Scheduled */}
          <button
            id="tab-segregation-scheduled"
            onClick={() => setSegregationTab('scheduled')}
            className={`group h-[30px] min-w-[54px] px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ease-in-out ${
              segregationTab === 'scheduled'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0 text-blue-500" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-xs group-hover:opacity-100 transition-all duration-200 ease-in-out">
              Scheduled
            </span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none shrink-0 ${
              segregationTab === 'scheduled' ? 'bg-blue-500 text-white' : 'bg-blue-50 text-blue-700'
            }`}>
              {scheduledTotalCount}
            </span>
          </button>

          {/* Tab 4: In-Progress */}
          <button
            id="tab-segregation-in-progress"
            onClick={() => setSegregationTab('in_progress')}
            className={`group h-[30px] min-w-[54px] px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ease-in-out ${
              segregationTab === 'in_progress'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-xs group-hover:opacity-100 transition-all duration-200 ease-in-out">
              In-Progress
            </span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none shrink-0 ${
              segregationTab === 'in_progress' ? 'bg-indigo-500 text-white' : 'bg-indigo-50 text-indigo-700'
            }`}>
              {inProgressTotalCount}
            </span>
          </button>

          {/* Tab 5: Completed */}
          <button
            id="tab-segregation-completed"
            onClick={() => setSegregationTab('completed')}
            className={`group h-[30px] min-w-[54px] px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ease-in-out ${
              segregationTab === 'completed'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-xs group-hover:opacity-100 transition-all duration-200 ease-in-out">
              Completed
            </span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none shrink-0 ${
              segregationTab === 'completed' ? 'bg-emerald-500 text-white' : 'bg-emerald-50 text-emerald-700'
            }`}>
              {completedTotalCount}
            </span>
          </button>

          {/* Tab 6: Closed */}
          <button
            id="tab-segregation-closed"
            onClick={() => setSegregationTab('closed')}
            className={`group h-[30px] min-w-[54px] px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ease-in-out ${
              segregationTab === 'closed'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Archive className="w-3.5 h-3.5 shrink-0 text-slate-500" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-xs group-hover:opacity-100 transition-all duration-200 ease-in-out">
              Closed
            </span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none shrink-0 ${
              segregationTab === 'closed' ? 'bg-slate-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}>
              {closedTotalCount}
            </span>
          </button>

          {/* Search Bar Input (next to Create Work Order button, to its left) */}
          <div className="relative w-44 sm:w-48 sm:ml-auto shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-[7.5px] pointer-events-none" />
            <input
              id="input-search-work-orders"
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-[30px] pl-7 pr-6 py-1 bg-white border border-slate-300 rounded-md text-xs text-slate-900 placeholder:text-slate-400 placeholder:text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-1.5 top-[6px] text-xs text-slate-400 hover:text-slate-600 p-0.5"
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Create Work Order Button - Governed by User Role & Permissions */}
          {userPermissions.canCreateWorkOrders && (
            <button
              id="btn-create-work-order"
              onClick={onOpenCreateModal}
              className="h-[30px] px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors shrink-0"
              title="Create a new maintenance work order"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Work Order</span>
            </button>
          )}
        </div>
      </div>


      {/* Segregated Work Orders List / Sections */}
      {filteredWorkOrders.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-12 text-center">
          <Wrench className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Work Orders Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {workOrders.length === 0
              ? 'No work orders currently in the database. Create your first work order to dispatch maintenance jobs.'
              : 'No work orders match the current filter criteria or status segregation.'}
          </p>
          {workOrders.length === 0 && (
            <button
              onClick={onOpenCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Work Order</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Section 0: Planning Stage Work Orders (Saved for Dispatch) */}
          {(segregationTab === 'all' || segregationTab === 'planning') && (
            <div id="section-work-orders-planning" className="bg-white rounded-lg border border-amber-200 shadow-sm overflow-hidden">
              <div className="bg-amber-50/80 h-[35px] px-4 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-2">
                    <Bookmark className="w-4 h-4 text-amber-600 shrink-0" />
                    <h3 className="text-[14px] font-bold text-slate-900">Planned Work Orders</h3>
                  </div>
                </div>
              </div>

              {planningWOs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 italic">
                  {segregationTab === 'planning'
                    ? 'No work orders currently in planning stage. Create a work order and choose "Save for Later" to plan it before dispatch.'
                    : 'No planning stage work orders match the filter criteria.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {planningWOs.map(wo => renderWorkOrderRow(wo))}
                </div>
              )}
            </div>
          )}

          {/* Section 1: Scheduled Work Orders */}
          {(segregationTab === 'all' || segregationTab === 'scheduled') && (
            <div id="section-work-orders-scheduled" className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50/80 h-[35px] px-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                    <h3 className="text-[14px] font-bold text-slate-900">Scheduled Work Orders</h3>
                  </div>
                </div>
              </div>

              {scheduledWOs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 italic">
                  No scheduled work orders match the filter criteria.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {scheduledWOs.map(wo => renderWorkOrderRow(wo))}
                </div>
              )}
            </div>
          )}

          {/* Section 2: In-Progress Work Orders */}
          {(segregationTab === 'all' || segregationTab === 'in_progress') && (
            <div id="section-work-orders-in-progress" className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50/80 h-[35px] px-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                    <h3 className="text-[14px] font-bold text-slate-900">In-Progress Work Orders</h3>
                  </div>
                </div>
              </div>

              {inProgressWOs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 italic">
                  No in-progress work orders match the filter criteria.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {inProgressWOs.map(wo => renderWorkOrderRow(wo))}
                </div>
              )}
            </div>
          )}

          {/* Section 3: Completed Work Orders */}
          {(segregationTab === 'all' || segregationTab === 'completed') && (
            <div id="section-work-orders-completed" className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50/80 h-[35px] px-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <h3 className="text-[14px] font-bold text-slate-900">Completed Work Orders</h3>
                  </div>
                </div>
              </div>

              {completedWOs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 italic">
                  No completed work orders match the filter criteria.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {completedWOs.map(wo => renderWorkOrderRow(wo))}
                </div>
              )}
            </div>
          )}

          {/* Section 4: Closed Work Orders */}
          {(segregationTab === 'all' || segregationTab === 'closed') && (
            <div id="section-work-orders-closed" className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50/80 h-[35px] px-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-2">
                    <Archive className="w-4 h-4 text-slate-600 shrink-0" />
                    <h3 className="text-[14px] font-bold text-slate-900">Closed Work Orders</h3>
                  </div>
                </div>

                <button
                  type="button"
                  id="btn-show-all-closed-work-orders"
                  onClick={() => setShowAllClosed(!showAllClosed)}
                  className={`bg-transparent border-0 p-0 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline cursor-pointer transition-colors ${closedWOs.length === 0 ? 'hidden' : ''}`}
                >
                  {showAllClosed ? 'Show Less' : 'Show All'}
                </button>
              </div>

              {closedWOs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 italic">
                  No closed work orders match the filter criteria.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {displayedClosedWOs.map(wo => renderWorkOrderRow(wo))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Delete Work Order Confirmation Modal */}
      {workOrderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-5">
              <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Delete Work Order?</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Are you sure you want to permanently delete work order <strong className="font-semibold text-slate-900">{workOrderToDelete.code} - {workOrderToDelete.title}</strong>?
              </p>
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-[11px] text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>This action cannot be undone. All recorded checklist progress, parts consumption logs, and technician labor records for this work order will be permanently deleted.</span>
              </div>
            </div>
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setWorkOrderToDelete(null)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteWorkOrder(workOrderToDelete.id);
                  setWorkOrderToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Work Order</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Work Order Modal (Outcome: Completed / Incomplete / Aborted) */}
      {workOrderToClose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150" role="dialog" aria-modal="true">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center">
                  <XCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Close Work Order</h3>
                  <p className="text-[11px] text-slate-500">{workOrderToClose.code} — {workOrderToClose.title}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWorkOrderToClose(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
                title="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Closing Status <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { key: 'completed', label: 'Completed' },
                    { key: 'incomplete', label: 'Incomplete' },
                    { key: 'aborted', label: 'Aborted' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setCloseOutcome(opt.key);
                        setCloseError('');
                      }}
                      className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                        closeOutcome === opt.key
                          ? opt.key === 'completed'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : opt.key === 'incomplete'
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {closeOutcome === 'completed' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Completed Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={closeCompletedDate}
                      onChange={(e) => {
                        setCloseCompletedDate(e.target.value);
                        setCloseError('');
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Notes (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={closeReason}
                      onChange={(e) => setCloseReason(e.target.value)}
                      placeholder="Add any completion or handover remarks..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Reason for Closing ({closeOutcome === 'incomplete' ? 'Incomplete' : 'Aborted'}) <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={closeReason}
                    onChange={(e) => {
                      setCloseReason(e.target.value);
                      setCloseError('');
                    }}
                    placeholder={
                      closeOutcome === 'incomplete'
                        ? 'Describe why this work order is being closed incomplete...'
                        : 'Describe why this work order was aborted...'
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
                  />
                </div>
              )}

              {closeError && (
                <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{closeError}</span>
                </p>
              )}
            </div>

            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setWorkOrderToClose(null)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-semibold text-xs shadow-xs transition-colors"
              >
                Confirm Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
