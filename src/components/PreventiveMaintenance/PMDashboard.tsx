import React, { useState, useMemo, useEffect } from 'react';
import { 
  CalendarClock, 
  ShieldCheck, 
  Plus, 
  Play, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Phone, 
  Mail, 
  Building, 
  Calendar, 
  Layers, 
  User, 
  Tag, 
  ChevronRight,
  ChevronDown,
  Sparkles,
  Edit2,
  FileEdit,
  Trash2,
  Search,
  FileSpreadsheet,
  Filter,
  X,
  RotateCcw,
  FlaskConical,
  Package,
  Loader2
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import {
  PreventiveMaintenance,
  AMCContract,
  PMFrequency,
  PM_SEGREGATIONS,
  PMSegregationKey,
  getPMSegregation,
  comparePMSchedulesAscending,
  getColomboDateParts,
  computePMScheduleMetrics,
  computePMDispatchButtonState,
  PMDispatchStatusKey
} from '../../types';
import { CreatePMModal } from './CreatePMModal';
import { CreateAMCModal } from './CreateAMCModal';
import { BulkPMSheetModal } from './BulkPMSheetModal';

const formatDurationHrsMin = (hoursValue?: number): string => {
  const totalMinutes = Math.max(0, Math.round((Number(hoursValue) || 0) * 60));
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hrs).padStart(2, '0')}HRS ${String(mins).padStart(2, '0')}MIN`;
};

interface PMDashboardProps {
  onSelectWorkOrder?: (id: string) => void;
  onNavigateToWorkOrders?: () => void;
}

export const PMDashboard: React.FC<PMDashboardProps> = ({ 
  onSelectWorkOrder,
  onNavigateToWorkOrders 
}) => {
  const { 
    pmSchedules, 
    workOrders,
    amcContracts, 
    equipment,
    dispatchPMWorkOrder, 
    recordAMCVisit, 
    deletePMSchedule,
    currentRole
  } = useMaintenance();

  const getPMMachineNumbers = (pm: PreventiveMaintenance): string => {
    const ids = (pm.equipmentIds && pm.equipmentIds.length > 0)
      ? pm.equipmentIds
      : (pm.equipmentId ? [pm.equipmentId] : []);

    const resolvedCodes: string[] = [];

    ids.forEach(id => {
      const eq = equipment.find(e => e.id === id);
      if (eq?.code) {
        resolvedCodes.push(eq.code);
      } else if (id && id !== 'N/A' && id !== 'none' && id !== 'unassigned') {
        resolvedCodes.push(id);
      }
    });

    if (resolvedCodes.length === 0) {
      const names = (pm.equipmentNames && pm.equipmentNames.length > 0)
        ? pm.equipmentNames
        : (pm.equipmentName ? pm.equipmentName.split(',').map(s => s.trim()) : []);

      names.forEach(name => {
        if (!name || name === 'Primary Asset' || name === 'N/A') return;
        const eq = equipment.find(e => e.name.toLowerCase() === name.toLowerCase() || e.code.toLowerCase() === name.toLowerCase());
        if (eq?.code) {
          resolvedCodes.push(eq.code);
        } else {
          resolvedCodes.push(name);
        }
      });
    }

    return resolvedCodes.length > 0 ? resolvedCodes.join(', ') : 'N/A';
  };

  const getAMCMachineNumbers = (amc: AMCContract): string[] => {
    const ids = amc.coveredEquipmentIds || [];
    const resolvedCodes: string[] = [];

    ids.forEach(id => {
      const eq = equipment.find(e => e.id === id);
      if (eq?.code) {
        resolvedCodes.push(eq.code);
      } else if (id && id !== 'N/A' && id !== 'none' && id !== 'unassigned') {
        resolvedCodes.push(id);
      }
    });

    if (resolvedCodes.length === 0 && amc.coveredEquipmentNames && amc.coveredEquipmentNames.length > 0) {
      amc.coveredEquipmentNames.forEach(name => {
        if (!name || name === 'N/A') return;
        const eq = equipment.find(e => e.name.toLowerCase() === name.toLowerCase() || e.code.toLowerCase() === name.toLowerCase());
        if (eq?.code) {
          resolvedCodes.push(eq.code);
        } else {
          resolvedCodes.push(name);
        }
      });
    }

    return resolvedCodes.length > 0 ? resolvedCodes : ['N/A'];
  };

  const [activeTab, setActiveTab] = useState<'pm' | 'amc'>('pm');
  const [showCreatePM, setShowCreatePM] = useState(false);
  const [showBulkPMSheet, setShowBulkPMSheet] = useState(false);
  const [showCreateAMC, setShowCreateAMC] = useState(false);
  const [createPMKey, setCreatePMKey] = useState(0);
  const [createAMCKey, setCreateAMCKey] = useState(0);
  const [pmToEdit, setPmToEdit] = useState<PreventiveMaintenance | null>(null);
  const [pmToDelete, setPmToDelete] = useState<PreventiveMaintenance | null>(null);
  const [amcToEdit, setAmcToEdit] = useState<AMCContract | null>(null);
  const [frequencyFilter, setFrequencyFilter] = useState<string>('all');
  const [pmSearch, setPmSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [amcCoverageFilter, setAmcCoverageFilter] = useState<'all' | 'amc' | 'in_house'>('all');
  const [segregationFilter, setSegregationFilter] = useState<'all' | PMSegregationKey>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('all');
  const [showFilterDialog, setShowFilterDialog] = useState<boolean>(false);
  const [pmToDispatch, setPmToDispatch] = useState<PreventiveMaintenance | null>(null);
  const [dispatchScheduledDate, setDispatchScheduledDate] = useState<string>('');
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [colomboNow, setColomboNow] = useState<Date>(() => new Date());
  const [expandedSections, setExpandedSections] = useState<Record<PMSegregationKey, boolean>>({
    amc: true,
    w01: true,
    w02: true,
    other: true,
  });
  const [sectionMetricFilter, setSectionMetricFilter] = useState<Record<PMSegregationKey, 'all' | 'overdue' | 'due' | 'completed' | 'upcoming'>>({
    amc: 'all',
    w01: 'all',
    w02: 'all',
    other: 'all',
  });

  // Automatically refresh Asia/Colombo calendar date/month boundary without extra Firestore reads
  useEffect(() => {
    const syncClock = () => setColomboNow(new Date());
    const timer = window.setInterval(syncClock, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncClock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const colomboParts = useMemo(() => getColomboDateParts(colomboNow), [colomboNow]);
  const todayStr = colomboParts.ymd;

  const pmMetricsById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computePMScheduleMetrics>>();
    for (const pm of pmSchedules) {
      map.set(pm.id, computePMScheduleMetrics(pm, workOrders, todayStr));
    }
    return map;
  }, [pmSchedules, workOrders, todayStr]);

  const pmDispatchStateById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computePMDispatchButtonState>>();
    for (const pm of pmSchedules) {
      map.set(pm.id, computePMDispatchButtonState(pm, workOrders, colomboNow));
    }
    return map;
  }, [pmSchedules, workOrders, colomboNow]);

  const toggleSection = (key: PMSegregationKey) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectSectionMetric = (
    key: PMSegregationKey,
    metric: 'all' | 'overdue' | 'due' | 'completed' | 'upcoming'
  ) => {
    setSectionMetricFilter((prev) => ({
      ...prev,
      [key]: metric === 'all' ? 'all' : prev[key] === metric ? 'all' : metric,
    }));
    setExpandedSections((prev) => ({ ...prev, [key]: true }));
  };

  const normalizeFreq = (f: string): string => {
    const val = (f || '').trim().toLowerCase();
    if (val === '2-weekly' || val === 'biweekly') return 'bi-weekly';
    if (val === '3-monthly') return 'quarterly';
    if (val === '4-monthly' || val === '6-monthly') return 'semi-annual';
    if (val === 'yearly') return 'annually';
    return val;
  };

  const formatFreqLabel = (f: string): string => {
    const norm = normalizeFreq(f);
    switch (norm) {
      case 'daily': return 'Daily';
      case 'weekly': return 'Weekly';
      case 'bi-weekly': return 'Bi-Weekly';
      case 'monthly': return 'Monthly';
      case 'quarterly': return 'Quarterly';
      case 'semi-annual': return 'Semi-Annual';
      case 'annually': return 'Annually';
      case 'meter_hours': return 'Meter Hours';
      default: return f.toUpperCase();
    }
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (frequencyFilter !== 'all') count++;
    if (pmSearch.trim()) count++;
    if (statusFilter !== 'all') count++;
    if (amcCoverageFilter !== 'all') count++;
    if (segregationFilter !== 'all') count++;
    if (equipmentFilter !== 'all') count++;
    return count;
  }, [frequencyFilter, pmSearch, statusFilter, amcCoverageFilter, segregationFilter, equipmentFilter]);

  const handleClearFilters = () => {
    setFrequencyFilter('all');
    setPmSearch('');
    setStatusFilter('all');
    setAmcCoverageFilter('all');
    setSegregationFilter('all');
    setEquipmentFilter('all');
  };

  const filteredPM = useMemo(() => {
    return pmSchedules.filter(pm => {
      if (frequencyFilter !== 'all' && normalizeFreq(pm.frequency) !== frequencyFilter) {
        return false;
      }
      if (statusFilter === 'active' && !pm.active) {
        return false;
      }
      if (statusFilter === 'paused' && pm.active) {
        return false;
      }
      if (amcCoverageFilter === 'amc' && !pm.amcContractId) {
        return false;
      }
      if (amcCoverageFilter === 'in_house' && pm.amcContractId) {
        return false;
      }
      if (segregationFilter !== 'all' && getPMSegregation(pm.code, pm.amcContractId) !== segregationFilter) {
        return false;
      }
      if (equipmentFilter !== 'all') {
        const matchesEqId = pm.equipmentId === equipmentFilter || pm.equipmentIds?.includes(equipmentFilter);
        if (!matchesEqId) return false;
      }
      if (pmSearch.trim()) {
        const q = pmSearch.toLowerCase();
        const matchTitle = pm.title.toLowerCase().includes(q);
        const matchCode = pm.code.toLowerCase().includes(q);
        const matchPrimary = pm.equipmentName?.toLowerCase().includes(q);
        const matchAnyEq = pm.equipmentNames?.some(name => name.toLowerCase().includes(q));
        const matchTech = pm.assignedTechnicianName?.toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchPrimary && !matchAnyEq && !matchTech) {
          return false;
        }
      }
      return true;
    }).sort(comparePMSchedulesAscending);
  }, [pmSchedules, frequencyFilter, statusFilter, amcCoverageFilter, segregationFilter, equipmentFilter, pmSearch]);

  const segregatedGroups = useMemo(() => {
    const groups: Record<PMSegregationKey, PreventiveMaintenance[]> = {
      amc: [],
      w01: [],
      w02: [],
      other: [],
    };
    for (const pm of filteredPM) {
      groups[getPMSegregation(pm.code, pm.amcContractId)].push(pm);
    }
    return groups;
  }, [filteredPM]);

  const openDispatchDialog = (pm: PreventiveMaintenance) => {
    const dispatchState = pmDispatchStateById.get(pm.id) || computePMDispatchButtonState(pm, workOrders, colomboNow);
    if (dispatchState.disabled) return;
    const metrics = pmMetricsById.get(pm.id);
    const defaultDate = metrics?.nextServiceDate && metrics.nextServiceDate >= todayStr
      ? metrics.nextServiceDate
      : todayStr;
    setPmToDispatch(pm);
    setDispatchScheduledDate(defaultDate);
    setDispatchError(null);
  };

  const closeDispatchDialog = () => {
    if (isDispatching) return;
    setPmToDispatch(null);
    setDispatchScheduledDate('');
    setDispatchError(null);
  };

  const handleConfirmDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pmToDispatch || !dispatchScheduledDate || isDispatching) return;
    setIsDispatching(true);
    setDispatchError(null);
    try {
      await dispatchPMWorkOrder(pmToDispatch.id, dispatchScheduledDate);
      setPmToDispatch(null);
      setDispatchScheduledDate('');
    } catch (err) {
      setDispatchError(err instanceof Error ? err.message : 'Failed to dispatch PM work order. Please try again.');
    } finally {
      setIsDispatching(false);
    }
  };

  const getDispatchButtonClasses = (statusKey: PMDispatchStatusKey): string => {
    switch (statusKey) {
      case 'ready':
        return 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer text-[11px] px-1.5';
      case 'scheduled':
        // Light purple with increased transparency matching Scheduled task Start Job (bg-indigo-600)
        return 'bg-indigo-600/30 text-indigo-900 border border-indigo-400/50 cursor-not-allowed text-[11px] px-1.5';
      case 'in_progress':
        return 'bg-blue-500/20 text-blue-900 border border-blue-400/50 cursor-not-allowed text-[10px] px-1';
      case 'completed':
        return 'bg-emerald-500/20 text-emerald-900 border border-emerald-400/50 cursor-not-allowed text-[11px] px-1';
      case 'closed':
        return 'bg-slate-200/70 text-slate-600 border border-slate-300/80 cursor-not-allowed text-[11px] px-1.5';
      case 'paused':
      default:
        return 'bg-slate-200/60 text-slate-500 border border-slate-300/70 cursor-not-allowed text-[11px] px-1.5';
    }
  };

  return (
    <div className="space-y-6">
      {/* Primary Sub-Tabs & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 gap-3 pb-0">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveTab('pm')}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'pm'
                ? 'border-emerald-600 text-emerald-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            <span>Preventive Schedules ({pmSchedules.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('amc')}
            className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'amc'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Annual Maintenance Contracts ({amcContracts.length})</span>
          </button>
        </div>

        {currentRole !== 'operator' && (
          <div className="flex items-center gap-2 pb-2.5">
            {activeTab === 'pm' ? (
              <>
                <button
                  id="btn-bulk-pm-sheet"
                  onClick={() => setShowBulkPMSheet(true)}
                  className="flex items-center gap-1.5 bg-white border border-emerald-600 text-emerald-700 hover:bg-emerald-50 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                  title="Add multiple PM routines in an Excel spreadsheet form"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Bulk Add (Excel Sheet)</span>
                </button>
                <button
                  id="btn-add-pm-routine"
                  onClick={() => {
                    setPmToEdit(null);
                    setCreatePMKey(k => k + 1);
                    setShowCreatePM(true);
                  }}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" /> New PM Routine
                </button>
              </>
            ) : (
              <button
                id="btn-add-amc-contract"
                onClick={() => {
                  setAmcToEdit(null);
                  setCreateAMCKey(k => k + 1);
                  setShowCreateAMC(true);
                }}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" /> Register AMC Contract
              </button>
            )}
          </div>
        )}
      </div>

      {/* ===================== TAB 1: PREVENTIVE MAINTENANCE ===================== */}
      {activeTab === 'pm' && (
        <div className="space-y-4">
          {/* Single Filter Button */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                id="btn-pm-filter-dialog"
                type="button"
                onClick={() => setShowFilterDialog(true)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  activeFilterCount > 0
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs ring-1 ring-emerald-300'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
                }`}
              >
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                <span>Filter Schedules</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white leading-none">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                  title="Clear all active filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {activeFilterCount > 0 && (
              <span className="text-xs text-slate-500 font-medium">
                Showing {filteredPM.length} of {pmSchedules.length} routines
              </span>
            )}
          </div>

          {/* PM Grid */}
          {filteredPM.length === 0 ? (
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-12 text-center">
              <CalendarClock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">No Preventive Maintenance Routines</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {pmSchedules.length === 0
                  ? 'Set up recurring maintenance schedules to prevent breakdowns, automate inspection checkups, and ensure reliability.'
                  : 'No PM routines match your selected frequency filter.'}
              </p>
              {pmSchedules.length === 0 && (
                <div className="mt-4 flex items-center justify-center gap-2.5 flex-wrap">
                  <button
                    onClick={() => {
                      setPmToEdit(null);
                      setCreatePMKey(k => k + 1);
                      setShowCreatePM(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create PM Routine</span>
                  </button>
                  <button
                    onClick={() => setShowBulkPMSheet(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-emerald-600 hover:bg-emerald-50 text-emerald-700 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <span>Bulk Add (Excel Sheet)</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {([
                {
                  key: 'amc' as PMSegregationKey,
                  title: 'AMC Covered Preventive Maintenance',
                  icon: <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />,
                  items: segregatedGroups.amc,
                },
                {
                  key: 'w01' as PMSegregationKey,
                  title: 'Laboratory Machines Preventive Maintenance',
                  icon: <FlaskConical className="w-4 h-4 text-emerald-600 shrink-0" />,
                  items: segregatedGroups.w01,
                },
                {
                  key: 'w02' as PMSegregationKey,
                  title: 'Stores Machine Preventive Maintenance',
                  icon: <Package className="w-4 h-4 text-amber-600 shrink-0" />,
                  items: segregatedGroups.w02,
                },
                {
                  key: 'other' as PMSegregationKey,
                  title: 'Other Preventive Maintenance Schedules',
                  icon: <CalendarClock className="w-4 h-4 text-slate-500 shrink-0" />,
                  items: segregatedGroups.other,
                },
              ])
                .filter((section) => {
                  if (segregationFilter !== 'all') {
                    return section.key === segregationFilter;
                  }
                  if (section.key === 'other') {
                    return section.items.length > 0;
                  }
                  return section.items.length > 0 || activeFilterCount === 0;
                })
                .map((section) => {
                  const isExpanded = expandedSections[section.key];
                  const activeMetric = sectionMetricFilter[section.key];

                  let overdueCount = 0;
                  let dueCount = 0;
                  let completedCount = 0;
                  let upcomingCount = 0;

                  const itemMeta = section.items.map((pm) => {
                    const flags = pmMetricsById.get(pm.id) || computePMScheduleMetrics(pm, workOrders, todayStr);
                    if (flags.isOverdue) overdueCount++;
                    if (flags.isDue) dueCount++;
                    if (flags.isCompleted) completedCount++;
                    if (flags.isUpcoming) upcomingCount++;
                    return { pm, flags };
                  });

                  const visibleItems = itemMeta.filter(({ flags }) => {
                    if (activeMetric === 'overdue') return flags.isOverdue;
                    if (activeMetric === 'due') return flags.isDue;
                    if (activeMetric === 'completed') return flags.isCompleted;
                    if (activeMetric === 'upcoming') return flags.isUpcoming;
                    return true;
                  });

                  const metrics = [
                    { key: 'all' as const, label: 'All', count: section.items.length, widthClass: 'w-[72px]' },
                    { key: 'overdue' as const, label: 'Overdue', count: overdueCount, widthClass: 'w-[98px]' },
                    { key: 'due' as const, label: 'Due', count: dueCount, widthClass: 'w-[76px]' },
                    { key: 'completed' as const, label: 'Completed', count: completedCount, widthClass: 'w-[112px]' },
                    { key: 'upcoming' as const, label: 'Upcoming', count: upcomingCount, widthClass: 'w-[106px]' },
                  ];

                  return (
                    <div
                      key={section.key}
                      id={`section-pm-${section.key}`}
                      className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden"
                    >
                      {/* Category Header (grid matches row columns so counts align with Lead Technician) */}
                      <div
                        className={`bg-slate-50/80 min-h-[35px] xl:h-[35px] px-4 py-1 xl:py-0 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1.5 items-center content-center w-full ${
                          isExpanded ? 'border-b border-slate-200' : ''
                        }`}
                      >
                        <div
                          onClick={() => toggleSection(section.key)}
                          className="col-span-1 xl:col-start-1 flex items-center gap-2 text-left min-w-0 cursor-pointer"
                        >
                          {section.icon}
                          <h3 className="text-[14px] font-bold text-slate-900 truncate">{section.title}</h3>
                        </div>

                        {/* Header Filter Counts (fixed-width plain text spans aligned with Lead Technician) + far-right Expand/Collapse toggle */}
                        <div className="col-span-1 xl:col-start-2 xl:w-[632px] xl:pl-6 xl:border-l xl:border-transparent flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 text-[11px] shrink-0">
                          <div className="flex flex-wrap xl:flex-nowrap items-center gap-3">
                            {metrics.map((m) => {
                              const isSelected = activeMetric === m.key && m.key !== 'all';
                              return (
                                <span
                                  key={m.key}
                                  onClick={() => handleSelectSectionMetric(section.key, m.key)}
                                  className={`${m.widthClass} shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer select-none ${
                                    isSelected ? 'underline decoration-slate-400 underline-offset-2' : ''
                                  }`}
                                  title={`Show ${m.label.toLowerCase()} schedules in ${section.title}`}
                                >
                                  <span className="font-bold text-slate-400">{m.label}</span>
                                  <span className="font-bold text-[#000000] tabular-nums w-[28px] inline-block text-left">{m.count}</span>
                                </span>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleSection(section.key)}
                            className="w-6 h-6 shrink-0 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded transition-colors cursor-pointer"
                            aria-expanded={isExpanded}
                            title={isExpanded ? 'Collapse section' : 'Expand section'}
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Row-wise PM entries list (collapsible) */}
                      {isExpanded && (
                        visibleItems.length === 0 ? (
                          <div className="px-4 py-3 text-xs text-slate-400">
                            {section.items.length === 0
                              ? 'No schedules in this segregation yet.'
                              : `No ${activeMetric} schedules in this segregation.`}
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-200">
                            {visibleItems.map(({ pm, flags }) => {
                              const dispatchState =
                                pmDispatchStateById.get(pm.id) ||
                                computePMDispatchButtonState(pm, workOrders, colomboNow);
                              const isRowDispatching = isDispatching && pmToDispatch?.id === pm.id;

                              return (
                                <div
                                  key={pm.id}
                                  id={`pm-schedule-row-${pm.id}`}
                                  className="min-h-[41px] xl:h-[41px] px-4 py-0.5 hover:bg-slate-50 transition-colors grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 items-center content-center w-full"
                                >
                                  {/* Left Column: Code, Title, Frequency & Equipment Details */}
                                  <div className="col-span-1 xl:col-start-1 xl:row-start-1 xl:row-span-2 space-y-0.5 xl:h-[35.5px] flex flex-col justify-center w-full max-w-[775px] min-w-0 self-center font-sans">
                                    <div className="flex items-center gap-2 h-[18px] text-[12px]">
                                      <span className="h-[18px] inline-flex items-center font-sans font-bold text-[12px] text-[#000000] leading-none">
                                        {pm.code}
                                      </span>
                                      <span className="h-[18px] inline-flex items-center justify-center text-slate-300 select-none text-[12px] leading-none" aria-hidden="true">
                                        |
                                      </span>
                                      <h3 className="h-[18px] inline-flex items-center font-sans font-bold text-[12px] text-slate-900 tracking-tight leading-none truncate">
                                        {pm.title}
                                      </h3>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-4 text-[9px] h-[12.5px] leading-none font-sans text-slate-500">
                                      <span className="flex items-center gap-1 min-w-0">
                                        <Layers className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                        <span className="font-bold text-[#90a1b9]">
                                          {getPMMachineNumbers(pm)}
                                        </span>
                                      </span>
                                      <span>•</span>
                                      <span className="font-bold text-[#90a1b9]">
                                        {formatFreqLabel(pm.frequency)}
                                      </span>
                                      {pm.amcContractId && (
                                        <>
                                          <span>•</span>
                                          <span className="font-bold text-[#90a1b9]">
                                            AMC Covered
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  {/* Middle / Right Column: Fixed widths matching section header alignment */}
                                  <div className="col-span-1 xl:col-start-2 xl:row-start-1 xl:row-span-2 xl:self-center xl:w-[632px] flex flex-wrap xl:flex-nowrap items-center gap-4 sm:gap-5 text-[11px] text-slate-600 shrink-0 xl:pl-6 xl:border-l xl:border-slate-200">
                                    {/* Assigned Lead Technician */}
                                    <div className="w-[130px] shrink-0">
                                      <span className="text-[11px] font-bold text-slate-400 block leading-tight mb-0.5 whitespace-nowrap">Lead Technician</span>
                                      <div className="flex items-center gap-1.5 font-medium text-slate-800 leading-tight min-w-0">
                                        <User className="w-3 h-3 text-slate-400 shrink-0" />
                                        <span className="truncate font-bold">
                                          {pm.assignedTechnicianName || 'Unassigned'}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Duration */}
                                    <div className="w-[96px] shrink-0">
                                      <span className="text-[11px] font-bold text-slate-400 block leading-tight mb-0.5 whitespace-nowrap">Duration</span>
                                      <div className="flex items-center gap-1.5 font-medium text-slate-800 leading-tight">
                                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                        <span className="font-bold text-[#000000] whitespace-nowrap">
                                          {formatDurationHrsMin(pm.estimatedDurationHours || 0)}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Last Service Date */}
                                    <div className="w-[92px] shrink-0">
                                      <span className="text-[11px] font-bold text-slate-400 block leading-tight mb-0.5 whitespace-nowrap">Last Service Date</span>
                                      <div className="flex items-center gap-1.5 font-medium text-slate-800 leading-tight">
                                        <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                                        <span className="font-bold text-[#000000] whitespace-nowrap">
                                          {flags.lastServiceDate || '—'}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Next Service Date */}
                                    <div className="w-[92px] shrink-0">
                                      <span className="text-[11px] font-bold text-slate-400 block leading-tight mb-0.5 whitespace-nowrap">Next Service Date</span>
                                      <div className="flex items-center gap-1.5 font-medium text-slate-800 leading-tight">
                                        <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                                        <span className="font-bold text-[#000000] whitespace-nowrap" style={{ fontWeight: 'bold' }}>
                                          {flags.nextServiceDate || '—'}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Actions: Dispatch, Edit & Delete */}
                                    <div className="w-[117px] shrink-0 flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={dispatchState.disabled || isRowDispatching}
                                        onClick={() => openDispatchDialog(pm)}
                                        className={`w-[65px] py-0.5 rounded font-semibold transition-colors flex items-center justify-center whitespace-nowrap ${getDispatchButtonClasses(dispatchState.statusKey)}`}
                                        title={dispatchState.tooltip}
                                        aria-disabled={dispatchState.disabled || isRowDispatching}
                                      >
                                        {isRowDispatching ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          dispatchState.label
                                        )}
                                      </button>

                                      <div className="w-5 h-5 shrink-0 flex items-center justify-center">
                                        {currentRole !== 'operator' && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setPmToEdit(pm);
                                              setShowCreatePM(true);
                                            }}
                                            className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
                                            title={`Edit schedule ${pm.code}`}
                                          >
                                            <FileEdit className="w-3 h-3" />
                                          </button>
                                        )}
                                      </div>

                                      <div className="w-5 h-5 shrink-0 flex items-center justify-center">
                                        {currentRole !== 'operator' && (
                                          <button
                                            type="button"
                                            onClick={() => setPmToDelete(pm)}
                                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                                            title={`Delete schedule ${pm.code}`}
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )
                      )}
                    </div>
                  );
                })}
            </div>
          )}
      </div>
    )}

      {/* ===================== TAB 2: ANNUAL MAINTENANCE CONTRACTS ===================== */}
      {activeTab === 'amc' && (
        <div className="space-y-4">
          <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-lg flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
            <div className="text-xs text-indigo-900">
              <h4 className="font-bold text-sm text-indigo-950 mb-0.5">
                Active Vendor SLAs & Coverage Assurance
              </h4>
              <p>
                All AMC contracts are tied to critical facility machinery. Automatic triggers dispatch vendor technicians 
                prior to scheduled quarterly visits and monitor vendor response time against committed SLAs.
              </p>
            </div>
          </div>

          {amcContracts.length === 0 ? (
            <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-12 text-center">
              <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">No Annual Maintenance Contracts</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No active vendor service level agreements registered. Add equipment warranty and vendor AMC contracts to monitor scheduled quarterly visits and response SLAs.
              </p>
              <button
                onClick={() => {
                  setAmcToEdit(null);
                  setShowCreateAMC(true);
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Register First AMC Contract</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {amcContracts.map((amc) => {
              const visitPct = amc.scheduledVisitsPerYear > 0 
                ? Math.round((amc.completedVisits / amc.scheduledVisitsPerYear) * 100) 
                : 0;

              const statusBadge: Record<AMCContract['status'], { label: string; style: string }> = {
                active: { label: 'Active Contract', style: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
                expiring_soon: { label: 'Expiring Soon (<30d)', style: 'bg-amber-100 text-amber-800 border-amber-300 font-bold' },
                expired: { label: 'Expired', style: 'bg-rose-100 text-rose-800 border-rose-300' },
                terminated: { label: 'Terminated', style: 'bg-slate-100 text-slate-800 border-slate-300' }
              };

              return (
                <div
                  key={amc.id}
                  className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-xs font-bold text-slate-500 block mb-0.5">
                          {amc.contractNumber}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900 leading-snug truncate">
                          {amc.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${statusBadge[amc.status].style}`}>
                          {statusBadge[amc.status].label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAmcToEdit(amc);
                            setShowCreateAMC(true);
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          title={`Edit ${amc.contractNumber}`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded border border-slate-200 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                        <Building className="w-3.5 h-3.5 text-slate-400" />
                        <span>{amc.vendorName}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600 text-[11px]">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{amc.contactPerson}</span>
                      </div>
                      <div className="flex items-center gap-3 text-slate-500 text-[11px] pt-1">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {amc.contactPhone}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {amc.contactEmail}
                        </span>
                      </div>
                    </div>

                    {/* Progress of Scheduled Visits */}
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-600">Servicing Visits Progress</span>
                        <span className="font-bold text-slate-900">
                          {amc.completedVisits} of {amc.scheduledVisitsPerYear} ({visitPct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div 
                          className="bg-indigo-600 h-2 rounded-full transition-all"
                          style={{ width: `${visitPct}%` }}
                        />
                      </div>
                    </div>

                    {/* SLA & Costs */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-50 p-2 rounded border border-slate-200">
                        <span className="text-[10px] text-slate-400 block">SLA Response</span>
                        <strong className="text-slate-900 text-sm">{amc.slaResponseHours} Hours Max</strong>
                      </div>
                      <div className="bg-slate-50 p-2 rounded border border-slate-200">
                        <span className="text-[10px] text-slate-400 block">Annual Value</span>
                        <strong className="text-emerald-700 text-sm">${amc.annualCost.toLocaleString()}</strong>
                      </div>
                    </div>

                    {/* Scope text */}
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Scope of Work</span>
                      <p className="text-xs text-slate-600 line-clamp-3 bg-slate-50 p-2 rounded border border-slate-200">
                        {amc.scopeOfWork}
                      </p>
                    </div>

                    {/* Covered equipment tags */}
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Covered Machines</span>
                      <div className="flex flex-wrap gap-1">
                        {getAMCMachineNumbers(amc).map((code, i) => (
                          <span key={i} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 font-bold">
                            {code}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">
                      Next visit: <strong className="text-slate-800">{amc.nextVisitDate}</strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAmcToEdit(amc);
                          setShowCreateAMC(true);
                        }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold border border-slate-200 flex items-center gap-1 transition-colors"
                        title="Edit AMC contract details"
                      >
                        <Edit2 className="w-3 h-3" /> Edit
                      </button>

                      <button
                        onClick={() => recordAMCVisit(amc.id)}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded text-xs font-semibold border border-indigo-200 transition-colors"
                      >
                        Record Visit +1
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    )}

      {/* Modals */}
      <BulkPMSheetModal
        isOpen={showBulkPMSheet}
        onClose={() => setShowBulkPMSheet(false)}
      />
      <CreatePMModal
        key={pmToEdit ? `edit-${pmToEdit.id}` : `create-pm-${createPMKey}`}
        isOpen={showCreatePM}
        onClose={() => {
          setShowCreatePM(false);
          setPmToEdit(null);
        }}
        pmToEdit={pmToEdit}
      />
      <CreateAMCModal
        key={amcToEdit ? `edit-${amcToEdit.id}` : `create-amc-${createAMCKey}`}
        isOpen={showCreateAMC}
        onClose={() => {
          setShowCreateAMC(false);
          setAmcToEdit(null);
        }}
        amcToEdit={amcToEdit}
      />

      {/* PM Work Order Dispatch Confirmation Modal */}
      {pmToDispatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={closeDispatchDialog}
        >
          <form
            onSubmit={handleConfirmDispatch}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pm-dispatch-dialog-title"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <h3 id="pm-dispatch-dialog-title" className="text-sm font-bold text-slate-900">
                    Confirm PM Dispatch
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Cycle: {colomboParts.monthKey} (Asia/Colombo)
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDispatching}
                onClick={closeDispatchDialog}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    PM WO Number
                  </span>
                  <span className="font-mono font-bold text-sm text-slate-900">
                    {pmToDispatch.code}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Equipment Description
                  </span>
                  <p className="font-semibold text-slate-800 leading-snug">
                    {pmToDispatch.title}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {getPMMachineNumbers(pmToDispatch)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pm-dispatch-date"
                  className="text-xs font-bold text-slate-700 block"
                >
                  Scheduling Date <span className="text-rose-500">*</span>
                </label>
                <input
                  id="pm-dispatch-date"
                  type="date"
                  required
                  disabled={isDispatching}
                  value={dispatchScheduledDate}
                  onChange={(e) => {
                    setDispatchScheduledDate(e.target.value);
                    setDispatchError(null);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:opacity-60"
                />
              </div>

              {dispatchError && (
                <div className="bg-rose-50 border border-rose-200 rounded-lg p-2.5 text-[11px] text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="font-medium leading-snug">{dispatchError}</span>
                </div>
              )}
            </div>

            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDispatching}
                onClick={closeDispatchDialog}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!dispatchScheduledDate || isDispatching}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/40 disabled:cursor-not-allowed text-white rounded-lg font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
              >
                {isDispatching && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isDispatching ? 'Dispatching...' : 'Confirm Dispatch'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete PM Schedule Confirmation Modal */}
      {pmToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-5">
              <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Delete Preventive Schedule?</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Are you sure you want to permanently delete schedule <strong className="font-semibold text-slate-900">{pmToDelete.code} - {pmToDelete.title}</strong>?
              </p>
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-[11px] text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>This action cannot be undone. Routine maintenance triggers and checklist configurations for this schedule will be permanently deleted.</span>
              </div>
            </div>
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPmToDelete(null)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePMSchedule(pmToDelete.id);
                  setPmToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Schedule</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Dialog Box */}
      {showFilterDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div 
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
          >
            {/* Dialog Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Filter className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Filter PM Schedules</h3>
                  <p className="text-[11px] text-slate-500">Refine recurring maintenance routines</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFilterDialog(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Dialog Body */}
            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Search Routine, Code or Machinery */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Search Query
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by code, title, machine asset, or technician..."
                    value={pmSearch}
                    onChange={(e) => setPmSearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                  {pmSearch && (
                    <button
                      type="button"
                      onClick={() => setPmSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Segregation Filter */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Segregation
                </label>
                <select
                  value={segregationFilter}
                  onChange={(e) => setSegregationFilter(e.target.value as 'all' | PMSegregationKey)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="all">All Segregations</option>
                  {PM_SEGREGATIONS.map((seg) => (
                    <option key={seg.key} value={seg.key}>
                      {seg.codePrefix} — {seg.label}
                    </option>
                  ))}
                  {segregatedGroups.other.length > 0 && (
                    <option value="other">Other Preventive Maintenance Schedules</option>
                  )}
                </select>
              </div>

              {/* Frequency Filtering */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Frequency
                  </label>
                  {frequencyFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setFrequencyFilter('all')}
                      className="text-[11px] text-emerald-600 hover:underline"
                    >
                      Reset to All
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {[
                    { key: 'all', label: 'ALL' },
                    { key: 'daily', label: 'DAILY' },
                    { key: 'weekly', label: 'WEEKLY' },
                    { key: 'bi-weekly', label: 'BI-WEEKLY' },
                    { key: 'monthly', label: 'MONTHLY' },
                    { key: 'quarterly', label: 'QUARTERLY' },
                    { key: 'semi-annual', label: 'SEMI-ANNUAL' },
                    { key: 'annually', label: 'ANNUALLY' },
                    { key: 'meter_hours', label: 'METER HOURS' }
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setFrequencyFilter(item.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all text-center ${
                        frequencyFilter === item.key
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Schedule Status & AMC Coverage */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Status */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Schedule Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="all">All (Active & Paused)</option>
                    <option value="active">Active Only</option>
                    <option value="paused">Paused Only</option>
                  </select>
                </div>

                {/* AMC Contract Coverage */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    AMC Coverage
                  </label>
                  <select
                    value={amcCoverageFilter}
                    onChange={(e) => setAmcCoverageFilter(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="all">All Coverage</option>
                    <option value="amc">AMC Covered Only</option>
                    <option value="in_house">In-House Only</option>
                  </select>
                </div>
              </div>

              {/* Machinery / Equipment Filter */}
              {equipment.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Target Machine / Equipment
                  </label>
                  <select
                    value={equipmentFilter}
                    onChange={(e) => setEquipmentFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="all">All Machines & Assets</option>
                    {equipment.map(eq => (
                      <option key={eq.id} value={eq.id}>
                        {eq.code} - {eq.name} ({eq.location})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Dialog Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All</span>
              </button>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold text-slate-600">
                  {filteredPM.length} schedule(s) match
                </span>
                <button
                  type="button"
                  onClick={() => setShowFilterDialog(false)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  Apply & Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
