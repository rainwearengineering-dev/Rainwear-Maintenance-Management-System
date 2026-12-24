export type Priority = 'low' | 'medium' | 'high' | 'critical';

export type WorkOrderStatus = 
  | 'draft' 
  | 'scheduled' 
  | 'in_progress' 
  | 'on_hold' 
  | 'completed' 
  | 'closed';

export type MaintenanceType = 
  | 'corrective' 
  | 'preventive' 
  | 'emergency' 
  | 'amc_service' 
  | 'inspection';

export type EquipmentStatus = 
  | 'operational' 
  | 'under_maintenance' 
  | 'breakdown' 
  | 'standby';

export type EquipmentCriticality = 'critical' | 'high' | 'medium' | 'low';

export type PMFrequency =
  | 'daily'
  | 'weekly'
  | 'bi-weekly'
  | 'monthly'
  | 'quarterly'
  | 'semi-annual'
  | 'annually'
  | 'meter_hours';

export type PMSegregationKey = 'amc' | 'w01' | 'w02' | 'other';
export type PMSegregationGroup = Exclude<PMSegregationKey, 'other'>;

export interface PMSegregationMeta {
  key: PMSegregationGroup;
  codePrefix: string;
  label: string;
  shortLabel: string;
  example: string;
}

export const PM_SEGREGATIONS: PMSegregationMeta[] = [
  {
    key: 'amc',
    codePrefix: 'PM/A##',
    label: 'AMC Covered Preventive Maintenance',
    shortLabel: 'PM/A## — AMC Covered',
    example: 'PM/A01',
  },
  {
    key: 'w01',
    codePrefix: 'PM/W01/',
    label: 'Laboratory Machines Preventive Maintenance',
    shortLabel: 'PM/W01/ — Laboratory Machines',
    example: 'PM/W01/001',
  },
  {
    key: 'w02',
    codePrefix: 'PM/W02/',
    label: 'Stores Machine Preventive Maintenance',
    shortLabel: 'PM/W02/ — Stores Machine',
    example: 'PM/W02/001',
  },
];

/**
 * Resolves a PM schedule's segregation category from its code prefix or AMC contract linkage.
 */
export const getPMSegregation = (code?: string, amcContractId?: string): PMSegregationKey => {
  const normalized = (code || '').trim().toUpperCase();
  if (/^PM\/A\d*/.test(normalized)) return 'amc';
  if (/^PM\/W02(?:\/|$)/.test(normalized)) return 'w02';
  if (/^PM\/W01(?:\/|$)/.test(normalized)) return 'w01';
  if (amcContractId && amcContractId.trim()) return 'amc';
  return 'other';
};

/**
 * Parses a user-entered segregation string (from CSV or Excel paste) into a valid group key.
 */
export const parsePMSegregation = (raw?: string): PMSegregationGroup | null => {
  const val = (raw || '').trim().toLowerCase();
  if (!val) return null;
  if (val.startsWith('pm/a') || val === 'a' || val === 'amc' || val.includes('amc')) return 'amc';
  if (val.startsWith('pm/w02') || val === 'w02' || val.includes('store')) return 'w02';
  if (val.startsWith('pm/w01') || val === 'w01' || val.includes('lab')) return 'w01';
  return null;
};

/**
 * Generates the next sequential Preventive Maintenance schedule code for a given segregation:
 * - amc -> PM/A01, PM/A02, ...
 * - w01 -> PM/W01/001, PM/W01/002, ...
 * - w02 -> PM/W02/001, PM/W02/002, ...
 */
export const generateNextPMSegregatedCode = (
  existingSchedules: { code?: string; woNumber?: string }[],
  segregation: PMSegregationGroup,
  offset = 0
): string => {
  let maxSeq = 0;
  for (const item of existingSchedules) {
    const codeStr = (item?.code || item?.woNumber || '').trim();
    if (!codeStr) continue;
    let match: RegExpMatchArray | null = null;
    if (segregation === 'amc') {
      match = codeStr.match(/^PM\/A(\d+)/i);
    } else if (segregation === 'w01') {
      match = codeStr.match(/^PM\/W01\/(\d+)/i);
    } else if (segregation === 'w02') {
      match = codeStr.match(/^PM\/W02\/(\d+)/i);
    }
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }
  const nextSeq = maxSeq + 1 + offset;
  if (segregation === 'amc') {
    return `PM/A${String(nextSeq).padStart(2, '0')}`;
  }
  if (segregation === 'w01') {
    return `PM/W01/${String(nextSeq).padStart(3, '0')}`;
  }
  return `PM/W02/${String(nextSeq).padStart(3, '0')}`;
};

