import {
  Equipment,
  WorkOrder,
  getColomboDateParts,
  parseYMDDate,
  formatLocalYMD,
} from '../types';

export type WeeklyDiscipline = 'mechanical' | 'electrical';
export type WeeklyStatusCode = 'SCH' | 'INP' | 'PEN' | 'COM' | 'CLS';
export type WeeklyShift = 'DAY' | 'NIGHT';

export interface WeekDayMeta {
  index: number; // 0 = MON ... 6 = SUN
  ymd: string; // YYYY-MM-DD
  dayShort: string; // MON ... SUN
  dayLabel: string; // Monday ... Sunday
  shortDate: string; // 11-May
  dotDate: string; // 11.05.2026
  fullDateLabel: string; // Monday, May 11, 2026
  bannerDate: string; // 11-May-26
}

export interface WeeklyScheduleRow {
  wo: WorkOrder;
  woNumber: string;
  woTypeCode: string; // ZM01 .. ZM08
  equipmentCode: string;
  scheduledYmd: string;
  scheduledShortDate: string; // 11-May
  dayIndex: number; // 0..6
  shift: WeeklyShift;
  description: string;
  discipline: WeeklyDiscipline;
  memberCount: number;
  durationHrs: number;
  labourHrs: number;
  statusCode: WeeklyStatusCode;
  statusLabel: string;
  dayPlanHrs: (number | null)[]; // 7 entries (MON..SUN)
  members: string[]; // up to 5 slots padded or exact names
}

export interface WeeklyDayGroup {
  day: WeekDayMeta;
  mechanical: WeeklyScheduleRow[];
  electrical: WeeklyScheduleRow[];
  totalTasks: number;
  completedTasks: number;
  totalPlanHrs: number;
  totalLabourHrs: number;
}

export interface TechnicianWeeklyHours {
  name: string;
  normalByDay: number[]; // 7 entries
  overtimeByDay: number[]; // 7 entries
  normalTotal: number;
  overtimeTotal: number;
  grandTotal: number;
}

