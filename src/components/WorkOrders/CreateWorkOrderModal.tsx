import React, { useState, useEffect } from 'react';
import { 
  X, 
  Wrench, 
  Plus, 
  Trash2, 
  Calendar, 
  AlertTriangle, 
  Layers, 
  User, 
  Bookmark, 
  FileEdit, 
  AlertCircle, 
  Check, 
  ArrowLeft,
  Clock, 
  DollarSign, 
  ListChecks, 
  Package, 
  Boxes, 
  FileText, 
  CalendarClock, 
  Sparkles, 
  CheckCircle2, 
  Info, 
  MapPin, 
  ShieldAlert,
  ChevronRight,
  Activity,
  PlusCircle,
  Coins
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { Priority, MaintenanceType, WorkOrder, PartUsed } from '../../types';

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

interface CreateWorkOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrderToEdit?: WorkOrder | null;
}

type TabType = 'details' | 'tasks' | 'materials' | 'schedule';

export const CreateWorkOrderModal: React.FC<CreateWorkOrderModalProps> = ({ 
  isOpen, 
  onClose,
  workOrderToEdit 
}) => {
  const { 
    workOrders,
    equipment, 
    technicians, 
    spareParts, 
    createWorkOrder, 
    updateWorkOrder, 
    deleteWorkOrder, 
    updateWorkOrderStatus, 
    currentRole,
    currency,
    formatCurrency
  } = useMaintenance();

  // Active Tab state
  const [activeTab, setActiveTab] = useState<TabType>('details');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [validationError, setValidationError] = useState('');

  // Tab 1: Details state
  const [workOrderNumber, setWorkOrderNumber] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState('N/A');
  const [customEquipmentName, setCustomEquipmentName] = useState('');
  const [customEquipmentLocation, setCustomEquipmentLocation] = useState('General Facility');
  const [priority, setPriority] = useState<Priority>('medium');
  const [type, setType] = useState<MaintenanceType>('corrective');
  const [failureCause, setFailureCause] = useState('Mechanical Wear & Tear');

  // Tab 2: Task List state
  const [checklistItems, setChecklistItems] = useState<string[]>([
    'Verify lockout / tagout (LOTO) safety isolation',
    'Perform initial diagnostic assessment & telemetry inspection',
    'Execute corrective repair / component replacement',
    'Conduct post-service operational calibration & functional load testing'
  ]);
  const [newChecklistText, setNewChecklistText] = useState('');

  // Tab 3: Material List state
  const [plannedParts, setPlannedParts] = useState<PartUsed[]>([]);
  const [selectedSparePartId, setSelectedSparePartId] = useState('');
  const [partQuantity, setPartQuantity] = useState(1);
  const [customPartName, setCustomPartName] = useState('');
  const [customPartSku, setCustomPartSku] = useState('');
  const [customPartCost, setCustomPartCost] = useState(25);

  // Tab 4: Plan & Schedule state
  const [assignedTechIds, setAssignedTechIds] = useState<string[]>([]);
  const [scheduledStartDate, setScheduledStartDate] = useState(() => getTodayStr());
  const [scheduledDueDate, setScheduledDueDate] = useState(() => {
    const d = parseLocalISODate(getTodayStr());
    d.setDate(d.getDate() + 2);
    return toISODateStr(d);
  });
  const [estimatedHours, setEstimatedHours] = useState(3);
  const [planStageChoice, setPlanStageChoice] = useState<'draft' | 'scheduled'>('scheduled');

  // Populate form if editing an existing work order
  useEffect(() => {
    if (workOrderToEdit) {
      let codeToUse = workOrderToEdit.code || '';
      if (codeToUse.startsWith('WO-')) {
        codeToUse = codeToUse.replace(/^WO-/, 'WO/').replace(/-/, '/');
      }
      setWorkOrderNumber(codeToUse);
      setTitle(workOrderToEdit.title || '');
      setDescription(workOrderToEdit.description || '');
      setSelectedEquipmentId(workOrderToEdit.equipmentId || (workOrderToEdit.equipmentName === 'N/A' ? 'N/A' : 'N/A'));
      setCustomEquipmentName(workOrderToEdit.equipmentName === 'N/A' ? '' : (workOrderToEdit.equipmentName || ''));
      setCustomEquipmentLocation(workOrderToEdit.equipmentLocation || 'General Facility');
      setPriority(workOrderToEdit.priority || 'medium');
      setType(workOrderToEdit.type || 'corrective');
      setFailureCause(workOrderToEdit.failureCause || 'Mechanical Wear & Tear');
      setAssignedTechIds(workOrderToEdit.assignedTechnicianIds || []);
      setScheduledStartDate(workOrderToEdit.scheduledStartDate || getTodayStr());
      const fallbackDue = parseLocalISODate(getTodayStr());
      fallbackDue.setDate(fallbackDue.getDate() + 2);
      setScheduledDueDate(workOrderToEdit.scheduledDueDate || toISODateStr(fallbackDue));
      setEstimatedHours(workOrderToEdit.estimatedHours || 2);
      setPlanStageChoice(workOrderToEdit.status === 'draft' ? 'draft' : 'scheduled');
      
      setChecklistItems(workOrderToEdit.checklist?.map(c => c.title) || [
        'Verify lockout / tagout (LOTO) safety isolation',
        'Perform diagnostic inspection'
      ]);

      if (workOrderToEdit.partsUsed && workOrderToEdit.partsUsed.length > 0) {
        setPlannedParts([...workOrderToEdit.partsUsed]);
      } else {
        setPlannedParts([]);
      }
      
      setValidationError('');
      setActiveTab('details');
    } else if (isOpen) {
      // Open form completely fresh on create
      const todayIso = getTodayStr();
      const currentYear = parseLocalISODate(todayIso).getFullYear();
      let maxNum = 0;
      for (const wo of (workOrders || [])) {
        if (!wo.code) continue;
        const match = wo.code.match(/WO[/-]\d{4}[/-](\d+)/i) || wo.code.match(/(\d+)$/);
        if (match) {
          const parsed = parseInt(match[1], 10);
          if (!isNaN(parsed) && parsed > maxNum) {
            maxNum = parsed;
          }
        }
      }
      const nextNum = maxNum > 0 ? maxNum + 1 : ((workOrders?.length || 0) > 0 ? (workOrders?.length || 0) + 1 : 1);
      const dueRaw = parseLocalISODate(todayIso);
      dueRaw.setDate(dueRaw.getDate() + 2);
      const dueIso = toISODateStr(dueRaw);

      setWorkOrderNumber(`WO/${currentYear}/${String(nextNum).padStart(3, '0')}`);
      setTitle('');
      setDescription('');
      setSelectedEquipmentId('N/A');
      setCustomEquipmentName('');
      setCustomEquipmentLocation('General Facility');
      setPriority('medium');
      setType('corrective');
      setFailureCause('Mechanical Wear & Tear');
      setAssignedTechIds([]);
      setScheduledStartDate(todayIso);
      setScheduledDueDate(dueIso);
      setEstimatedHours(3);
      setPlanStageChoice('scheduled');
      setChecklistItems([
        'Verify lockout / tagout (LOTO) safety isolation',
        'Perform initial diagnostic assessment & telemetry inspection',
        'Execute corrective repair / component replacement',
        'Conduct post-service operational calibration & functional load testing'
      ]);
      setNewChecklistText('');
      setPlannedParts([]);
      setSelectedSparePartId('');
      setPartQuantity(1);
      setCustomPartName('');
      setCustomPartSku('');
      setCustomPartCost(25);
      setValidationError('');
      setActiveTab('details');
    }
  }, [workOrderToEdit, isOpen]);

  if (!isOpen) return null;

  // Selected Equipment metadata
  const selectedEquipment = equipment.find(e => e.id === selectedEquipmentId);

  // Financial calculations - only cost of materials is necessary
  const totalMaterialsCost = plannedParts.reduce((sum, item) => sum + (item.totalCost || 0), 0);
  const totalEstimatedCost = totalMaterialsCost;

  // Task Handlers
  const handleAddChecklist = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newChecklistText.trim()) return;
    setChecklistItems([...checklistItems, newChecklistText.trim()]);
    setNewChecklistText('');
  };

  const handleRemoveChecklist = (index: number) => {
    setChecklistItems(checklistItems.filter((_, i) => i !== index));
  };

  const handleApplyPresetTemplate = (templateType: 'pm' | 'corrective' | 'safety' | 'electrical') => {
    const presets: Record<string, string[]> = {
      pm: [
        'Perform visual inspection for physical cracks, leaks & excessive vibration',
        'Check fluid levels, lubrication reservoirs & grease bearing assemblies',
        'Inspect drive belts, chains & tensioner alignment',
        'Verify motor current draw and terminal temperature baseline',
        'Clean air intake filters and blow out cooling fan fins',
        'Record final telemetry & operating hours meter reading'
      ],
      corrective: [
        'Secure work perimeter and execute Lockout / Tagout (LOTO)',
        'Isolate pneumatic, hydraulic and electrical energy sources',
        'Disassemble damaged housing and remove worn/failed components',
        'Mount replacement spare parts and torque to manufacturer specification',
        'Restore utility feeds and perform controlled rotational jog test',
        'Clean workspace and sign off equipment operational turnover'
      ],
      safety: [
        'Inspect emergency stop push-buttons and safety interlock switches',
        'Check grounding conductors, earthing straps and cable insulation',
        'Test pressure relief valves and overpressure blow-off ports',
        'Verify fire suppression clearance and spill containment integrity',
        'Ensure safety guarding and Lexan shields are firmly bolted'
      ],
      electrical: [
        'De-energize main distribution breaker and verify zero energy with multi-meter',
        'Inspect contactor contacts for pitting and vacuum dust from panel',
        'Perform insulation resistance (Megger) test on motor stator windings',
        'Check control cabinet ventilation fans and ambient temperature sensors',
        'Re-torque screw terminal connections to prevent thermal hot spots'
      ]
    };

    const newSteps = presets[templateType] || [];
    setChecklistItems(prev => Array.from(new Set([...prev, ...newSteps])));
  };

  // Material Handlers
  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSparePartId === '__custom__') {
      if (!customPartName.trim()) return;
      const unitCost = Number(customPartCost) || 0;
      const qty = Math.max(1, Number(partQuantity) || 1);
      const newPart: PartUsed = {
        partId: `cust-${Date.now()}`,
        partName: customPartName.trim(),
        sku: customPartSku.trim() || `GEN-${Math.floor(1000 + Math.random() * 9000)}`,
        quantity: qty,
        unitCost,
        totalCost: qty * unitCost
      };
      setPlannedParts([...plannedParts, newPart]);
      setCustomPartName('');
      setCustomPartSku('');
      setCustomPartCost(25);
      setPartQuantity(1);
    } else {
      const part = spareParts.find(p => p.id === selectedSparePartId);
      if (!part) return;

      const qty = Math.max(1, Number(partQuantity) || 1);
      const existingIdx = plannedParts.findIndex(p => p.partId === part.id);
      if (existingIdx >= 0) {
        const updated = [...plannedParts];
        const newQty = updated[existingIdx].quantity + qty;
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: newQty,
          totalCost: newQty * updated[existingIdx].unitCost
        };
        setPlannedParts(updated);
      } else {
        const newPart: PartUsed = {
          partId: part.id,
          partName: part.name,
          sku: part.sku,
          quantity: qty,
          unitCost: part.unitCost,
          totalCost: qty * part.unitCost
        };
        setPlannedParts([...plannedParts, newPart]);
      }
      setSelectedSparePartId('');
      setPartQuantity(1);
    }
  };

  const handleRemoveMaterial = (index: number) => {
    setPlannedParts(plannedParts.filter((_, i) => i !== index));
  };

  const handleUpdateMaterialQty = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveMaterial(index);
      return;
    }
    const updated = [...plannedParts];
    updated[index] = {
      ...updated[index],
      quantity: newQty,
      totalCost: newQty * updated[index].unitCost
    };
    setPlannedParts(updated);
  };

  // Technician Assignment
  const toggleTech = (techId: string) => {
    if (assignedTechIds.includes(techId)) {
      setAssignedTechIds(assignedTechIds.filter(id => id !== techId));
    } else {
      setAssignedTechIds([...assignedTechIds, techId]);
    }
  };

  // Save / Dispatch
  const handleSaveWithStatus = (targetStatus: 'draft' | 'scheduled' | 'in_progress' | 'on_hold' | 'completed' | 'closed') => {
    setValidationError('');
    if (!title.trim()) {
      setActiveTab('details');
      setValidationError('Please enter a Work Order title in the Details tab.');
      return;
    }
    if (selectedEquipmentId !== 'N/A' && !selectedEquipmentId && !customEquipmentName.trim()) {
      setActiveTab('details');
      setValidationError('Please select or specify an equipment asset in the Details tab.');
      return;
    }

    const selectedEq = selectedEquipmentId === 'N/A' ? null : equipment.find(e => e.id === selectedEquipmentId);
    const eqName = selectedEquipmentId === 'N/A' 
      ? 'N/A' 
      : (selectedEq ? selectedEq.name : (customEquipmentName.trim() || 'Facility Asset'));
    const eqLocation = selectedEquipmentId === 'N/A' 
      ? (customEquipmentLocation.trim() || 'General Facility') 
      : (selectedEq ? selectedEq.location : (customEquipmentLocation.trim() || 'Main Plant Site'));

    const assignedNames = assignedTechIds.map(id => {
      const t = technicians.find(tech => tech.id === id);
      return t ? t.name : 'Crew';
    });

    const checklist = checklistItems.map((itemText, idx) => ({
      id: `ck-${Date.now()}-${idx}`,
      title: itemText,
      completed: false
    }));

    if (workOrderToEdit) {
      // Update existing work order
      updateWorkOrder(workOrderToEdit.id, {
        code: workOrderNumber.trim() || workOrderToEdit.code,
        title: title.trim(),
        description: description.trim(),
        equipmentId: selectedEquipmentId || (selectedEq?.id || ''),
        equipmentName: eqName,
        equipmentLocation: eqLocation,
        priority,
        type,
        status: targetStatus,
        failureCause,
        assignedTechnicianIds: assignedTechIds,
        assignedTechnicianNames: assignedNames,
        scheduledStartDate,
        scheduledDueDate,
        estimatedHours: Number(estimatedHours) || 2,
        hourlyRate: 0,
        checklist,
        partsUsed: plannedParts,
        partsCost: totalMaterialsCost,
        laborCost: 0,
        totalCost: totalMaterialsCost,
        amcContractId: selectedEq?.amcContractId || workOrderToEdit.amcContractId
      });

      if (targetStatus === 'scheduled' && workOrderToEdit.status === 'draft') {
        updateWorkOrderStatus(workOrderToEdit.id, 'scheduled');
      }
    } else {
      // Create new work order
      createWorkOrder({
        code: workOrderNumber.trim() || undefined,
        title: title.trim(),
        description: description.trim(),
        equipmentId: selectedEquipmentId || (selectedEq?.id || ''),
        equipmentName: eqName,
        equipmentLocation: eqLocation,
        priority,
        type,
        status: targetStatus,
        failureCause,
        assignedTechnicianIds: assignedTechIds,
        assignedTechnicianNames: assignedNames,
        scheduledStartDate,
        scheduledDueDate,
        estimatedHours: Number(estimatedHours) || 2,
        hourlyRate: 0,
        checklist,
        partsUsed: plannedParts,
        partsCost: totalMaterialsCost,
        laborCost: 0,
        totalCost: totalMaterialsCost,
        amcContractId: selectedEq?.amcContractId
      });
    }

    onClose();
  };

  const tabsConfig: Array<{ id: TabType; label: string; icon: React.ElementType }> = [
    { id: 'details', label: 'Details', icon: FileText },
    { id: 'tasks', label: 'Task List', icon: ListChecks },
    { id: 'materials', label: 'Material List', icon: Boxes },
    { id: 'schedule', label: 'Plan & Schedule', icon: CalendarClock }
  ];

  return (
    <div className="w-full flex-1 flex flex-col min-h-0 space-y-3 animate-in fade-in duration-200">
      {/* Top Header & Breadcrumb Navigation */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2.5 border-b border-slate-200">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-1.5 transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-none">
              {workOrderToEdit ? `Edit Work Order (${workOrderToEdit.code})` : 'Plan & Create Work Order'}
            </h1>
          </div>
        </div>

        {/* Quick Header Actions */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          {workOrderToEdit && workOrderToEdit.status === 'draft' && currentRole !== 'operator' && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="px-3 py-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer mr-1"
              title="Delete this work order"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
          >
            Cancel
          </button>
          {workOrderToEdit && workOrderToEdit.status !== 'draft' ? (
            <button
              type="button"
              onClick={() => handleSaveWithStatus(workOrderToEdit.status)}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs shadow-2xs transition-colors cursor-pointer"
              title="Save changes to this work order"
            >
              Save Changes
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleSaveWithStatus('draft')}
                className="px-3.5 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg font-semibold text-xs shadow-2xs transition-colors cursor-pointer"
                title="Save work order into Planning stage without dispatching to technicians"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => handleSaveWithStatus('scheduled')}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs shadow-2xs transition-colors cursor-pointer"
                title="Immediately dispatch work order to scheduled maintenance"
              >
                Dispatch
              </button>
            </>
          )}
        </div>
      </div>

      {/* Quick Summary Pill Bar */}
      <div className="shrink-0 bg-slate-50 rounded-lg px-3 -mt-1.5 sm:-mt-2 h-[27px] min-h-[27px] flex items-center justify-between gap-3 text-xs overflow-hidden">
        <div className="flex items-center gap-3.5 overflow-hidden text-[11px] sm:text-xs">
          <div className="flex items-center gap-1.5 text-slate-600 truncate">
            <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="text-slate-400">Asset:</span>
            <span className="font-semibold text-slate-800 truncate">
              {selectedEquipmentId === 'N/A' ? 'N/A' : (selectedEquipment ? `${selectedEquipment.code} (${selectedEquipment.name})` : (customEquipmentName || 'Not Selected'))}
            </span>
          </div>

          <div className="h-3 w-px bg-slate-300 hidden sm:block shrink-0" />

          <div className="flex items-center gap-1.5 text-slate-600 shrink-0">
            <ListChecks className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="text-slate-400">Tasks:</span>
            <span className="font-semibold text-slate-800">{checklistItems.length} steps</span>
          </div>

          <div className="h-3 w-px bg-slate-300 hidden sm:block shrink-0" />

          <div className="flex items-center gap-1.5 text-slate-600 shrink-0">
            <Boxes className="w-3.5 h-3.5 text-purple-600 shrink-0" />
            <span className="text-slate-400">Materials:</span>
            <span className="font-semibold text-slate-800">{plannedParts.length} items</span>
          </div>

          <div className="h-3 w-px bg-slate-300 hidden md:block shrink-0" />

          {/* Materials Cost */}
          <div className="hidden md:flex items-center gap-1.5 text-slate-600 shrink-0">
            <Coins className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="text-slate-400">Cost:</span>
            <span className="font-semibold text-slate-800">{formatCurrency(totalMaterialsCost)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`inline-flex items-center gap-1 h-[18px] px-1.5 rounded text-[10px] font-semibold uppercase leading-none ${
            priority === 'critical' ? 'bg-rose-100 text-rose-800' :
            priority === 'high' ? 'bg-amber-100 text-amber-800' :
            priority === 'medium' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {priority} priority
          </span>
        </div>
      </div>

      {/* Main Tabbed Container */}
      <div className="flex-1 flex flex-col min-h-0 bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        {/* Primary Sub-Tabs (Same design as Preventive & AMC Scheduling) */}
        <div className="shrink-0 bg-white px-4 sm:px-6 pt-3 border-b border-slate-200">
          <nav className="h-[35px] flex items-center gap-4 sm:gap-6 overflow-x-auto text-sm" aria-label="Tabs">
            {tabsConfig.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer ${
                    isActive 
                      ? 'border-emerald-600 text-emerald-600' 
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <TabIcon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden max-h-[calc(100vh-215px)] p-5 sm:p-6 text-xs bg-white border-t-0">
          {/* Validation Error Banner */}
          {validationError && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span className="font-semibold">{validationError}</span>
              </div>
              <button 
                type="button" 
                onClick={() => setValidationError('')} 
                className="text-rose-500 hover:text-rose-700 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {/* ========================================================= */}
          {/* TAB 1: DETAILS                                            */}
          {/* ========================================================= */}
          {activeTab === 'details' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Work Order Number */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1.5">
                  Work Order Number
                </label>
                <input
                  type="text"
                  readOnly
                  value={workOrderNumber}
                  placeholder="WO/2026/001"
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-sm font-mono font-medium text-slate-700 bg-slate-50 cursor-default select-all shadow-2xs tracking-wide focus:outline-none focus:ring-1 focus:ring-slate-300"
                />
              </div>

              {/* Work Order Title */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1.5">
                  Work Order Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (validationError) setValidationError('');
                  }}
                  placeholder="e.g. Centrifugal Chiller Annual Bearing Lubrication & Alignment"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white shadow-2xs"
                />
              </div>

              {/* Equipment Asset & Location */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5 flex items-center justify-between">
                    <span>Target Equipment Asset <span className="text-rose-500">*</span></span>
                    {selectedEquipment && selectedEquipmentId !== 'N/A' && (
                      <span className="text-[10px] text-emerald-600 font-medium">
                        Status: {selectedEquipment.status}
                      </span>
                    )}
                  </label>
                  <select
                    id="select-target-equipment"
                    value={selectedEquipmentId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedEquipmentId(val);
                      if (val === 'N/A') {
                        setCustomEquipmentName('');
                        setCustomEquipmentLocation('General Facility');
                      } else if (val === '__custom__') {
                        setCustomEquipmentName('');
                      } else {
                        const match = equipment.find(eq => eq.id === val);
                        if (match) {
                          setCustomEquipmentLocation(match.location);
                        }
                      }
                    }}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="N/A">N/A</option>
                    {equipment.length > 0 && (
                      <option disabled className="text-slate-400">────────── Registered Assets ──────────</option>
                    )}
                    {equipment.map(eq => (
                      <option key={eq.id} value={eq.id}>
                        {eq.code} - {eq.name} ({eq.location} • {eq.department})
                      </option>
                    ))}
                    <option value="__custom__">+ Enter Unregistered Asset Name</option>
                  </select>

                  {selectedEquipmentId === '__custom__' && (
                    <div className="mt-2">
                      <input
                        type="text"
                        required
                        placeholder="e.g. Production Line 3 Vacuum Sealing Unit"
                        value={customEquipmentName}
                        onChange={(e) => setCustomEquipmentName(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-lg text-slate-900 bg-white focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  )}

                  {selectedEquipment && selectedEquipmentId !== 'N/A' && (
                    <div className="mt-2.5 p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-[11px] grid grid-cols-2 gap-2 text-slate-600">
                      <div><strong className="text-slate-700">Category:</strong> {selectedEquipment.category}</div>
                      <div><strong className="text-slate-700">Model:</strong> {selectedEquipment.model || 'Standard'}</div>
                      <div><strong className="text-slate-700">Location:</strong> {selectedEquipment.location}</div>
                      <div><strong className="text-slate-700">Criticality:</strong> <span className="capitalize">{selectedEquipment.criticality}</span></div>
                    </div>
                  )}

                  {selectedEquipmentId === 'N/A' && (
                    <div className="mt-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600 flex items-center gap-1.5">
                      <span className="font-bold text-slate-800">Target Asset: N/A</span>
                      <span>— General facility maintenance (not bound to specific equipment asset).</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5">
                    Physical Plant Location / Department
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      placeholder="e.g. Utility Room B, Bay 4, Production Floor"
                      value={selectedEquipment ? selectedEquipment.location : customEquipmentLocation}
                      onChange={(e) => setCustomEquipmentLocation(e.target.value)}
                      disabled={!!selectedEquipment}
                      className={`w-full pl-9 p-2.5 border border-slate-300 rounded-lg text-slate-800 focus:ring-2 focus:ring-emerald-500 ${
                        selectedEquipment ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : 'bg-white'
                      }`}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {selectedEquipment ? 'Auto-synced from equipment registry' : 'Specify exact plant zone or bay area'}
                  </p>
                </div>
              </div>

              {/* Maintenance Classification */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5">
                    Maintenance Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as MaintenanceType)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-slate-800 focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="corrective">Corrective Repair</option>
                    <option value="preventive">Preventive Maintenance (PM)</option>
                    <option value="emergency">Emergency Breakdown</option>
                    <option value="amc_service">AMC Contract Service</option>
                    <option value="inspection">Safety / Compliance Inspection</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5">
                    Urgency / Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-slate-800 focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="low">🟢 Low Priority</option>
                    <option value="medium">🔵 Medium Priority</option>
                    <option value="high">🟠 High Priority</option>
                    <option value="critical">🔴 Critical (Emergency)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5">
                    Problem / Failure Category
                  </label>
                  <select
                    value={failureCause}
                    onChange={(e) => setFailureCause(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-slate-800 focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="Mechanical Wear & Tear">Mechanical Wear & Tear</option>
                    <option value="Electrical & Motor Fault">Electrical & Motor Fault</option>
                    <option value="Hydraulic / Pneumatic Leak">Hydraulic / Pneumatic Leak</option>
                    <option value="Sensor / Telemetry Drift">Sensor / Telemetry Drift</option>
                    <option value="Overheating & Thermal Load">Overheating & Thermal Load</option>
                    <option value="Scheduled Interval Service">Scheduled Interval Service</option>
                    <option value="Operator Reported Breakdown">Operator Reported Breakdown</option>
                  </select>
                </div>
              </div>

              {/* Scope & Safety Instructions */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1.5">
                  Detailed Maintenance Scope & Safety Instructions
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="State observed breakdown symptoms, service manual references, lock-out procedures, required PPE, and manufacturer tolerances..."
                  className="w-full p-3 border border-slate-300 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: TASK LIST                                          */}
          {/* ========================================================= */}
          {activeTab === 'tasks' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Preset Template Quick Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Quick Task Presets:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyPresetTemplate('corrective')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    + Corrective Repair
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPresetTemplate('pm')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    + Preventive PM
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPresetTemplate('electrical')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    + Electrical
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPresetTemplate('safety')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    + Safety LOTO
                  </button>
                </div>
              </div>

              {/* Add New Task Input */}
              <form onSubmit={handleAddChecklist} className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="Type task step description (e.g. Inspect drive shaft seals for hairline fracture)..."
                    value={newChecklistText}
                    onChange={(e) => setNewChecklistText(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!newChecklistText.trim()}
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Step</span>
                </button>
              </form>

              {/* Task Items List */}
              <div className="space-y-2">
                {checklistItems.length === 0 ? (
                  <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                    <ListChecks className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No Checklist Steps Added</p>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                      Add steps individually using the input above or choose a pre-configured maintenance checklist preset.
                    </p>
                  </div>
                ) : (
                  checklistItems.map((item, idx) => (
                    <div 
                      key={idx} 
                      className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors shadow-2xs group"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 font-bold text-[11px] flex items-center justify-center shrink-0 border border-slate-200">
                          {idx + 1}
                        </span>
                        <span className="text-slate-800 text-xs font-medium leading-relaxed">
                          {item}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-3">
                        <button
                          type="button"
                          onClick={() => handleRemoveChecklist(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                          title="Remove task step"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: MATERIAL LIST                                      */}
          {/* ========================================================= */}
          {activeTab === 'materials' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Add Material Card */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <PlusCircle className="w-4 h-4 text-emerald-600" />
                    <span>Select Spare Part from Store Inventory or Add Custom Supply</span>
                  </h3>
                  {plannedParts.length > 0 && (
                    <div className="bg-purple-50 text-purple-900 px-2.5 py-1 rounded-md border border-purple-200 text-[11px] font-semibold flex items-center gap-1">
                      <span>Planned Cost:</span>
                      <span className="text-purple-700 font-bold">{formatCurrency(totalMaterialsCost)}</span>
                    </div>
                  )}
                </div>

                <form onSubmit={handleAddMaterial} className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {/* Part Select */}
                    <div className="md:col-span-7">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Spare Part Item
                      </label>
                      <select
                        value={selectedSparePartId}
                        onChange={(e) => setSelectedSparePartId(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg bg-white text-slate-800 text-xs font-medium focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="">Choose spare part from inventory...</option>
                        {spareParts.map(part => (
                          <option key={part.id} value={part.id}>
                            {part.sku} - {part.name} (Stock: {part.quantity} • {formatCurrency(part.unitCost)} ea • Bin: {part.locationBin})
                          </option>
                        ))}
                        <option value="__custom__">+ Enter Custom / Unlisted Consumable Material</option>
                      </select>
                    </div>

                    {/* Quantity */}
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Qty Required
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={partQuantity}
                        onChange={(e) => setPartQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full p-2 border border-slate-300 rounded-lg bg-white text-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 text-center font-semibold"
                      />
                    </div>

                    {/* Add Button */}
                    <div className="md:col-span-3 flex items-end">
                      <button
                        type="submit"
                        disabled={!selectedSparePartId}
                        className="w-full p-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add to Material List</span>
                      </button>
                    </div>
                  </div>

                  {/* Custom Part Fields */}
                  {selectedSparePartId === '__custom__' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                          Material / Part Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Synthetic Gear Lubricant 5W-40 (5L)"
                          value={customPartName}
                          onChange={(e) => setCustomPartName(e.target.value)}
                          className="w-full p-1.5 border border-slate-300 rounded text-xs text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                          SKU / Catalog Ref
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. LUB-5W40-SPEC"
                          value={customPartSku}
                          onChange={(e) => setCustomPartSku(e.target.value)}
                          className="w-full p-1.5 border border-slate-300 rounded text-xs text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                          Estimated Unit Cost ({currency})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={customPartCost}
                          onChange={(e) => setCustomPartCost(parseFloat(e.target.value) || 0)}
                          className="w-full p-1.5 border border-slate-300 rounded text-xs text-slate-800"
                        />
                      </div>
                    </div>
                  )}
                </form>
              </div>

              {/* Materials Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-slate-700 text-xs">
                    Allocated Material Items ({plannedParts.length})
                  </h4>
                  {plannedParts.length > 0 && (
                    <span className="text-[11px] text-slate-500">
                      Total items: {plannedParts.reduce((acc, p) => acc + p.quantity, 0)} units
                    </span>
                  )}
                </div>

                {plannedParts.length === 0 ? (
                  <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                    <Boxes className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No Planned Materials</p>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                      If this maintenance requires spare parts, gaskets, seals or lubricants, allocate them above.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs divide-y divide-slate-200">
                      <thead className="bg-slate-50 text-slate-600 font-semibold uppercase text-[10px] tracking-wider">
                        <tr>
                          <th className="px-3.5 py-2.5">Item & SKU</th>
                          <th className="px-3 py-2.5 text-center">Unit Price ({currency})</th>
                          <th className="px-3 py-2.5 text-center">Qty Required</th>
                          <th className="px-3 py-2.5 text-right">Subtotal ({currency})</th>
                          <th className="px-2.5 py-2.5 text-center w-12">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {plannedParts.map((item, idx) => {
                          const stockItem = spareParts.find(sp => sp.id === item.partId);
                          const isLowStock = stockItem && stockItem.quantity < item.quantity;
                          return (
                            <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                              <td className="px-3.5 py-2.5">
                                <div className="font-semibold text-slate-900">{item.partName}</div>
                                <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                                  <span>SKU: {item.sku}</span>
                                  {stockItem ? (
                                    <span className={`font-medium ${isLowStock ? 'text-rose-600' : 'text-emerald-600'}`}>
                                      • Available in Store: {stockItem.quantity} (Bin {stockItem.locationBin})
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">• Custom Supply</span>
                                  )}
                                </div>
                                {isLowStock && (
                                  <div className="mt-1 flex items-center gap-1 text-[10px] text-rose-600 font-semibold">
                                    <AlertTriangle className="w-3 h-3 text-rose-500" />
                                    <span>Warning: Required quantity exceeds current in-store stock!</span>
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-center text-slate-600 font-medium">
                                {formatCurrency(item.unitCost)}
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                <div className="inline-flex items-center gap-1 bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateMaterialQty(idx, item.quantity - 1)}
                                    className="w-5 h-5 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white rounded font-bold"
                                  >
                                    -
                                  </button>
                                  <span className="w-8 text-center font-bold text-slate-800">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateMaterialQty(idx, item.quantity + 1)}
                                    className="w-5 h-5 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white rounded font-bold"
                                  >
                                    +
                                  </button>
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                                {formatCurrency(item.totalCost || item.quantity * item.unitCost)}
                              </td>
                              <td className="px-2.5 py-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMaterial(idx)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                  title="Remove part"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: PLAN & SCHEDULE                                    */}
          {/* ========================================================= */}
          {activeTab === 'schedule' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Technician Assignment Grid */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1.5 flex items-center justify-between">
                  <span>Assign Certified Field Technicians ({assignedTechIds.length} Selected)</span>
                  <span className="text-[11px] text-slate-400">Click to toggle assignment</span>
                </label>
                {technicians.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    No technicians registered in the team roster yet. Work order will be marked as unassigned.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {technicians.map((tech) => {
                      const isSelected = assignedTechIds.includes(tech.id);
                      return (
                        <button
                          type="button"
                          key={tech.id}
                          onClick={() => toggleTech(tech.id)}
                          className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                            isSelected 
                              ? 'bg-emerald-50/80 border-emerald-500 text-emerald-950 font-semibold shadow-xs ring-1 ring-emerald-500/20' 
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                              isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {tech.name.charAt(0)}
                            </div>
                            <div className="truncate">
                              <p className="truncate text-xs font-bold text-slate-900">{tech.name}</p>
                              <span className="text-[10px] text-slate-500 block truncate">{tech.roleTitle}</span>
                            </div>
                          </div>
                          {isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] shrink-0">
                              <Check className="w-3 h-3" />
                            </div>
                          ) : (
                            <span className={`w-2 h-2 rounded-full shrink-0 ${
                              tech.status === 'on_duty' ? 'bg-emerald-500' :
                              tech.status === 'in_field' ? 'bg-blue-500' : 'bg-slate-300'
                            }`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Schedule Dates & Estimated Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Scheduled Start Date</span>
                  </label>
                  <input
                    type="date"
                    value={scheduledStartDate}
                    onChange={(e) => setScheduledStartDate(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-slate-800 font-medium text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Target Due Date</span>
                  </label>
                  <input
                    type="date"
                    value={scheduledDueDate}
                    onChange={(e) => setScheduledDueDate(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-slate-800 font-medium text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Estimated Duration (Hours)</span>
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(parseFloat(e.target.value) || 1)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-slate-800 font-bold text-xs focus:ring-2 focus:ring-emerald-500 text-center"
                  />
                </div>
              </div>

              {/* Materials Cost Estimation Card */}
              <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h4 className="font-bold text-sm text-white">Work Order Cost Estimation</h4>
                      <p className="text-[11px] text-slate-400">Calculated strictly from planned materials and spare parts (no labour or other costs calculated)</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Total Materials Cost</span>
                    <span className="text-xl font-extrabold text-emerald-400">{formatCurrency(totalMaterialsCost)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700/60">
                    <div className="text-slate-400 text-[11px]">Allocated Materials</div>
                    <div className="font-bold text-white text-sm mt-0.5">
                      {plannedParts.length} line item(s)
                    </div>
                    <div className="text-emerald-400 font-semibold text-xs mt-1">
                      = {formatCurrency(totalMaterialsCost)}
                    </div>
                  </div>

                  <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700/60">
                    <div className="text-slate-400 text-[11px]">Scheduled Duration</div>
                    <div className="font-bold text-white text-sm mt-0.5">
                      {estimatedHours} hours scheduled
                    </div>
                    <div className="text-slate-300 font-semibold text-xs mt-1">
                      Field Crew Allocation
                    </div>
                  </div>

                  <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700/60">
                    <div className="text-slate-400 text-[11px]">Execution Stage</div>
                    <div className="font-bold text-white text-sm mt-0.5 capitalize">
                      {planStageChoice === 'draft' ? 'Planning Stage (Draft)' : 'Direct Dispatch'}
                    </div>
                    <div className="text-amber-400 font-semibold text-xs mt-1">
                      {planStageChoice === 'draft' ? 'Backlog / Review' : 'Ready for Field'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Stage Decision Selector */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="block font-bold text-slate-800 text-xs mb-2">
                  Select Work Order Stage & Dispatch Action:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPlanStageChoice('draft')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      planStageChoice === 'draft' 
                        ? 'bg-amber-50 border-amber-400 text-amber-950 ring-1 ring-amber-400/30' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Bookmark className="w-4 h-4 text-amber-600" />
                      <span className="font-bold text-xs">Save in Planning Stage (Draft)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      Keeps work order in the Planning stage. Technicians will not be notified yet. Good for scoping, acquiring quotes, or pending budget approval.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlanStageChoice('scheduled')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      planStageChoice === 'scheduled' 
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500/30' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-xs">Save & Dispatch Immediately</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      Activates the work order onto the active maintenance roster. Assigned field technicians are notified and scheduled on the plant board.
                    </p>
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && workOrderToEdit && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-5">
              <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Delete Work Order?</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Are you sure you want to permanently delete work order <strong className="font-semibold text-slate-900">{workOrderToEdit.code} - {workOrderToEdit.title}</strong>?
              </p>
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-[11px] text-amber-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>This action cannot be undone. All recorded checklist items and planned parameters will be deleted.</span>
              </div>
            </div>
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteWorkOrder(workOrderToEdit.id);
                  setShowDeleteConfirm(false);
                  onClose();
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Work Order</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