export interface ParsedYMD {
  y: number;
  m: number; // 0-indexed (0 = Jan, 11 = Dec)
  d: number;
  str: string; // YYYY-MM-DD
}

export interface PMScheduleMetrics {
  lastServiceDate: string | null;
  nextServiceDate: string | null;
  isOverdue: boolean;
  isDue: boolean;
  isCompleted: boolean;
  isUpcoming: boolean;
}

/**
 * Formats a local Date instance as YYYY-MM-DD without UTC timezone shifts.
 */
export const formatLocalYMD = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Returns today's date in the local system timezone as YYYY-MM-DD.
 */
export const getLocalTodayYMD = (): string => formatLocalYMD(new Date());

/**
 * Parses a date or ISO timestamp string into local calendar Y/M/D components.
 * Bare YYYY-MM-DD strings are read directly to avoid UTC-to-local day shifts.
 */
export const parseYMDDate = (raw?: string | null): ParsedYMD | null => {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  const ymdMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[ T])/);
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);

  if (ymdMatch && !hasTimezone) {
    const y = Number(ymdMatch[1]);
    const m = Number(ymdMatch[2]) - 1;
    const d = Number(ymdMatch[3]);
    if (!y || m < 0 || m > 11 || d < 1 || d > 31) return null;
    const check = new Date(y, m, d);
    if (check.getFullYear() !== y || check.getMonth() !== m || check.getDate() !== d) return null;
    return {
      y,
      m,
      d,
      str: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    };
  }

  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = parsed.getMonth();
  const d = parsed.getDate();
  return {
    y,
    m,
    d,
    str: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  };
};

/**
 * Adds months to a calendar date while clamping the day to the target month's last valid day
 * (e.g. Jan 31 + 1 month -> Feb 28/29, Dec 15 + 1 month -> Jan 15 next year).
 */
export const addMonthsClamped = (y: number, m: number, d: number, monthsToAdd: number): string => {
  const totalMonths = y * 12 + m + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, lastDayOfTargetMonth);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
};

/**
 * Calculates the next PM service date from a base date string and frequency.
 * Supports daily, weekly, 2-weekly/bi-weekly, monthly, 2-monthly/bi-monthly,
 * 3-monthly/quarterly, 4-monthly, 6-monthly/semi-annual, and annually/yearly.
 */
export const calculateNextPMDate = (baseDateStr: string, frequency: string): string => {
  const parsed = parseYMDDate(baseDateStr) || parseYMDDate(getLocalTodayYMD())!;
  const f = (frequency || '').trim().toLowerCase();

  switch (f) {
    case 'daily': {
      const next = new Date(parsed.y, parsed.m, parsed.d + 1);
      return formatLocalYMD(next);
    }
    case 'weekly': {
      const next = new Date(parsed.y, parsed.m, parsed.d + 7);
      return formatLocalYMD(next);
    }
    case '2-weekly':
    case 'bi-weekly':
    case 'biweekly': {
      const next = new Date(parsed.y, parsed.m, parsed.d + 14);
      return formatLocalYMD(next);
    }
    case 'monthly':
      return addMonthsClamped(parsed.y, parsed.m, parsed.d, 1);
    case '2-monthly':
    case 'bi-monthly':
    case 'bimonthly':
      return addMonthsClamped(parsed.y, parsed.m, parsed.d, 2);
    case '3-monthly':
    case 'quarterly':
      return addMonthsClamped(parsed.y, parsed.m, parsed.d, 3);
    case '4-monthly':
      return addMonthsClamped(parsed.y, parsed.m, parsed.d, 4);
    case '6-monthly':
    case 'semi-annual':
      return addMonthsClamped(parsed.y, parsed.m, parsed.d, 6);
    case 'annually':
    case 'annual':
    case 'yearly':
      return addMonthsClamped(parsed.y, parsed.m, parsed.d, 12);
    default: {
      const next = new Date(parsed.y, parsed.m, parsed.d + 30);
      return formatLocalYMD(next);
    }
  }
};

/**
 * Checks whether a Work Order belongs to the given PM Schedule.
 */
