import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  CalendarRange, 
  ChevronLeft, 
  ChevronRight, 
  Filter, 
  Search, 
  Calendar, 
  Clock, 
  Layers, 
  User, 
  Wrench, 
  CalendarClock, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Play, 
  ArrowUpRight, 
  X, 
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  ExternalLink,
  ChevronUp
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { WorkOrder, PreventiveMaintenance, AMCContract } from '../../types';

const getTodayStr = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const toISODateStr = (input?: string | Date | null): string => {
  if (!input) return '';
  if (input instanceof Date) {
    if (isNaN(input.getTime())) return '';
    const y = input.getFullYear();
    const m = String(input.getMonth() + 1).padStart(2, '0');
    const day = String(input.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  const clean = String(input).trim().split(' ')[0].split('T')[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const parsed = new Date(input);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return '';
};

const parseLocalISODate = (dateStr?: string): Date => {
  const iso = toISODateStr(dateStr) || getTodayStr();
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const normalizeFreq = (raw?: string): string => {
  const val = (raw || '').trim().toLowerCase();
  if (val === '2-weekly' || val === 'biweekly') return 'bi-weekly';
  if (val === '3-monthly') return 'quarterly';
  if (val === '4-monthly' || val === '6-monthly') return 'semi-annual';
  if (val === 'yearly') return 'annually';
  return val;
};

const formatFreqLabel = (raw?: string): string => {
  const norm = normalizeFreq(raw);
  switch (norm) {
    case 'daily': return 'Daily';
    case 'weekly': return 'Weekly';
    case 'bi-weekly': return 'Bi-Weekly';
    case 'monthly': return 'Monthly';
    case 'quarterly': return 'Quarterly';
    case 'semi-annual': return 'Semi-Annual';
    case 'annually': return 'Annually';
    case 'meter_hours': return 'Meter Hours';
    default: return (raw || 'Monthly').toUpperCase();
  }
};

const projectStandardPMDates = (
  anchorDateStr: string,
  frequency: string,
  windowStartStr: string,
  windowEndStr: string
): string[] => {
  const freq = normalizeFreq(frequency);
  if (freq === 'meter_hours') {
    return anchorDateStr >= windowStartStr && anchorDateStr <= windowEndStr ? [anchorDateStr] : [];
  }

  const dates: string[] = [];
  let cursor = parseLocalISODate(anchorDateStr);
  const start = parseLocalISODate(windowStartStr);
  const end = parseLocalISODate(windowEndStr);

  // If anchor is after windowEnd, return empty
  if (cursor > end) return dates;

  let guard = 0;
  while (cursor <= end && guard < 400) {
    guard++;
    const iso = toISODateStr(cursor);
    if (cursor >= start && cursor <= end) {
      dates.push(iso);
    }

    const next = new Date(cursor);
    if (freq === 'daily') next.setDate(next.getDate() + 1);
    else if (freq === 'weekly') next.setDate(next.getDate() + 7);
    else if (freq === 'bi-weekly') next.setDate(next.getDate() + 14);
    else if (freq === 'monthly') next.setMonth(next.getMonth() + 1);
    else if (freq === 'quarterly') next.setMonth(next.getMonth() + 3);
    else if (freq === 'semi-annual') next.setMonth(next.getMonth() + 6);
    else if (freq === 'annually') next.setFullYear(next.getFullYear() + 1);
    else next.setMonth(next.getMonth() + 1);

    if (next.getTime() <= cursor.getTime()) break;
    cursor = next;
  }

  return dates;
};

export type GanttRangePreset = 'weekly' | '2-weekly' | 'monthly' | 'annually' | 'custom';
export type GanttGroupBy = 'equipment' | 'status' | 'technician' | 'none';
export type GanttMainTab = 'misc' | 'pm';

interface GanttItem {
  id: string;
  type: 'work_order' | 'pm_schedule' | 'amc_visit';
  code: string;
  title: string;
  equipmentName: string;
  equipmentId?: string;
  technicianName: string;
  status: string;
  priority?: string;
  startDateStr: string;
  endDateStr: string;
  startTime: number;
  endTime: number;
  progress: number;
  frequency?: string;
  estimatedHours?: number;
  workOrderRef?: WorkOrder;
  pmRef?: PreventiveMaintenance;
  amcRef?: AMCContract;
}

interface MaintenancePlanGanttProps {
  onSelectWorkOrder?: (wo: WorkOrder) => void;
  onNavigateToPM?: () => void;
  initialTab?: GanttMainTab;
}

// Normalizes PM code to standard PM/W01/001 format
const formatPMDisplayCode = (rawCode?: string): string => {
  if (!rawCode) return 'PM/W01/001';
  if (/^PM\/W\d+\/\d+/i.test(rawCode)) return rawCode;
  const match = rawCode.match(/PM(?:\d+)?\/(\d+)/i) || rawCode.match(/(\d+)$/);
  if (match) {
    return `PM/W01/${match[1].padStart(3, '0')}`;
  }
  return rawCode;
};

// Check if a work order is PM related
const isPreventiveWorkOrder = (wo: WorkOrder): boolean => {
  if (wo.pmScheduleId) return true;
  if (wo.type === 'preventive') return true;
  if (wo.code && (wo.code.startsWith('PM/') || wo.code.startsWith('PM-') || wo.code.startsWith('WO/PM'))) return true;
  return false;
};

export const MaintenancePlanGantt: React.FC<MaintenancePlanGanttProps> = ({
  onSelectWorkOrder,
  onNavigateToPM,
  initialTab = 'misc'
}) => {
  const { 
    workOrders, 
    pmSchedules, 
    amcContracts, 
    equipment, 
    triggerPMWorkOrder,
    currentRole 
  } = useMaintenance();

  // Two Main Gantt Tabs
  // 1: Miscellaneous Work Orders (WO/2026/001 format)
  // 2: Preventive Maintenance Work Orders (PM/W01/001 format)
  const [activeMainTab, setActiveMainTab] = useState<GanttMainTab>(initialTab);

  // Reference "Today" as local midnight date (avoid UTC shift)
  const todayStr = useMemo(() => getTodayStr(), []);
  const today = useMemo(() => parseLocalISODate(todayStr), [todayStr]);

  // Range preset & custom dates
  const [rangePreset, setRangePreset] = useState<GanttRangePreset>('monthly');
  const [baseDate, setBaseDate] = useState<Date>(() => {
    const d = parseLocalISODate(getTodayStr());
    d.setDate(d.getDate() - 5);
    return d;
  });

  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = parseLocalISODate(getTodayStr());
    d.setDate(d.getDate() - 7);
    return toISODateStr(d);
  });

  const [customEndDate, setCustomEndDate] = useState<string>(() => {
    const d = parseLocalISODate(getTodayStr());
    d.setDate(d.getDate() + 23);
    return toISODateStr(d);
  });

  // Grouping & Filters
  const [groupBy, setGroupBy] = useState<GanttGroupBy>('equipment');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<GanttItem | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [justTriggeredId, setJustTriggeredId] = useState<string | null>(null);

  // Scroll synchronization
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const headerScrollRef = useRef<HTMLDivElement>(null);

  // Compute exact Start and End dates for the active range
  const { rangeStart, rangeEnd, totalDays } = useMemo(() => {
    let start: Date;
    let end: Date;

    if (rangePreset === 'weekly') {
      start = new Date(baseDate);
      end = new Date(baseDate);
      end.setDate(start.getDate() + 6);
    } else if (rangePreset === '2-weekly') {
      start = new Date(baseDate);
      end = new Date(baseDate);
      end.setDate(start.getDate() + 13);
    } else if (rangePreset === 'monthly') {
      start = new Date(baseDate);
      end = new Date(baseDate);
      end.setDate(start.getDate() + 29);
    } else if (rangePreset === 'annually') {
      start = new Date(baseDate.getFullYear(), 0, 1);
      end = new Date(baseDate.getFullYear(), 11, 31);
    } else {
      // custom
      start = parseLocalISODate(customStartDate || todayStr);
      end = parseLocalISODate(customEndDate || todayStr);
      if (end < start) {
        end = new Date(start);
        end.setDate(start.getDate() + 14);
      }
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    const diffMs = end.getTime() - start.getTime();
    const days = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));

    return {
      rangeStart: start,
      rangeEnd: end,
      totalDays: days
    };
  }, [rangePreset, baseDate, customStartDate, customEndDate, todayStr]);

  // Handle Preset change
  const handleSelectPreset = (preset: GanttRangePreset) => {
    setRangePreset(preset);
    if (preset === 'weekly') {
      const d = new Date(today);
      d.setDate(d.getDate() - 2);
      setBaseDate(d);
    } else if (preset === '2-weekly') {
      const d = new Date(today);
      d.setDate(d.getDate() - 3);
      setBaseDate(d);
    } else if (preset === 'monthly') {
      const d = new Date(today);
      d.setDate(d.getDate() - 5);
      setBaseDate(d);
    } else if (preset === 'annually') {
      const d = new Date(today.getFullYear(), 0, 1);
      setBaseDate(d);
    }
  };

  // Step window backward / forward
  const handleStepWindow = (direction: 'prev' | 'next') => {
    const factor = direction === 'prev' ? -1 : 1;
    if (rangePreset === 'weekly') {
      const next = new Date(baseDate);
      next.setDate(next.getDate() + factor * 7);
      setBaseDate(next);
    } else if (rangePreset === '2-weekly') {
      const next = new Date(baseDate);
      next.setDate(next.getDate() + factor * 14);
      setBaseDate(next);
    } else if (rangePreset === 'monthly') {
      const next = new Date(baseDate);
      next.setDate(next.getDate() + factor * 30);
      setBaseDate(next);
    } else if (rangePreset === 'annually') {
      const next = new Date(baseDate);
      next.setFullYear(next.getFullYear() + factor);
      setBaseDate(next);
    } else {
      // Shift custom by span
      const startD = parseLocalISODate(customStartDate);
      const endD = parseLocalISODate(customEndDate);
      const spanDays = Math.max(1, Math.round((endD.getTime() - startD.getTime()) / (1000 * 60 * 60 * 24)));
      startD.setDate(startD.getDate() + factor * spanDays);
      endD.setDate(endD.getDate() + factor * spanDays);
      setCustomStartDate(toISODateStr(startD));
      setCustomEndDate(toISODateStr(endD));
    }
  };

  const handleJumpToToday = () => {
    if (rangePreset === 'annually') {
      const d = new Date(today.getFullYear(), 0, 1);
      setBaseDate(d);
    } else {
      const d = new Date(today);
      d.setDate(d.getDate() - 3);
      setBaseDate(d);
    }
  };

  // Pre-filter work orders into Miscellaneous vs PM
  const miscWorkOrders = useMemo(() => {
    return workOrders.filter(wo => !isPreventiveWorkOrder(wo));
  }, [workOrders]);

  const pmWorkOrders = useMemo(() => {
    return workOrders.filter(wo => isPreventiveWorkOrder(wo));
  }, [workOrders]);

  // Compile Tab 1: Miscellaneous Work Orders (WO/2026/001 format)
  const miscGanttItems = useMemo<GanttItem[]>(() => {
    const items: GanttItem[] = [];

    miscWorkOrders.forEach(wo => {
      const startStr = toISODateStr(wo.scheduledStartDate) || toISODateStr(wo.createdDate) || todayStr;
      let endStr = toISODateStr(wo.actualCompletedDate) || toISODateStr(wo.scheduledDueDate) || startStr;
      if (endStr < startStr) endStr = startStr;

      const sDate = parseLocalISODate(startStr);
      const eDate = parseLocalISODate(endStr);
      eDate.setHours(23, 59, 59, 999);

      let progress = 0;
      if (wo.status === 'completed' || wo.status === 'closed') {
        progress = 100;
      } else if (wo.checklist && wo.checklist.length > 0) {
        const done = wo.checklist.filter(c => c.completed).length;
        progress = Math.round((done / wo.checklist.length) * 100);
      } else if (wo.status === 'in_progress') {
        progress = 50;
      }

      items.push({
        id: `wo-${wo.id}`,
        type: 'work_order',
        code: wo.code, // format e.g. WO/2026/001
        title: wo.title,
        equipmentName: wo.equipmentName || 'Facility Asset',
        equipmentId: wo.equipmentId,
        technicianName: wo.assignedTechnicianNames?.join(', ') || 'Unassigned',
        status: wo.status,
        priority: wo.priority,
        startDateStr: startStr,
        endDateStr: endStr,
        startTime: sDate.getTime(),
        endTime: eDate.getTime(),
        progress,
        estimatedHours: wo.estimatedHours || wo.actualHours || 4,
        workOrderRef: wo
      });
    });

    return items;
  }, [miscWorkOrders, todayStr]);

  // Compile Tab 2: Preventive Maintenance Work Orders (PM/W01/001 format + PM routines + AMC)
  const pmGanttItems = useMemo<GanttItem[]>(() => {
    const items: GanttItem[] = [];
    const windowStart = rangeStart.getTime();
    const windowEnd = rangeEnd.getTime();
    const windowStartStr = toISODateStr(rangeStart);
    const windowEndStr = toISODateStr(rangeEnd);

    // 1. PM Work Orders that have already been created/triggered
    pmWorkOrders.forEach(wo => {
      const startStr = toISODateStr(wo.scheduledStartDate) || toISODateStr(wo.createdDate) || todayStr;
      let endStr = toISODateStr(wo.actualCompletedDate) || toISODateStr(wo.scheduledDueDate) || startStr;
      if (endStr < startStr) endStr = startStr;

      const sDate = parseLocalISODate(startStr);
      const eDate = parseLocalISODate(endStr);
      eDate.setHours(23, 59, 59, 999);

      let progress = 0;
      if (wo.status === 'completed' || wo.status === 'closed') {
        progress = 100;
      } else if (wo.checklist && wo.checklist.length > 0) {
        const done = wo.checklist.filter(c => c.completed).length;
        progress = Math.round((done / wo.checklist.length) * 100);
      } else if (wo.status === 'in_progress') {
        progress = 50;
      }

      items.push({
        id: `wo-pm-${wo.id}`,
        type: 'work_order',
        code: formatPMDisplayCode(wo.code),
        title: wo.title.replace(/^\[PM\]\s*/i, ''),
        equipmentName: wo.equipmentName || 'Facility Asset',
        equipmentId: wo.equipmentId,
        technicianName: wo.assignedTechnicianNames?.join(', ') || 'Unassigned',
        status: wo.status,
        priority: wo.priority,
        startDateStr: startStr,
        endDateStr: endStr,
        startTime: sDate.getTime(),
        endTime: eDate.getTime(),
        progress,
        estimatedHours: wo.estimatedHours || wo.actualHours || 3,
        workOrderRef: wo
      });
    });

    // 2. Projected PM recurring schedule intervals
    pmSchedules.forEach(pm => {
      const anchorDateStr = toISODateStr(pm.nextDueDate) || todayStr;
      const pmFormattedCode = formatPMDisplayCode(pm.code);
      const projectedDates = projectStandardPMDates(
        anchorDateStr,
        pm.frequency,
        windowStartStr,
        windowEndStr
      );

      const durationHours = pm.estimatedDurationHours || 3;
      const durationDays = durationHours > 8 ? Math.ceil(durationHours / 8) : 1;

      projectedDates.forEach((occDateStr, occIndex) => {
        const sTime = parseLocalISODate(occDateStr);
        const endOccDate = new Date(sTime);
        endOccDate.setDate(endOccDate.getDate() + Math.max(0, durationDays - 1));
        const endOccDateStr = toISODateStr(endOccDate);
        endOccDate.setHours(23, 59, 59, 999);

        if (endOccDate.getTime() >= windowStart && sTime.getTime() <= windowEnd) {
          items.push({
            id: `pm-sch-${pm.id}-${occDateStr}-${occIndex}`,
            type: 'pm_schedule',
            code: pmFormattedCode,
            title: `${pm.title} (${formatFreqLabel(pm.frequency)})`,
            equipmentName: pm.equipmentNames?.join(', ') || pm.equipmentName || 'Primary Asset',
            equipmentId: pm.equipmentId || pm.equipmentIds?.[0],
            technicianName: pm.assignedTechnicianName || 'Lead Tech',
            status: pm.active ? 'active_pm' : 'paused_pm',
            startDateStr: occDateStr,
            endDateStr: endOccDateStr,
            startTime: sTime.getTime(),
            endTime: endOccDate.getTime(),
            progress: pm.active ? 100 : 0,
            frequency: pm.frequency,
            estimatedHours: Number(durationHours.toFixed(1)),
            pmRef: pm
          });
        }
      });
    });

    // 3. AMC Contracts Servicing visits
    amcContracts.forEach(amc => {
      if (amc.nextVisitDate) {
        const visitIso = toISODateStr(amc.nextVisitDate);
        const vStart = parseLocalISODate(visitIso);
        const vEnd = parseLocalISODate(visitIso);
        vEnd.setHours(23, 59, 59, 999);

        if (vEnd.getTime() >= windowStart && vStart.getTime() <= windowEnd) {
          items.push({
            id: `amc-${amc.id}`,
            type: 'amc_visit',
            code: amc.contractNumber,
            title: `${amc.title} - AMC Servicing`,
            equipmentName: amc.coveredEquipmentNames?.join(', ') || 'Covered Assets',
            technicianName: `${amc.vendorName} (${amc.contactPerson})`,
            status: amc.status,
            startDateStr: visitIso,
            endDateStr: visitIso,
            startTime: vStart.getTime(),
            endTime: vEnd.getTime(),
            progress: Math.round((amc.completedVisits / (amc.scheduledVisitsPerYear || 1)) * 100),
            amcRef: amc
          });
        }
      }
    });

    return items;
  }, [pmWorkOrders, pmSchedules, amcContracts, rangeStart, rangeEnd, todayStr]);

  // Active items based on selected Main Tab
  const activeTabItems = useMemo(() => {
    return activeMainTab === 'misc' ? miscGanttItems : pmGanttItems;
  }, [activeMainTab, miscGanttItems, pmGanttItems]);

  // Filter items by search, status, and equipment
  const filteredGanttItems = useMemo(() => {
    return activeTabItems.filter(item => {
      // Status filter
      if (statusFilter !== 'all') {
        if (statusFilter === 'open' && (item.status === 'completed' || item.status === 'closed')) return false;
        if (statusFilter === 'in_progress' && item.status !== 'in_progress') return false;
        if (statusFilter === 'completed' && item.status !== 'completed' && item.status !== 'closed') return false;
      }

      // Equipment filter
      if (equipmentFilter !== 'all') {
        const match = item.equipmentId === equipmentFilter || 
          item.equipmentName.toLowerCase().includes(equipmentFilter.toLowerCase());
        if (!match) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mCode = item.code.toLowerCase().includes(q);
        const mTitle = item.title.toLowerCase().includes(q);
        const mEq = item.equipmentName.toLowerCase().includes(q);
        const mTech = item.technicianName.toLowerCase().includes(q);
        if (!mCode && !mTitle && !mEq && !mTech) return false;
      }

      return true;
    });
  }, [activeTabItems, statusFilter, equipmentFilter, searchQuery]);

  // Group items
  const groupedItems = useMemo(() => {
    if (groupBy === 'none') {
      return [{ key: 'all', title: 'All Scheduled Work Orders', items: filteredGanttItems }];
    }

    const groupsMap: Record<string, { key: string; title: string; items: GanttItem[] }> = {};

    filteredGanttItems.forEach(item => {
      let groupKey = 'Other';
      let groupTitle = 'Other Items';

      if (groupBy === 'equipment') {
        groupKey = item.equipmentName || 'Unassigned Equipment';
        groupTitle = item.equipmentName || 'Unassigned Machinery';
      } else if (groupBy === 'status') {
        if (item.status === 'in_progress') {
          groupKey = 'in_progress';
          groupTitle = 'In Progress';
        } else if (item.status === 'completed' || item.status === 'closed') {
          groupKey = 'completed';
          groupTitle = 'Completed / Closed';
        } else if (item.status === 'active_pm') {
          groupKey = 'active_pm';
          groupTitle = 'Active PM Routine';
        } else {
          groupKey = 'scheduled';
          groupTitle = 'Scheduled / Pending';
        }
      } else if (groupBy === 'technician') {
        groupKey = item.technicianName || 'Unassigned Technician';
        groupTitle = item.technicianName || 'Unassigned Staff';
      }

      if (!groupsMap[groupKey]) {
        groupsMap[groupKey] = { key: groupKey, title: groupTitle, items: [] };
      }
      groupsMap[groupKey].items.push(item);
    });

    return Object.values(groupsMap).sort((a, b) => a.title.localeCompare(b.title));
  }, [filteredGanttItems, groupBy]);

  // Column Days Generation
  const timelineColumns = useMemo(() => {
    const cols: { date: Date; dateStr: string; dayLabel: string; dayNum: number; isWeekend: boolean; isToday: boolean }[] = [];
    const curr = new Date(rangeStart);

    while (curr <= rangeEnd) {
      const dStr = toISODateStr(curr);
      const dayOfWeek = curr.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isToday = dStr === todayStr;

      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

      cols.push({
        date: new Date(curr),
        dateStr: dStr,
        dayLabel: dayNames[dayOfWeek],
        dayNum: curr.getDate(),
        isWeekend,
        isToday
      });

      curr.setDate(curr.getDate() + 1);
    }

    return cols;
  }, [rangeStart, rangeEnd, todayStr]);

  // Month Super-Headers
  const superHeaders = useMemo(() => {
    if (timelineColumns.length === 0) return [];
    const headers: { label: string; span: number }[] = [];

    let currMonth = '';
    let currSpan = 0;

    timelineColumns.forEach(col => {
      const monthLabel = col.date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      if (monthLabel !== currMonth) {
        if (currMonth) {
          headers.push({ label: currMonth, span: currSpan });
        }
        currMonth = monthLabel;
        currSpan = 1;
      } else {
        currSpan++;
      }
    });

    if (currSpan > 0) {
      headers.push({ label: currMonth, span: currSpan });
    }

    return headers;
  }, [timelineColumns]);

  // Day Column Width calculation
  const dayColWidth = useMemo(() => {
    if (rangePreset === 'weekly') return 120;
    if (rangePreset === '2-weekly') return 76;
    if (rangePreset === 'monthly') return 48;
    if (rangePreset === 'annually') return 18;
    if (totalDays <= 14) return 80;
    if (totalDays <= 31) return 46;
    if (totalDays <= 90) return 28;
    return 18;
  }, [rangePreset, totalDays]);

  const totalTimelineWidth = timelineColumns.length * dayColWidth;

  const toggleGroup = (key: string) => {
    setCollapsedGroups(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTriggerPM = (pmId: string) => {
    const newWO = triggerPMWorkOrder(pmId);
    if (newWO) {
      setJustTriggeredId(pmId);
      setTimeout(() => setJustTriggeredId(null), 3000);
      if (onSelectWorkOrder) {
        onSelectWorkOrder(newWO);
      }
    }
  };

  const handleTimelineScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (headerScrollRef.current) {
      headerScrollRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
  };

  useEffect(() => {
    const todayIndex = timelineColumns.findIndex(c => c.isToday);
    if (todayIndex >= 0 && timelineScrollRef.current) {
      const targetScroll = Math.max(0, todayIndex * dayColWidth - 200);
      timelineScrollRef.current.scrollLeft = targetScroll;
    }
  }, [rangePreset, dayColWidth]);

  const calculateBarStyle = (item: GanttItem) => {
    const rangeStartTime = rangeStart.getTime();
    const rangeEndTime = rangeEnd.getTime();
    const totalDuration = rangeEndTime - rangeStartTime;

    const clampedStart = Math.max(rangeStartTime, item.startTime);
    const clampedEnd = Math.min(rangeEndTime, item.endTime);

    if (clampedEnd < rangeStartTime || clampedStart > rangeEndTime) {
      return { display: 'none' };
    }

    const leftPercent = ((clampedStart - rangeStartTime) / totalDuration) * 100;
    const widthPercent = Math.max(0.8, ((clampedEnd - clampedStart) / totalDuration) * 100);

    return {
      left: `${leftPercent}%`,
      width: `${widthPercent}%`
    };
  };

  const getItemColorClasses = (item: GanttItem) => {
    if (item.type === 'work_order') {
      if (activeMainTab === 'pm') {
        return 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-xs';
      }
      if (item.status === 'in_progress') {
        return 'bg-blue-600 hover:bg-blue-700 text-white border-blue-700 shadow-xs ring-1 ring-blue-400';
      }
      if (item.status === 'completed' || item.status === 'closed') {
        return 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-xs';
      }
      if (item.priority === 'critical') {
        return 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 shadow-xs';
      }
      if (item.priority === 'high') {
        return 'bg-amber-600 hover:bg-amber-700 text-white border-amber-700 shadow-xs';
      }
      return 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-xs';
    }

    if (item.type === 'pm_schedule') {
      if (item.status === 'paused_pm') {
        return 'bg-slate-400 hover:bg-slate-500 text-white border-slate-500 opacity-70';
      }
      return 'bg-teal-600 hover:bg-teal-700 text-white border-teal-700 shadow-xs';
    }

    return 'bg-purple-600 hover:bg-purple-700 text-white border-purple-700 shadow-xs';
  };

  return (
    <div className="space-y-4">
      {/* Primary Category Tabs: Miscellaneous vs Preventive Maintenance */}
      <div className="flex border-b border-slate-200 gap-6 bg-white px-5 pt-3 rounded-t-xl border-t border-x border-slate-200 shadow-2xs">
        <button
          id="tab-gantt-misc-wo"
          type="button"
          onClick={() => setActiveMainTab('misc')}
          className={`pb-3 text-sm font-bold flex items-center gap-2.5 border-b-2 transition-colors cursor-pointer ${
            activeMainTab === 'misc'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Wrench className="w-4 h-4 text-blue-600" />
          <span>Miscellaneous Work Orders</span>
          <span className="font-mono text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
            WO/2026/001
          </span>
          <span className="text-xs font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-800 leading-none">
            {miscGanttItems.length}
          </span>
        </button>

        <button
          id="tab-gantt-pm-wo"
          type="button"
          onClick={() => setActiveMainTab('pm')}
          className={`pb-3 text-sm font-bold flex items-center gap-2.5 border-b-2 transition-colors cursor-pointer ${
            activeMainTab === 'pm'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <CalendarClock className="w-4 h-4 text-emerald-600" />
          <span>Preventive Maintenance Work Orders</span>
          <span className="font-mono text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
            PM/W01/001
          </span>
          <span className="text-xs font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 leading-none">
            {pmGanttItems.length}
          </span>
        </button>
      </div>

      {/* Timeline Range & Navigation Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-b-xl border border-slate-200 shadow-xs -mt-4">
        {/* Left: View Identifier & Range Presets */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider text-slate-500">
            <CalendarRange className="w-4 h-4 text-slate-600" />
            <span>Timeline Horizon:</span>
          </div>

          {/* Time Range Presets */}
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg text-xs font-semibold">
            <button
              id="gantt-range-weekly"
              onClick={() => handleSelectPreset('weekly')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                rangePreset === 'weekly' 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly
            </button>
            <button
              id="gantt-range-2-weekly"
              onClick={() => handleSelectPreset('2-weekly')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                rangePreset === '2-weekly' 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2-Weekly
            </button>
            <button
              id="gantt-range-monthly"
              onClick={() => handleSelectPreset('monthly')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                rangePreset === 'monthly' 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
            <button
              id="gantt-range-annually"
              onClick={() => handleSelectPreset('annually')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                rangePreset === 'annually' 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annually
            </button>
            <button
              id="gantt-range-custom"
              onClick={() => setRangePreset('custom')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                rangePreset === 'custom' 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom Dates
            </button>
          </div>
        </div>

        {/* Center / Right: Navigation & Custom Date Pickers */}
        <div className="flex flex-wrap items-center gap-2.5">
          {rangePreset === 'custom' ? (
            <div className="flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <span className="text-slate-500 font-semibold">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-transparent text-slate-900 font-semibold focus:outline-none"
              />
              <span className="text-slate-400">→</span>
              <span className="text-slate-500 font-semibold">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-transparent text-slate-900 font-semibold focus:outline-none"
              />
            </div>
          ) : (
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => handleStepWindow('prev')}
                className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition-colors"
                title="Previous Period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleJumpToToday}
                className="px-2.5 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handleStepWindow('next')}
                className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition-colors"
                title="Next Period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Group By Selector */}
          <div className="flex items-center gap-1.5 text-xs font-medium">
            <span className="text-slate-500 hidden sm:inline">Group:</span>
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as GanttGroupBy)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="equipment">By Equipment Asset</option>
              <option value="status">By Status</option>
              <option value="technician">By Assigned Technician</option>
              <option value="none">Flat List</option>
            </select>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Left: Search & Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-xs min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={activeMainTab === 'misc' ? "Search WO/2026/001 or asset..." : "Search PM/W01/001 or asset..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open / Scheduled</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed / Closed</option>
          </select>

          {/* Equipment Filter */}
          {equipment.length > 0 && (
            <select
              value={equipmentFilter}
              onChange={(e) => setEquipmentFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:bg-white focus:outline-none max-w-[160px] truncate"
            >
              <option value="all">All Equipment</option>
              {equipment.map(eq => (
                <option key={eq.id} value={eq.id}>
                  {eq.code} - {eq.name}
                </option>
              ))}
            </select>
          )}

          {(searchQuery || statusFilter !== 'all' || equipmentFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setEquipmentFilter('all');
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 underline font-medium"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Right: Legend & Active View Hint */}
        <div className="flex items-center gap-4 text-xs font-medium text-slate-600 flex-wrap">
          {activeMainTab === 'misc' ? (
            <>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-600" />
                <span>WO (In-Prog)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-indigo-600" />
                <span>WO (Scheduled)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600" />
                <span>Completed</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-600" />
                <span>Critical Priority</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600" />
                <span>PM Work Order (Active)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-teal-600" />
                <span>PM Routine Schedule</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-purple-600" />
                <span>AMC Servicing Visit</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Gantt Canvas Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        {/* Synchronized Header Row */}
        <div className="flex border-b border-slate-200 bg-slate-50">
          {/* Left Fixed Header: Task / Asset Details */}
          <div className="w-[280px] sm:w-[320px] shrink-0 px-4 py-2.5 font-bold text-xs text-slate-700 border-r border-slate-200 flex items-center justify-between">
            <span>
              {activeMainTab === 'misc' ? 'Miscellaneous Work Order' : 'Preventive Maintenance Item'}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">{filteredGanttItems.length} listed</span>
          </div>

          {/* Right Scrollable Header: Days and Super-Months */}
          <div 
            ref={headerScrollRef}
            className="flex-1 overflow-x-hidden"
          >
            <div style={{ width: `${totalTimelineWidth}px` }} className="flex flex-col">
              {/* Super-Header: Months */}
              <div className="flex border-b border-slate-200 text-[11px] font-bold text-slate-600 bg-slate-100/70">
                {superHeaders.map((sh, idx) => (
                  <div
                    key={idx}
                    style={{ width: `${sh.span * dayColWidth}px` }}
                    className="px-2 py-1 truncate border-r border-slate-200 text-center tracking-wide uppercase"
                  >
                    {sh.label}
                  </div>
                ))}
              </div>

              {/* Days Header */}
              <div className="flex text-center text-xs">
                {timelineColumns.map((col, idx) => (
                  <div
                    key={idx}
                    style={{ width: `${dayColWidth}px` }}
                    title={col.dateStr}
                    className={`py-1.5 border-r border-slate-200 shrink-0 flex flex-col items-center justify-center ${
                      col.isToday 
                        ? 'bg-emerald-50 text-emerald-800 font-bold ring-1 ring-emerald-400 inset-0' 
                        : col.isWeekend 
                          ? 'bg-slate-100/50 text-slate-400 font-medium' 
                          : 'text-slate-600 font-medium'
                    }`}
                  >
                    <span className="text-[9px] uppercase tracking-wider block leading-tight">
                      {col.dayLabel}
                    </span>
                    <span className={`text-[12px] leading-tight ${col.isToday ? 'font-bold text-emerald-700' : ''}`}>
                      {col.dayNum}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Gantt Body: Rows and Timeline Canvas */}
        <div 
          ref={timelineScrollRef}
          onScroll={handleTimelineScroll}
          className="overflow-x-auto overflow-y-auto max-h-[640px] flex relative scrollbar-thin scrollbar-thumb-slate-300"
        >
          {filteredGanttItems.length === 0 ? (
            <div className="p-16 text-center w-full">
              <CalendarRange className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">
                {activeMainTab === 'misc' 
                  ? 'No Miscellaneous Work Orders Found in this Horizon'
                  : 'No Preventive Maintenance Work Orders in this Horizon'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                {activeMainTab === 'misc' 
                  ? 'No work orders matching format WO/2026/001 exist in the selected time range. Try adjusting dates or resetting filters.'
                  : 'No PM work orders (PM/W01/001 format) or scheduled routines overlap with the selected range.'}
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  onClick={() => handleSelectPreset('annually')}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  View Full Year Plan
                </button>
              </div>
            </div>
          ) : (
            <div className="flex w-full min-w-max">
              {/* Left Fixed Column: Group Headers & Item Info */}
              <div className="w-[280px] sm:w-[320px] shrink-0 border-r border-slate-200 bg-white select-none divide-y divide-slate-100">
                {groupedItems.map(group => {
                  const isCollapsed = collapsedGroups[group.key];
                  return (
                    <div key={group.key} className="flex flex-col">
                      {/* Group Row */}
                      {groupBy !== 'none' && (
                        <div 
                          onClick={() => toggleGroup(group.key)}
                          className="h-[36px] bg-slate-50 hover:bg-slate-100 px-3 flex items-center justify-between cursor-pointer border-b border-slate-200 transition-colors"
                        >
                          <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800 truncate">
                            {isCollapsed ? (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                            ) : (
                              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            <span className="truncate">{group.title}</span>
                          </div>
                          <span className="text-[10px] font-semibold text-slate-400 px-1.5 py-0.5 rounded bg-white border border-slate-200">
                            {group.items.length}
                          </span>
                        </div>
                      )}

                      {/* Items in Group */}
                      {!isCollapsed && group.items.map(item => (
                        <div
                          key={item.id}
                          onClick={() => setSelectedItem(item)}
                          className={`h-[38px] px-3 flex items-center justify-between hover:bg-slate-50 cursor-pointer border-b border-slate-100 transition-colors ${
                            selectedItem?.id === item.id ? (activeMainTab === 'misc' ? 'bg-blue-50/70' : 'bg-emerald-50/70') : ''
                          }`}
                        >
                          <div className="min-w-0 pr-2 flex-1 flex items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-slate-900 shrink-0">
                              {item.code}
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="text-xs font-semibold text-slate-800 truncate">
                              {item.title}
                            </span>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>

              {/* Right Canvas: Timeline Grid & Bars */}
              <div 
                style={{ width: `${totalTimelineWidth}px` }} 
                className="relative bg-white flex flex-col select-none divide-y divide-slate-100"
              >
                {/* Background Grid Lines & Weekend / Today Columns */}
                <div className="absolute inset-0 flex pointer-events-none z-0">
                  {timelineColumns.map((col, idx) => (
                    <div
                      key={idx}
                      style={{ width: `${dayColWidth}px` }}
                      className={`h-full border-r border-slate-100 ${
                        col.isToday 
                          ? 'bg-emerald-500/10 border-r-2 border-emerald-500' 
                          : col.isWeekend 
                            ? 'bg-slate-50/70' 
                            : ''
                      }`}
                    />
                  ))}
                </div>

                {/* Bars Rendered Row by Row */}
                <div className="relative z-10 w-full">
                  {groupedItems.map(group => {
                    const isCollapsed = collapsedGroups[group.key];
                    return (
                      <div key={group.key} className="flex flex-col">
                        {/* Group Spacer Row */}
                        {groupBy !== 'none' && (
                          <div className="h-[36px] bg-slate-50/50 border-b border-slate-200" />
                        )}

                        {/* Items Rows */}
                        {!isCollapsed && group.items.map(item => {
                          const barStyle = calculateBarStyle(item);
                          const isSelected = selectedItem?.id === item.id;
                          const colorClasses = getItemColorClasses(item);

                          return (
                            <div
                              key={item.id}
                              className="h-[38px] relative flex items-center border-b border-slate-100"
                            >
                              <div
                                style={barStyle}
                                onClick={() => setSelectedItem(item)}
                                className={`absolute h-[24px] rounded-md px-2 flex items-center justify-between text-xs font-semibold cursor-pointer transition-all duration-150 border ${colorClasses} ${
                                  isSelected ? 'ring-2 ring-slate-900 ring-offset-1 z-20' : 'hover:scale-[1.01] z-10'
                                }`}
                                title={`${item.code}: ${item.title} (${item.startDateStr} → ${item.endDateStr})`}
                              >
                                {item.progress > 0 && item.type === 'work_order' ? (
                                  <span className="text-[10px] font-bold bg-white/20 px-1 rounded ml-auto">
                                    {item.progress}%
                                  </span>
                                ) : (
                                  <span className="w-full" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selected Item Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div 
            className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white ${
                  selectedItem.type === 'work_order' ? (activeMainTab === 'misc' ? 'bg-blue-600' : 'bg-emerald-600') :
                  selectedItem.type === 'pm_schedule' ? 'bg-teal-600' : 'bg-purple-600'
                }`}>
                  {selectedItem.type === 'work_order' && <Wrench className="w-4 h-4" />}
                  {selectedItem.type === 'pm_schedule' && <CalendarClock className="w-4 h-4" />}
                  {selectedItem.type === 'amc_visit' && <ShieldCheck className="w-4 h-4" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {selectedItem.code}
                    </span>
                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                      {selectedItem.type.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 leading-snug">
                    {selectedItem.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs">
              {/* Asset & Tech Grid */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px]">Machine / Asset</span>
                  <span className="font-bold text-slate-800 text-xs mt-0.5 block truncate">
                    {selectedItem.equipmentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px]">Assigned Technician</span>
                  <span className="font-bold text-slate-800 text-xs mt-0.5 block truncate">
                    {selectedItem.technicianName}
                  </span>
                </div>
              </div>

              {/* Schedule Dates & Duration */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-semibold block">Start Date</span>
                  <strong className="text-slate-900 text-xs">{selectedItem.startDateStr}</strong>
                </div>
                <div className="p-2 rounded bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-semibold block">Target End</span>
                  <strong className="text-slate-900 text-xs">{selectedItem.endDateStr}</strong>
                </div>
                <div className="p-2 rounded bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-semibold block">Est. Duration</span>
                  <strong className="text-slate-900 text-xs">{selectedItem.estimatedHours || 3} Hours</strong>
                </div>
              </div>

              {/* Specific info: Work order checklist or PM details */}
              {selectedItem.workOrderRef && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">Checklist Progress</span>
                    <span className="font-bold text-slate-900">{selectedItem.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className={`h-2 rounded-full transition-all ${activeMainTab === 'misc' ? 'bg-blue-600' : 'bg-emerald-600'}`} 
                      style={{ width: `${selectedItem.progress}%` }} 
                    />
                  </div>
                  {selectedItem.workOrderRef.checklist?.length > 0 && (
                    <div className="space-y-1 mt-2 max-h-28 overflow-y-auto pr-1">
                      {selectedItem.workOrderRef.checklist.map(chk => (
                        <div key={chk.id} className="flex items-center gap-2 text-[11px] text-slate-600">
                          <CheckCircle2 className={`w-3.5 h-3.5 ${chk.completed ? 'text-emerald-600' : 'text-slate-300'}`} />
                          <span className={chk.completed ? 'line-through text-slate-400' : ''}>{chk.title}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {selectedItem.pmRef && (
                <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-200 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900">Preventive Routine Frequency</span>
                    <span className="font-bold text-emerald-800 uppercase">{formatFreqLabel(selectedItem.pmRef.frequency)}</span>
                  </div>
                  <p className="text-slate-600">
                    Recurring schedule configured to safeguard assets, maintain uptime, and trigger automated work orders.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-3.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                {selectedItem.workOrderRef && onSelectWorkOrder && (
                  <button
                    type="button"
                    onClick={() => {
                      const wo = selectedItem.workOrderRef;
                      setSelectedItem(null);
                      if (wo) onSelectWorkOrder(wo);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors ${
                      activeMainTab === 'misc' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <span>View Work Order</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}

                {selectedItem.pmRef && currentRole !== 'operator' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedItem.pmRef) {
                        handleTriggerPM(selectedItem.pmRef.id);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-colors ${
                      justTriggeredId === selectedItem.pmRef.id
                        ? 'bg-emerald-800 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{justTriggeredId === selectedItem.pmRef.id ? 'Dispatched!' : 'Dispatch Work Order'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