export interface WeeklyScheduleSummary {
  mondayYmd: string;
  sundayYmd: string;
  weekNumber: number;
  weekYear: number;
  weekInputValue: string; // YYYY-Www
  days: WeekDayMeta[];
  dayGroups: WeeklyDayGroup[];
  dailyPlanTotals: number[]; // 7 entries (MON..SUN)
  dailyLabourTotals: number[]; // 7 entries (MON..SUN)
  totalTasks: number;
  totalDurationHrs: number;
  totalLabourHrs: number;
  statusCounts: Record<WeeklyStatusCode, number>;
  mechanicalCount: number;
  electricalCount: number;
  technicianRows: TechnicianWeeklyHours[];
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_SHORT = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Returns the Monday YYYY-MM-DD of the ISO week containing the given date/string.
 */
export const getISOWeekStart = (input?: string | Date): string => {
  const parsed =
    typeof input === 'string'
      ? parseYMDDate(input)
      : input instanceof Date
      ? parseYMDDate(getColomboDateParts(input).ymd)
      : parseYMDDate(getColomboDateParts(new Date()).ymd);

  const safe = parsed || parseYMDDate('2026-01-01')!;
  const dt = new Date(safe.y, safe.m, safe.d);
  const jsDay = dt.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  dt.setDate(dt.getDate() + diffToMonday);
  return formatLocalYMD(dt);
};

/**
 * Shifts a Monday YYYY-MM-DD by deltaWeeks (positive = future, negative = past).
 */
export const shiftWeek = (mondayYmd: string, deltaWeeks: number): string => {
  const p = parseYMDDate(mondayYmd);
  if (!p) return getISOWeekStart();
  const dt = new Date(p.y, p.m, p.d + deltaWeeks * 7);
  return formatLocalYMD(dt);
};

/**
 * Converts an HTML week picker string ("2026-W20") into that ISO week's Monday YYYY-MM-DD.
 */
export const weekInputToMondayYmd = (value: string): string | null => {
  const m = value.trim().match(/^(\d{4})-W(\d{2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const week = Number(m[2]);
  if (!year || week < 1 || week > 53) return null;
  // Jan 4 is always in ISO week 1
  const jan4 = new Date(year, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const week1Monday = new Date(year, 0, 4 - (jan4Day - 1));
  week1Monday.setDate(week1Monday.getDate() + (week - 1) * 7);
  return formatLocalYMD(week1Monday);
};

/**
 * Returns ISO week number and ISO week-year for a given YYYY-MM-DD string.
 */
export const getISOWeekInfo = (ymd: string): { weekYear: number; weekNumber: number; weekInputValue: string } => {
  const p = parseYMDDate(ymd) || parseYMDDate(getColomboDateParts().ymd)!;
  const target = new Date(Date.UTC(p.y, p.m, p.d));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const weekYear = target.getUTCFullYear();
  const yearStart = new Date(Date.UTC(weekYear, 0, 1));
  const weekNumber = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return {
    weekYear,
    weekNumber,
    weekInputValue: `${weekYear}-W${String(weekNumber).padStart(2, '0')}`,
  };
};

/**
 * Generates Monday..Sunday metadata matching the Excel weekly schedule header formats.
 */
export const getWeekDays = (mondayYmd: string): WeekDayMeta[] => {
  const p = parseYMDDate(mondayYmd) || parseYMDDate(getISOWeekStart())!;
  const days: WeekDayMeta[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(p.y, p.m, p.d + i);
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const d = dt.getDate();
    const dd = String(d).padStart(2, '0');
    const mm = String(m + 1).padStart(2, '0');
    days.push({
      index: i,
      ymd: `${y}-${mm}-${dd}`,
      dayShort: DAY_SHORT[i],
      dayLabel: DAY_LONG[i],
      shortDate: `${dd}-${MONTH_SHORT[m]}`,
      dotDate: `${dd}.${mm}.${y}`,
      fullDateLabel: `${DAY_LONG[i]}, ${MONTH_LONG[m]} ${d}, ${y}`,
      bannerDate: `${dd}-${MONTH_SHORT[m]}-${String(y).slice(-2)}`,
    });
  }
  return days;
};

const ELECTRICAL_KEYWORDS = [
  'electric',
  'power',
  'wiring',
  'cable',
  'panel',
  'breaker',
  'switch',
  'socket',
  'lighting',
  'lamp',
  'led',
  'cctv',
  'camera',
  'gps',
  'fire alarm',
  'alarm',
  'ups',
  'generator',
  'compressor',
  'dryer',
  'rw/com/',
  'autojig',
  'servo',
  'motor',
  'sensor',
  'plc',
  'vfd',
  'db ',
  'all db',
  'distribution board',
  'transformer',
  'battery',
  'charger',
  'fan ',
];

/**
 * Classifies a work order into Mechanical or Electrical using its equipment code, title, and description.
 */
export const classifyWODiscipline = (wo: WorkOrder, equipmentCode = ''): WeeklyDiscipline => {
  const haystack = `${equipmentCode} ${wo.equipmentName || ''} ${wo.title || ''} ${wo.description || ''} ${wo.code || ''}`.toLowerCase();
  if (haystack.includes('mechanical') || haystack.includes('mech')) {
    return 'mechanical';
  }
  for (const kw of ELECTRICAL_KEYWORDS) {
    if (haystack.includes(kw)) {
      // Packaged AC filter cleaning and cooling tower chemicals are grouped under Mechanical in the plant sheet
      if (haystack.includes('rw/pac/') || haystack.includes('rw/ct/') || haystack.includes('cooling tower')) {
        continue;
      }
      return 'electrical';
    }
  }
  return 'mechanical';
};

/**
 * Maps a Work Order type/content to the plant's ZM order-type code used in the Excel sheet.
 */
export const mapWOTypeToZMCode = (wo: WorkOrder, equipmentCode = ''): string => {
  const text = `${wo.title || ''} ${wo.description || ''} ${equipmentCode}`.toLowerCase();
  if (text.includes('breakfast') || text.includes('lunch') || text.includes('dinner') || text.includes('tea')) {
    return 'ZM08';
  }
  if (text.includes('meter reading') || text.includes('usage') || text.includes('aw -') || wo.type === 'inspection') {
    return 'ZM07';
  }
  if (text.includes('chemical') || text.includes('cooling tower') || text.includes('rw/ct/')) {
    return 'ZM04';
  }
  if (text.includes('compressor') || text.includes('rw/com/')) {
    return 'ZM03';
  }
  if (text.includes('packaged ac') || text.includes('rw/pac/') || wo.type === 'amc_service') {
    return 'ZM02';
  }
  if (wo.type === 'preventive') {
    return 'ZM01';
  }
  return 'ZM06';
};

/**
 * Maps internal WorkOrderStatus to the compact Excel sheet status code (SCH, INP, PEN, COM, CLS).
 */
export const mapWOStatusToCode = (status: WorkOrder['status']): { code: WeeklyStatusCode; label: string } => {
  switch (status) {
    case 'draft':
    case 'on_hold':
      return { code: 'PEN', label: 'Pending' };
    case 'scheduled':
      return { code: 'SCH', label: 'Scheduled' };
    case 'in_progress':
      return { code: 'INP', label: 'In-Progress' };
    case 'completed':
      return { code: 'COM', label: 'Completed' };
    case 'closed':
      return { code: 'CLS', label: 'Closed' };
    default:
      return { code: 'SCH', label: 'Scheduled' };
  }
};

/**
 * Detects shift (DAY/NIGHT) from work order description/title keywords.
 */
export const detectWOShift = (wo: WorkOrder): WeeklyShift => {
  const text = `${wo.title || ''} ${wo.description || ''}`.toLowerCase();
  if (/\bnight\b/.test(text)) return 'NIGHT';
  return 'DAY';
};

/**
 * Resolves the concise equipment/machine code for a Work Order.
 */
export const resolveWOEquipmentCode = (wo: WorkOrder, equipment: Equipment[]): string => {
  if (wo.equipmentId) {
    const eq = equipment.find(e => e.id === wo.equipmentId);
    if (eq?.code) return eq.code;
  }
  if (wo.equipmentName && wo.equipmentName.trim()) {
    const eqByName = equipment.find(
      e =>
        e.name.toLowerCase() === wo.equipmentName.trim().toLowerCase() ||
        e.code.toLowerCase() === wo.equipmentName.trim().toLowerCase()
    );
    if (eqByName?.code) return eqByName.code;
    return wo.equipmentName.trim();
  }
  return 'N/A';
};

/**
 * Strips leading "[PM] " prefix from display descriptions so titles match the master WO wording.
 */
export const formatCleanWODescription = (title?: string): string =>
  (title || '').replace(/^\[PM\]\s*/i, '').trim() || 'Maintenance Work Order';

/**
 * Resolves the YYYY-MM-DD date used to place a Work Order on the weekly schedule grid.
 */
export const getWOScheduleYmd = (wo: WorkOrder): string | null => {
  const p =
    parseYMDDate(wo.scheduledStartDate) ||
    parseYMDDate(wo.scheduledDueDate) ||
    parseYMDDate(wo.actualStartDate) ||
    parseYMDDate(wo.actualCompletedDate) ||
    parseYMDDate(wo.createdDate);
  return p ? p.str : null;
};

/**
 * Returns the nearest Monday YYYY-MM-DD that contains live work orders (for empty-week jump button).
 */
export const findNearestActiveWeekMonday = (workOrders: WorkOrder[], currentMondayYmd: string): string | null => {
  const mondays = Array.from(
    new Set(
      workOrders
        .map(wo => getWOScheduleYmd(wo))
        .filter((d): d is string => Boolean(d))
        .map(d => getISOWeekStart(d))
    )
  ).sort();

  if (mondays.length === 0) return null;
  const future = mondays.find(m => m >= currentMondayYmd);
  return future || mondays[mondays.length - 1];
};

/**
 * Builds the complete Excel-structured weekly maintenance schedule view model directly from Firestore records.
 */
export const buildWeeklyScheduleData = (
  mondayYmd: string,
  workOrders: WorkOrder[],
  equipment: Equipment[],
  options?: {
    disciplineFilter?: 'all' | WeeklyDiscipline;
    statusFilter?: 'all' | WeeklyStatusCode;
    searchQuery?: string;
  }
): WeeklyScheduleSummary => {
  const days = getWeekDays(mondayYmd);
  const sundayYmd = days[6].ymd;
  const { weekYear, weekNumber, weekInputValue } = getISOWeekInfo(mondayYmd);
  const dayIndexByYmd = new Map<string, number>();
  days.forEach(d => dayIndexByYmd.set(d.ymd, d.index));

  const dayGroups: WeeklyDayGroup[] = days.map(day => ({
    day,
    mechanical: [],
    electrical: [],
    totalTasks: 0,
    completedTasks: 0,
    totalPlanHrs: 0,
    totalLabourHrs: 0,
  }));

  const dailyPlanTotals = [0, 0, 0, 0, 0, 0, 0];
  const dailyLabourTotals = [0, 0, 0, 0, 0, 0, 0];
  const statusCounts: Record<WeeklyStatusCode, number> = {
    SCH: 0,
    INP: 0,
    PEN: 0,
    COM: 0,
    CLS: 0,
  };

  let totalTasks = 0;
  let totalDurationHrs = 0;
  let totalLabourHrs = 0;
  let mechanicalCount = 0;
  let electricalCount = 0;

  const techMap = new Map<string, { normal: number[]; overtime: number[] }>();

  const q = (options?.searchQuery || '').trim().toLowerCase();
  const discFilter = options?.disciplineFilter || 'all';
  const statFilter = options?.statusFilter || 'all';

  for (const wo of workOrders) {
    const schedYmd = getWOScheduleYmd(wo);
    if (!schedYmd || schedYmd < mondayYmd || schedYmd > sundayYmd) continue;
    const dayIndex = dayIndexByYmd.get(schedYmd);
    if (dayIndex === undefined) continue;

    const equipmentCode = resolveWOEquipmentCode(wo, equipment);
    const discipline = classifyWODiscipline(wo, equipmentCode);
    const statusMeta = mapWOStatusToCode(wo.status);
    const description = formatCleanWODescription(wo.title);
    const shift = detectWOShift(wo);
    const woTypeCode = mapWOTypeToZMCode(wo, equipmentCode);

    const rawNames = (wo.assignedTechnicianNames || [])
      .map(n => (n || '').trim())
      .filter(n => n && n.toLowerCase() !== 'unassigned');
    const memberCount = rawNames.length > 0 ? rawNames.length : 1;
    const durationHrs = Number.isFinite(Number(wo.estimatedHours)) ? Math.max(0, Number(wo.estimatedHours)) : 0;
    const labourHrs = Number((memberCount * durationHrs).toFixed(2));

    if (discFilter !== 'all' && discipline !== discFilter) continue;
    if (statFilter !== 'all' && statusMeta.code !== statFilter) continue;
    if (q) {
      const match =
        (wo.code || '').toLowerCase().includes(q) ||
        description.toLowerCase().includes(q) ||
        equipmentCode.toLowerCase().includes(q) ||
        woTypeCode.toLowerCase().includes(q) ||
        rawNames.some(n => n.toLowerCase().includes(q));
      if (!match) continue;
    }

    const dayPlanHrs: (number | null)[] = [null, null, null, null, null, null, null];
    dayPlanHrs[dayIndex] = durationHrs;

    const row: WeeklyScheduleRow = {
      wo,
      woNumber: wo.code || '',
      woTypeCode,
      equipmentCode,
      scheduledYmd: schedYmd,
      scheduledShortDate: days[dayIndex].shortDate,
      dayIndex,
      shift,
      description,
      discipline,
      memberCount,
      durationHrs,
      labourHrs,
      statusCode: statusMeta.code,
      statusLabel: statusMeta.label,
      dayPlanHrs,
      members: rawNames.slice(0, 5),
    };

    const group = dayGroups[dayIndex];
    if (discipline === 'electrical') {
      group.electrical.push(row);
      electricalCount++;
    } else {
      group.mechanical.push(row);
      mechanicalCount++;
    }
    group.totalTasks++;
    if (statusMeta.code === 'COM' || statusMeta.code === 'CLS') {
      group.completedTasks++;
    }
    group.totalPlanHrs = Number((group.totalPlanHrs + durationHrs).toFixed(2));
    group.totalLabourHrs = Number((group.totalLabourHrs + labourHrs).toFixed(2));

    dailyPlanTotals[dayIndex] = Number((dailyPlanTotals[dayIndex] + durationHrs).toFixed(2));
    dailyLabourTotals[dayIndex] = Number((dailyLabourTotals[dayIndex] + labourHrs).toFixed(2));

    statusCounts[statusMeta.code]++;
    totalTasks++;
    totalDurationHrs = Number((totalDurationHrs + durationHrs).toFixed(2));
    totalLabourHrs = Number((totalLabourHrs + labourHrs).toFixed(2));

    // Technician Normal / Overtime tally (DAY = NORMAL, NIGHT = OVER TIME)
    for (const techName of rawNames) {
      if (!techMap.has(techName)) {
        techMap.set(techName, {
          normal: [0, 0, 0, 0, 0, 0, 0],
          overtime: [0, 0, 0, 0, 0, 0, 0],
        });
      }
      const entry = techMap.get(techName)!;
      if (shift === 'NIGHT') {
        entry.overtime[dayIndex] = Number((entry.overtime[dayIndex] + durationHrs).toFixed(2));
      } else {
        entry.normal[dayIndex] = Number((entry.normal[dayIndex] + durationHrs).toFixed(2));
      }
    }
  }

  // Sort each discipline group by ZM code then WO number/description for neat spreadsheet order
  const sortRows = (a: WeeklyScheduleRow, b: WeeklyScheduleRow) => {
    if (a.woTypeCode !== b.woTypeCode) return a.woTypeCode.localeCompare(b.woTypeCode);
    if (a.woNumber !== b.woNumber) return a.woNumber.localeCompare(b.woNumber);
    return a.description.localeCompare(b.description);
  };
  for (const g of dayGroups) {
    g.mechanical.sort(sortRows);
    g.electrical.sort(sortRows);
  }

  const technicianRows: TechnicianWeeklyHours[] = Array.from(techMap.entries())
    .map(([name, hrs]) => {
      const normalTotal = Number(hrs.normal.reduce((s, v) => s + v, 0).toFixed(2));
      const overtimeTotal = Number(hrs.overtime.reduce((s, v) => s + v, 0).toFixed(2));
      return {
        name,
        normalByDay: hrs.normal,
        overtimeByDay: hrs.overtime,
        normalTotal,
        overtimeTotal,
        grandTotal: Number((normalTotal + overtimeTotal).toFixed(2)),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    mondayYmd,
    sundayYmd,
    weekNumber,
    weekYear,
    weekInputValue,
    days,
    dayGroups,
    dailyPlanTotals,
    dailyLabourTotals,
    totalTasks,
    totalDurationHrs,
    totalLabourHrs,
    statusCounts,
    mechanicalCount,
    electricalCount,
    technicianRows,
  };
};