export const isWorkOrderForPM = (wo: WorkOrder, pm: PreventiveMaintenance): boolean => {
  if (wo.pmScheduleId) {
    return wo.pmScheduleId === pm.id;
  }
  return (
    wo.type === 'preventive' &&
    Boolean(wo.code && pm.code && wo.code.trim().toUpperCase() === pm.code.trim().toUpperCase())
  );
};

/**
 * Returns true only when a Work Order was genuinely completed.
 * Work Orders closed as Incomplete or Aborted are excluded.
 */
export const isWorkOrderActuallyCompleted = (wo: WorkOrder): boolean => {
  if (wo.status === 'completed') return true;
  if (wo.status === 'closed') {
    const notes = (wo.resolutionNotes || '').toLowerCase();
    if (notes.includes('[closed: incomplete]') || notes.includes('[closed: aborted]')) {
      return false;
    }
    return true;
  }
  return false;
};

/**
 * Extracts the actual completion date (YYYY-MM-DD) for a completed Work Order.
 * Never falls back to scheduled/pending dates.
 */
export const getActualCompletedDateYMD = (wo: WorkOrder): ParsedYMD | null => {
  if (!isWorkOrderActuallyCompleted(wo)) return null;
  return parseYMDDate(wo.actualCompletedDate) || parseYMDDate(wo.signedAt) || parseYMDDate(wo.closedDate);
};

const OPEN_WO_STATUSES: WorkOrderStatus[] = ['draft', 'scheduled', 'in_progress', 'on_hold'];

/**
 * Dynamically computes Last Service Date, Next Service Date, and Overdue/Due/Completed/Upcoming
 * flags for a single PM Schedule relative to today's local system date.
 */
export const computePMScheduleMetrics = (
  pm: PreventiveMaintenance,
  workOrders: WorkOrder[],
  todayStr: string = getLocalTodayYMD()
): PMScheduleMetrics => {
  const today = parseYMDDate(todayStr) || parseYMDDate(getLocalTodayYMD())!;
  const currentMonthStart = `${today.y}-${String(today.m + 1).padStart(2, '0')}-01`;
  const nextMonthDate = new Date(today.y, today.m + 1, 1);
  const nextYear = nextMonthDate.getFullYear();
  const nextMonth = nextMonthDate.getMonth();

  const linkedWOs = workOrders.filter((wo) => isWorkOrderForPM(wo, pm));
  const pendingWOs = linkedWOs.filter((wo) => OPEN_WO_STATUSES.includes(wo.status));
  const completedWOs = linkedWOs.filter((wo) => isWorkOrderActuallyCompleted(wo));

  // 1. Most recent actual completed service date recorded in DB
  let latestCompleted: ParsedYMD | null = null;
  for (const wo of completedWOs) {
    const comp = getActualCompletedDateYMD(wo);
    if (comp && (!latestCompleted || comp.str > latestCompleted.str)) {
      latestCompleted = comp;
    }
  }

  let lastServiceDate: string | null = latestCompleted ? latestCompleted.str : null;
  if (!lastServiceDate && pm.lastTriggerDate) {
    const storedLast = parseYMDDate(pm.lastTriggerDate);
    if (storedLast) {
      // Avoid showing a stale dispatch/creation date stamped on a pending WO
      const matchesPendingDate = pendingWOs.some((wo) => {
        const due = parseYMDDate(wo.scheduledDueDate);
        const start = parseYMDDate(wo.scheduledStartDate);
        const created = parseYMDDate(wo.createdDate);
        return (
          due?.str === storedLast.str ||
          start?.str === storedLast.str ||
          created?.str === storedLast.str
        );
      });
      if (!matchesPendingDate) {
        lastServiceDate = storedLast.str;
      }
    }
  }

  // 2. Next Service Date:
  //    Earliest incomplete pending WO applicable to current month (else earliest overdue, else earliest upcoming).
  //    If no pending WO exists, advance from latest completed service date by frequency, else fall back to pm.nextDueDate.
  const pendingDates = pendingWOs
    .map((wo) => parseYMDDate(wo.scheduledDueDate || wo.scheduledStartDate))
    .filter((d): d is ParsedYMD => Boolean(d))
    .sort((a, b) => a.str.localeCompare(b.str));

  let nextServiceDate: string | null = null;
  if (pendingDates.length > 0) {
    const inCurrentMonth = pendingDates.filter((d) => d.y === today.y && d.m === today.m);
    const beforeCurrentMonth = pendingDates.filter((d) => d.str < currentMonthStart);
    if (inCurrentMonth.length > 0) {
      nextServiceDate = inCurrentMonth[0].str;
    } else if (beforeCurrentMonth.length > 0) {
      nextServiceDate = beforeCurrentMonth[0].str;
    } else {
      nextServiceDate = pendingDates[0].str;
    }
  } else if (latestCompleted) {
    nextServiceDate = calculateNextPMDate(latestCompleted.str, pm.frequency);
  } else {
    const storedNext = parseYMDDate(pm.nextDueDate);
    nextServiceDate = storedNext ? storedNext.str : null;
  }

  const nextParsed = parseYMDDate(nextServiceDate);

  // 3. Completed: successfully completed during current calendar month AND due within current calendar month
  const isCompleted = completedWOs.some((wo) => {
    const comp = getActualCompletedDateYMD(wo);
    if (!comp || comp.y !== today.y || comp.m !== today.m) return false;
    const due = parseYMDDate(wo.scheduledDueDate || wo.scheduledStartDate);
    return Boolean(due && due.y === today.y && due.m === today.m);
  });

  // 4. Overdue: incomplete PM WO whose Next Service Date is earlier than today's system date
  const hasOverduePending = pendingDates.some((d) => d.str < today.str);
  const isOverdue = hasOverduePending || Boolean(nextParsed && nextParsed.str < today.str);

  // 5. Due: scheduled in current calendar month OR overdue carried forward from previous months
  const isNextInCurrentMonth = Boolean(nextParsed && nextParsed.y === today.y && nextParsed.m === today.m);
  const hasPendingInCurrentMonth = pendingDates.some((d) => d.y === today.y && d.m === today.m);
  const isDue = isOverdue || hasPendingInCurrentMonth || isNextInCurrentMonth;

  // 6. Upcoming: scheduled to be completed during the next calendar month
  const isNextInNextMonth = Boolean(nextParsed && nextParsed.y === nextYear && nextParsed.m === nextMonth);
  const hasPendingInNextMonth = pendingDates.some((d) => d.y === nextYear && d.m === nextMonth);
  const isUpcoming = isNextInNextMonth || hasPendingInNextMonth;

  return {
    lastServiceDate,
    nextServiceDate,
    isOverdue,
    isDue,
    isCompleted,
    isUpcoming,
  };
};

export const COLOMBO_TIMEZONE = 'Asia/Colombo';

export interface ColomboDateParts {
  y: number;
  m: number; // 0-indexed (0 = Jan, 11 = Dec)
  d: number;
  ymd: string;      // YYYY-MM-DD
  monthKey: string; // YYYY-MM
}

/**
 * Returns the calendar date and month key in the Asia/Colombo timezone.
 */
export const getColomboDateParts = (date: Date = new Date()): ColomboDateParts => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: COLOMBO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const yearStr = parts.find(p => p.type === 'year')?.value || '2026';
  const monthStr = parts.find(p => p.type === 'month')?.value || '01';
  const dayStr = parts.find(p => p.type === 'day')?.value || '01';
  return {
    y: Number(yearStr),
    m: Number(monthStr) - 1,
    d: Number(dayStr),
    ymd: `${yearStr}-${monthStr}-${dayStr}`,
    monthKey: `${yearStr}-${monthStr}`,
  };
};

/**
 * Resolves a YYYY-MM month key in Asia/Colombo timezone for ISO timestamps or bare YYYY-MM(-DD) strings.
 */
export const getColomboMonthKey = (raw?: string | null): string | null => {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const ymOnly = trimmed.match(/^(\d{4})-(\d{2})$/);
  if (ymOnly) return `${ymOnly[1]}-${ymOnly[2]}`;

  const ymdBare = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[ T])/);
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  if (ymdBare && !hasTz) {
    return `${ymdBare[1]}-${ymdBare[2]}`;
  }

  const dt = new Date(trimmed);
  if (isNaN(dt.getTime())) return null;
  return getColomboDateParts(dt).monthKey;
};

/**
 * Generates a deterministic, Firestore-safe document ID for a PM master's monthly occurrence.
 * Guarantees at most one dispatched occurrence per PM master per Asia/Colombo calendar month.
 */
export const getPMDispatchOccurrenceId = (pmId: string, monthKey: string): string => {
  const safePm = String(pmId || 'pm').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 110);
  const safeMonth = String(monthKey || '0000-00').replace(/[^0-9-]/g, '').slice(0, 7);
  return `pmwo-${safePm}-${safeMonth}`;
};

export type PMDispatchStatusKey =
  | 'ready'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'closed'
  | 'paused';

export interface PMDispatchButtonState {
  disabled: boolean;
  label: string;
  statusKey: PMDispatchStatusKey;
  tooltip: string;
  activeWO: WorkOrder | null;
  currentMonthKey: string;
  isDispatchedThisMonth: boolean;
  hasUnresolvedPrevious: boolean;
}

const mapWOStatusToDispatchDisplay = (wo: WorkOrder | null): { label: string; statusKey: PMDispatchStatusKey } => {
  if (!wo) return { label: 'Scheduled', statusKey: 'scheduled' };
  switch (wo.status) {
    case 'in_progress':
      return { label: 'In-Progress', statusKey: 'in_progress' };
    case 'completed':
      return { label: 'Completed', statusKey: 'completed' };
    case 'closed':
      return { label: 'Closed', statusKey: 'closed' };
    case 'draft':
    case 'scheduled':
    case 'on_hold':
    default:
      return { label: 'Scheduled', statusKey: 'scheduled' };
  }
};

/**
 * Calculates the PM table Dispatch button's live enabled/disabled state and label strictly from
 * Firestore-synced records using Asia/Colombo calendar month boundaries.
 */
export const computePMDispatchButtonState = (
  pm: PreventiveMaintenance,
  workOrders: WorkOrder[],
  now: Date = new Date()
): PMDispatchButtonState => {
  const colomboNow = getColomboDateParts(now);
  const currentMonthKey = colomboNow.monthKey;

  const getSortStamp = (wo: WorkOrder): string =>
    wo.dispatchedAt || wo.createdDate || wo.scheduledStartDate || wo.scheduledDueDate || '';

  const linkedWOs = workOrders
    .filter((wo) => isWorkOrderForPM(wo, pm))
    .sort((a, b) => {
      const sa = getSortStamp(a);
      const sb = getSortStamp(b);
      if (sb !== sa) return sb.localeCompare(sa);
      return b.id.localeCompare(a.id);
    });

  const getWODispatchMonth = (wo: WorkOrder): string | null =>
    getColomboMonthKey(wo.dispatchedMonth) ||
    getColomboMonthKey(wo.dispatchedAt) ||
    getColomboMonthKey(wo.createdDate) ||
    getColomboMonthKey(wo.scheduledStartDate) ||
    getColomboMonthKey(wo.scheduledDueDate);

  // 1. Dispatched in the current Asia/Colombo calendar month -> ALWAYS disabled for the entire month
  const currentMonthWO = linkedWOs.find((wo) => getWODispatchMonth(wo) === currentMonthKey) || null;
  if (currentMonthWO || pm.lastDispatchedMonth === currentMonthKey) {
    const activeWO =
      currentMonthWO ||
      (pm.activeWorkOrderId ? linkedWOs.find((w) => w.id === pm.activeWorkOrderId) || null : null);
    const { label, statusKey } = mapWOStatusToDispatchDisplay(activeWO);
    return {
      disabled: true,
      label,
      statusKey,
      tooltip: `${label} for ${currentMonthKey} (Asia/Colombo). Dispatch unlocks on the 1st of next month once completed.`,
      activeWO,
      currentMonthKey,
      isDispatchedThisMonth: true,
      hasUnresolvedPrevious: activeWO ? !isWorkOrderActuallyCompleted(activeWO) : true,
    };
  }

  // 2. Prior occurrence still incomplete, overdue, or unresolved (including Incomplete/Aborted close)
  const unresolvedPriorWO = linkedWOs.find((wo) => !isWorkOrderActuallyCompleted(wo)) || null;
  if (unresolvedPriorWO) {
    const { label, statusKey } = mapWOStatusToDispatchDisplay(unresolvedPriorWO);
    return {
      disabled: true,
      label,
      statusKey,
      tooltip: `Previous occurrence (${unresolvedPriorWO.code}) is still unresolved (${label}). Complete it before dispatching a new month's occurrence.`,
      activeWO: unresolvedPriorWO,
      currentMonthKey,
      isDispatchedThisMonth: false,
      hasUnresolvedPrevious: true,
    };
  }

  // 3. Paused master schedule
  if (!pm.active) {
    return {
      disabled: true,
      label: 'Dispatch',
      statusKey: 'paused',
      tooltip: 'This PM schedule is paused.',
      activeWO: linkedWOs[0] || null,
      currentMonthKey,
      isDispatchedThisMonth: false,
      hasUnresolvedPrevious: false,
    };
  }

  // 4. All prior occurrences resolved: enable only when a new eligible occurrence is due
  const metrics = computePMScheduleMetrics(pm, workOrders, colomboNow.ymd);
  const nextMonthKey = getColomboMonthKey(metrics.nextServiceDate);
  const isEligibleDue =
    linkedWOs.length === 0 ||
    metrics.isDue ||
    metrics.isOverdue ||
    Boolean(nextMonthKey && nextMonthKey <= currentMonthKey);

  if (isEligibleDue) {
    return {
      disabled: false,
      label: 'Dispatch',
      statusKey: 'ready',
      tooltip: 'Dispatch a new PM Work Order occurrence for this month',
      activeWO: linkedWOs[0] || null,
      currentMonthKey,
      isDispatchedThisMonth: false,
      hasUnresolvedPrevious: false,
    };
  }

  const latestResolved = linkedWOs[0] || null;
  const { label, statusKey } = mapWOStatusToDispatchDisplay(latestResolved);
  return {
    disabled: true,
    label,
    statusKey,
    tooltip: metrics.nextServiceDate
      ? `Next eligible PM occurrence is due on ${metrics.nextServiceDate}.`
      : 'No new PM occurrence is due this month.',
    activeWO: latestResolved,
    currentMonthKey,
    isDispatchedThisMonth: false,
    hasUnresolvedPrevious: false,
  };
};

/**
 * Generates sequential Preventive Maintenance schedule code in the form WO/PM01/001
 */
export const generateNextPMScheduleCode = (
  existingSchedules: { code?: string; woNumber?: string }[],
  offset = 0,
  prefixGroup = 'PM01'
): string => {
  let maxSeq = 0;
  for (const item of existingSchedules) {
    const codeStr = item?.code || item?.woNumber;
    if (!codeStr) continue;
    const match = codeStr.match(/WO\/PM\d+\/(\d+)/i) || codeStr.match(/PM\/W\d+\/(\d+)/i) || codeStr.match(/PM.*?(\d+)$/i);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }
  const nextSeq = maxSeq + 1 + offset;
  return `WO/${prefixGroup}/${String(nextSeq).padStart(3, '0')}`;
};

/**
 * Normalizes PM schedule number to execution WO format while preserving segregated prefixes (PM/A##, PM/W01/###, PM/W02/###)
 */
export const formatPMWorkOrderNumber = (pmCode?: string, weekTag = 'W01'): string => {
  if (!pmCode) return `PM/${weekTag}/001`;
  const trimmed = pmCode.trim();
  if (/^PM\/A\d+(?:\/\d+)?$/i.test(trimmed)) return trimmed.toUpperCase();
  if (/^PM\/W\d+\/\d+/i.test(trimmed)) return trimmed.toUpperCase();
  const match = trimmed.match(/WO\/PM\d+\/(\d+)/i) || trimmed.match(/PM(?:\d+)?\/(\d+)/i) || trimmed.match(/(\d+)$/);
  if (match && match[1]) {
    return `PM/${weekTag}/${match[1].padStart(3, '0')}`;
  }
  return trimmed;
};

/**
 * Extracts numeric sequence from PM schedule code (e.g. WO/PM01/005 -> 5, PM-SCH-012 -> 12)
 */
export const getPMScheduleNumber = (code?: string): number => {
  if (!code) return 0;
  const match = code.trim().match(/(\d+)$/);
  if (match) return parseInt(match[1], 10);
  const anyMatch = code.match(/\d+/);
  return anyMatch ? parseInt(anyMatch[0], 10) : 0;
};

/**
 * Compares two PM schedules in ascending order of their schedule number
 */
export const comparePMSchedulesAscending = (a: { code?: string }, b: { code?: string }): number => {
  const codeA = (a?.code || '').trim();
  const codeB = (b?.code || '').trim();
  const numA = getPMScheduleNumber(codeA);
  const numB = getPMScheduleNumber(codeB);
  const prefixA = codeA.replace(/\d+$/, '');
  const prefixB = codeB.replace(/\d+$/, '');

  if (prefixA.toLowerCase() === prefixB.toLowerCase()) {
    if (numA !== numB) {
      return numA - numB;
    }
  }
  return codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: 'base' });
};

export type UserRole = 
  | 'admin'
  | 'manager' 
  | 'technician' 
  | 'operator' 
  | 'storekeeper' 
  | 'auditor';

export interface ChecklistItem {
  id: string;
  title: string;
  completed: boolean;
  completedBy?: string;
  completedAt?: string;
  notes?: string;
}

export interface PartUsed {
  partId: string;
  partName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface WorkOrder {
  id: string;
  code: string;
  title: string;
  description: string;
  equipmentId: string;
  equipmentName: string;
  equipmentLocation: string;
  priority: Priority;
  type: MaintenanceType;
  status: WorkOrderStatus;
  assignedTechnicianIds: string[];
  assignedTechnicianNames: string[];
  createdDate: string;
  scheduledStartDate: string;
  scheduledDueDate: string;
  actualStartDate?: string;
  actualCompletedDate?: string;
  closedDate?: string;
  estimatedHours: number;
  actualHours: number;
  hourlyRate: number;
  checklist: ChecklistItem[];
  partsUsed: PartUsed[];
  laborCost: number;
  partsCost: number;
  totalCost: number;
  failureCause?: string;
  resolutionNotes?: string;
  signedBy?: string;
  signedAt?: string;
  amcContractId?: string;
  pmScheduleId?: string;
  requestId?: string;
  offlineCreated?: boolean;
  dispatchedAt?: string;
  dispatchedMonth?: string;
}

export interface Equipment {
  id: string;
  code: string;
  name: string;
  category: string;
  model: string;
  serialNumber: string;
  location: string;
  department: string;
  installDate: string;
  status: EquipmentStatus;
  criticality: EquipmentCriticality;
  runningHours: number;
  lastMaintenanceDate: string;
  nextMaintenanceDate: string;
  amcContractId?: string;
  amcContractTitle?: string;
  mtbfHours: number;
  mttrHours: number;
  uptimePercentage: number;
}

export interface PreventiveMaintenance {
  id: string;
  code: string;
  title: string;
  description: string;
  equipmentId?: string;
  equipmentName?: string;
  equipmentIds: string[];
  equipmentNames: string[];
  frequency: PMFrequency;
  meterIntervalHours?: number;
  currentMeterReading?: number;
  lastTriggerDate: string;
  nextDueDate: string;
  assignedTechnicianId: string;
  assignedTechnicianName: string;
  estimatedDurationHours: number;
  checklistTemplate: string[];
  active: boolean;
  autoGenerateWorkOrder: boolean;
  amcContractId?: string;
  lastDispatchedMonth?: string;
  lastDispatchedDate?: string;
  activeWorkOrderId?: string;
}

export interface AMCContract {
  id: string;
  contractNumber: string;
  title: string;
  vendorName: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  startDate: string;
  endDate: string;
  slaResponseHours: number;
  annualCost: number;
  status: 'active' | 'expiring_soon' | 'expired' | 'terminated';
  coveredEquipmentIds: string[];
  coveredEquipmentNames: string[];
  scheduledVisitsPerYear: number;
  completedVisits: number;
  nextVisitDate: string;
  scopeOfWork: string;
}

export interface MaintenanceRequest {
  id: string;
  code: string;
  title: string;
  description: string;
  equipmentId: string;
  equipmentName: string;
  location: string;
  urgency: Priority;
  reportedBy: string;
  reportedByEmail: string;
  reportedDate: string;
  status: 'pending_approval' | 'approved' | 'rejected';
  convertedWorkOrderId?: string;
  rejectionReason?: string;
  attachmentName?: string;
}

export interface SparePart {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  minQuantity: number;
  unitCost: number;
  unitOfMeasure: string;
  locationBin: string;
  supplier: string;
  compatibleEquipmentNames: string[];
  lastRestockedDate: string;
}

export type ToolType = 'power_tool' | 'hand_tool' | 'measuring_diagnostic' | 'safety_rigging';
export type ToolStatus = 'available' | 'checked_out' | 'maintenance' | 'calibration_due' | 'retired';
export type ToolCondition = 'new' | 'good' | 'fair' | 'needs_service';

export interface ToolItem {
  id: string;
  code: string;
  name: string;
  type: ToolType;
  category: string;
  brand: string;
  model: string;
  serialNumber: string;
  status: ToolStatus;
  condition: ToolCondition;
  location: string;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  checkedOutDate?: string;
  expectedReturnDate?: string;
  purchaseDate?: string;
  purchaseCost?: number;
  lastCalibrationDate?: string;
  nextCalibrationDate?: string;
  requiresCalibration?: boolean;
  notes?: string;
}

export interface TechnicianLocation {
  zone: string;
  lat: number;
  lng: number;
  lastUpdated: string;
  batteryLevel: number;
}

export interface Technician {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: string;
  skills: string[];
  status: 'on_duty' | 'in_field' | 'on_break' | 'offline';
  currentWorkOrderCode?: string;
  currentWorkOrderTitle?: string;
  productivityScore: number;
  tasksCompletedThisMonth: number;
  totalHoursLogged: number;
  location: TechnicianLocation;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'overdue' | 'urgent' | 'request' | 'stock' | 'amc' | 'info';
  timestamp: string;
  read: boolean;
  linkTab?: string;
  relatedId?: string;
}

export interface MaintenanceKPIs {
  totalWorkOrders: number;
  openWorkOrders: number;
  overdueWorkOrders: number;
  completedWorkOrders: number;
  mttrHours: number;
  mtbfHours: number;
  uptimePercent: number;
  pmpPercent: number;
  totalMaintenanceCost: number;
  laborCost: number;
  partsCost: number;
  firstTimeFixRate: number;
  amcActiveCount: number;
  lowStockPartsCount: number;
  pendingRequestsCount: number;
}

export interface RolePermissions {
  canCreateWorkOrders: boolean;
  canEditWorkOrders: boolean;
  canDeleteWorkOrders: boolean;
  canApproveRequests: boolean;
  canDispatchTechnicians: boolean;
  canManageEquipment: boolean;
  canAdjustInventory: boolean;
  canConfigurePM: boolean;
  canViewKPIs: boolean;
  canManageUsers: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;
  department: string;
  employeeId: string;
  jobTitle?: string;
  phone?: string;
  photoURL?: string;
  isActive?: boolean;
  isProfileCompleted?: boolean;
  status?: 'active' | 'pending_approval';
  assignedBy?: string;
  roleAssignedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  lastLogin: string;
  loginCount?: number;
  provider: string;
  permissions: RolePermissions;
}

export interface UserLoginRecord {
  id: string;
  userId: string;
  email: string;
  displayName: string;
  role: UserRole;
  department: string;
  timestamp: string;
  provider: string;
  userAgent?: string;
}

export const getRolePermissions = (role: UserRole): RolePermissions => {
  switch (role) {
    case 'admin':
      return {
        canCreateWorkOrders: true,
        canEditWorkOrders: true,
        canDeleteWorkOrders: true,
        canApproveRequests: true,
        canDispatchTechnicians: true,
        canManageEquipment: true,
        canAdjustInventory: true,
        canConfigurePM: true,
        canViewKPIs: true,
        canManageUsers: true,
      };
    case 'manager':
      return {
        canCreateWorkOrders: true,
        canEditWorkOrders: true,
        canDeleteWorkOrders: true,
        canApproveRequests: true,
        canDispatchTechnicians: true,
        canManageEquipment: true,
        canAdjustInventory: true,
        canConfigurePM: true,
        canViewKPIs: true,
        canManageUsers: false,
      };
    case 'technician':
      return {
        canCreateWorkOrders: true,
        canEditWorkOrders: true,
        canDeleteWorkOrders: false,
        canApproveRequests: false,
        canDispatchTechnicians: false,
        canManageEquipment: false,
        canAdjustInventory: true,
        canConfigurePM: false,
        canViewKPIs: true,
        canManageUsers: false,
      };
    case 'storekeeper':
      return {
        canCreateWorkOrders: false,
        canEditWorkOrders: false,
        canDeleteWorkOrders: false,
        canApproveRequests: false,
        canDispatchTechnicians: false,
        canManageEquipment: false,
        canAdjustInventory: true,
        canConfigurePM: false,
        canViewKPIs: false,
        canManageUsers: false,
      };
    case 'auditor':
      return {
        canCreateWorkOrders: false,
        canEditWorkOrders: false,
        canDeleteWorkOrders: false,
        canApproveRequests: false,
        canDispatchTechnicians: false,
        canManageEquipment: false,
        canAdjustInventory: false,
        canConfigurePM: false,
        canViewKPIs: true,
        canManageUsers: false,
      };
    case 'operator':
    default:
      return {
        canCreateWorkOrders: false,
        canEditWorkOrders: false,
        canDeleteWorkOrders: false,
        canApproveRequests: false,
        canDispatchTechnicians: false,
        canManageEquipment: false,
        canAdjustInventory: false,
        canConfigurePM: false,
        canViewKPIs: false,
        canManageUsers: false,
      };
  }
};
