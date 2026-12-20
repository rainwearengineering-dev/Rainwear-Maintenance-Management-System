import React, { useState, useEffect } from 'react';
import { 
  X, 
  Wrench, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  Printer, 
  Layers, 
  User, 
  Boxes, 
  FileCheck, 
  FileText, 
  DollarSign,
  Coins,
  ShieldCheck,
  Check,
  Bookmark,
  Save,
  FileEdit,
  AlertCircle,
  Trash2
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { WorkOrder, WorkOrderStatus, Priority, MaintenanceType } from '../../types';

interface WorkOrderDetailModalProps {
  workOrder: WorkOrder | null;
  onClose: () => void;
}

export const WorkOrderDetailModal: React.FC<WorkOrderDetailModalProps> = ({ 
  workOrder: initialWO, 
  onClose 
}) => {
  const { 
    workOrders, 
    updateWorkOrder,
    deleteWorkOrder,
    updateWorkOrderStatus, 
    toggleChecklistItem, 
    addChecklistItem, 
    consumePart, 
    logHours, 
    signOffWorkOrder,
    spareParts,
    technicians,
    equipment,
    currentRole,
    currency,
    formatCurrency 
  } = useMaintenance();

  // Find the live version in state
  const wo = workOrders.find(w => w.id === initialWO?.id) || initialWO;

  const getWorkOrderMachineNumber = (targetWO: WorkOrder | null): string => {
    if (!targetWO) return 'N/A';
    if (!targetWO.equipmentId && !targetWO.equipmentName) return 'N/A';
    if (targetWO.equipmentId) {
      const eq = equipment.find(e => e.id === targetWO.equipmentId);
      if (eq?.code) return eq.code;
    }
    if (targetWO.equipmentName && targetWO.equipmentName !== 'N/A' && targetWO.equipmentName !== 'Unassigned') {
      const eq = equipment.find(e => e.name.toLowerCase() === targetWO.equipmentName.toLowerCase() || e.code.toLowerCase() === targetWO.equipmentName.toLowerCase());
      if (eq?.code) return eq.code;
      if (/^[A-Za-z0-9_-]+$/.test(targetWO.equipmentName) && targetWO.equipmentName.length <= 15) {
        return targetWO.equipmentName;
      }
    }
    if (targetWO.equipmentId && targetWO.equipmentId !== 'N/A' && targetWO.equipmentId !== 'none' && targetWO.equipmentId !== 'unassigned') {
      return targetWO.equipmentId;
    }
    return 'N/A';
  };

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [selectedPartId, setSelectedPartId] = useState('');
  const [partQty, setPartQty] = useState(1);
  const [hoursToAdd, setHoursToAdd] = useState(1);
  const [signerName, setSignerName] = useState(wo?.signedBy || 'Marcus Vance (Certified Lead)');
  const [resolutionNotes, setResolutionNotes] = useState(wo?.resolutionNotes || '');
  const [activeTab, setActiveTab] = useState<'details' | 'checklist' | 'parts' | 'costs' | 'signoff' | 'print'>('details');
  const [partError, setPartError] = useState('');

  // Planning Stage Inline Edit State
  const [isEditingPlanning, setIsEditingPlanning] = useState(wo?.status === 'draft');
  const [editTitle, setEditTitle] = useState(wo?.title || '');
  const [editDescription, setEditDescription] = useState(wo?.description || '');
  const [editEquipmentId, setEditEquipmentId] = useState(wo?.equipmentId || '');
  const [editPriority, setEditPriority] = useState<Priority>(wo?.priority || 'medium');
  const [editType, setEditType] = useState<MaintenanceType>(wo?.type || 'corrective');
  const [editAssignedTechIds, setEditAssignedTechIds] = useState<string[]>(wo?.assignedTechnicianIds || []);
  const [editStartDate, setEditStartDate] = useState(wo?.scheduledStartDate || '');
  const [editDueDate, setEditDueDate] = useState(wo?.scheduledDueDate || '');
  const [editEstHours, setEditEstHours] = useState(wo?.estimatedHours || 2);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  // Synchronize when active work order changes
  useEffect(() => {
    if (wo) {
      setEditTitle(wo.title || '');
      setEditDescription(wo.description || '');
      setEditEquipmentId(wo.equipmentId || '');
      setEditPriority(wo.priority || 'medium');
      setEditType(wo.type || 'corrective');
      setEditAssignedTechIds(wo.assignedTechnicianIds || []);
      setEditStartDate(wo.scheduledStartDate || '');
      setEditDueDate(wo.scheduledDueDate || '');
      setEditEstHours(wo.estimatedHours || 2);
      setIsEditingPlanning(wo.status === 'draft');
      setSaveSuccessMsg('');
      setSignerName(wo.signedBy || 'Marcus Vance (Certified Lead)');
      setResolutionNotes(wo.resolutionNotes || '');
    }
  }, [wo?.id]);

  if (!wo) return null;

  const toggleEditTech = (techId: string) => {
    if (editAssignedTechIds.includes(techId)) {
      setEditAssignedTechIds(editAssignedTechIds.filter(id => id !== techId));
    } else {
      setEditAssignedTechIds([...editAssignedTechIds, techId]);
    }
  };

  const handleSavePlanningChanges = (dispatchToScheduled: boolean) => {
    if (!wo) return;
    if (!editTitle.trim()) return;

    const selectedEq = equipment.find(e => e.id === editEquipmentId);
    const assignedNames = editAssignedTechIds.map(id => {
      const t = technicians.find(tech => tech.id === id);
      return t ? t.name : 'Crew';
    });

    const targetStatus = dispatchToScheduled ? 'scheduled' : wo.status;

    updateWorkOrder(wo.id, {
      title: editTitle.trim(),
      description: editDescription.trim(),
      equipmentId: selectedEq?.id || editEquipmentId || wo.equipmentId,
      equipmentName: selectedEq?.name || wo.equipmentName,
      equipmentLocation: selectedEq?.location || wo.equipmentLocation,
      priority: editPriority,
      type: editType,
      status: targetStatus,
      assignedTechnicianIds: editAssignedTechIds,
      assignedTechnicianNames: assignedNames,
      scheduledStartDate: editStartDate,
      scheduledDueDate: editDueDate,
      estimatedHours: Number(editEstHours) || 2,
      hourlyRate: 0,
      amcContractId: selectedEq?.amcContractId || wo.amcContractId
    });

    if (dispatchToScheduled && wo.status === 'draft') {
      updateWorkOrderStatus(wo.id, 'scheduled');
      setIsEditingPlanning(false);
      setSaveSuccessMsg('Work order dispatched successfully to the scheduled queue!');
    } else {
      setSaveSuccessMsg('Planning stage updates saved successfully!');
    }

    setTimeout(() => {
      setSaveSuccessMsg('');
    }, 3500);
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistTitle.trim()) return;
    addChecklistItem(wo.id, newChecklistTitle.trim());
    setNewChecklistTitle('');
  };

  const handleAddPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartId) return;
    setPartError('');
    const success = consumePart(wo.id, selectedPartId, Number(partQty));
    if (success) {
      setSelectedPartId('');
      setPartQty(1);
    } else {
      setPartError('Part quantity unavailable in inventory!');
    }
  };

  const handleLogHours = (e: React.FormEvent) => {
    e.preventDefault();
    if (hoursToAdd <= 0) return;
    logHours(wo.id, Number(hoursToAdd));
    setHoursToAdd(1);
  };

  const handleSignOff = () => {
    if (!signerName.trim()) return;
    signOffWorkOrder(wo.id, signerName.trim(), resolutionNotes);
  };

  const completedCount = wo.checklist.filter(c => c.completed).length;
  const totalCount = wo.checklist.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const statusWorkflow: WorkOrderStatus[] = ['scheduled', 'in_progress', 'completed', 'closed'];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-start justify-between gap-4 border-b border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono text-xs font-bold bg-slate-800 text-emerald-400 px-2.5 py-0.5 rounded border border-slate-700">
                {wo.code}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                wo.priority === 'critical' ? 'bg-rose-600 text-white' : 
                wo.priority === 'high' ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-200'
              }`}>
                {wo.priority.toUpperCase()} PRIORITY
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-900/80 text-emerald-200 border border-emerald-700 font-medium">
                {wo.type.toUpperCase().replace('_', ' ')}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {wo.title}
            </h2>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>{getWorkOrderMachineNumber(wo)}</span> • <span>{wo.equipmentLocation}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('print')}
              title="Print work order report"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <Printer className="w-5 h-5" />
            </button>
            {currentRole !== 'operator' && wo.status === 'draft' && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                title="Delete work order"
                className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Workflow Progression Stepper Bar */}
        <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600">Lifecycle Status:</span>
            <div className="flex items-center gap-1">
              {statusWorkflow.map((st, idx) => {
                const isCurrent = wo.status === st;
                const isPassed = statusWorkflow.indexOf(wo.status) >= idx;
                return (
                  <span
                    key={st}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 select-none ${
                      isCurrent
                        ? st === 'draft' ? 'bg-amber-600 text-white shadow-xs' : 'bg-emerald-600 text-white shadow-xs'
                        : isPassed
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-white text-slate-400 border border-slate-200'
                    }`}
                  >
                    {isPassed && <Check className="w-3 h-3" />}
                    <span>{st === 'draft' ? 'PLANNING (DRAFT)' : st.toUpperCase().replace('_', ' ')}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 text-slate-600">
            <span>
              {wo.status === 'draft' || wo.status === 'scheduled' ? (
                <>Scheduled Date: <strong className="text-slate-900">{wo.scheduledStartDate ? wo.scheduledStartDate.split(' ')[0].split('T')[0] : wo.scheduledDueDate}</strong></>
              ) : wo.status === 'completed' || wo.status === 'closed' ? (
                <>Completed Date: <strong className="text-slate-900">{wo.actualCompletedDate ? wo.actualCompletedDate.split(' ')[0].split('T')[0] : wo.scheduledDueDate}</strong></>
              ) : (
                <>Due Date: <strong className="text-slate-900">{wo.scheduledDueDate}</strong></>
              )}
            </span>
            <span>Materials Cost: <strong className="text-emerald-700 font-bold">{formatCurrency(wo.totalCost || wo.partsCost || 0)}</strong></span>
          </div>
        </div>

        {/* Planning Stage Banner */}
        {wo.status === 'draft' && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200 px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <Bookmark className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-amber-950 text-sm">Work Order in Planning Stage</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 text-amber-900 border border-amber-300">
                    AWAITING DISPATCH
                  </span>
                </div>
                <p className="text-amber-800 text-[11px] mt-0.5 leading-relaxed">
                  Saved for later dispatch. You can refine planning parameters below, update assignments & dates, and dispatch to active scheduled queue when ready.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                id="btn-save-planning-updates"
                onClick={() => handleSavePlanningChanges(false)}
                className="px-3 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
                title="Save planning changes and keep in planning stage"
              >
                <Save className="w-3.5 h-3.5 text-amber-600" />
                <span>Save Updates</span>
              </button>

              <button
                type="button"
                id="btn-dispatch-now-modal"
                onClick={() => handleSavePlanningChanges(true)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
                title="Dispatch this planned work order to scheduled maintenance"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Dispatch Work Order</span>
              </button>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {saveSuccessMsg && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-800 flex items-center gap-2 animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}

        {/* Sub Navigation Tabs */}
        <div className="flex flex-wrap border-b border-slate-200 px-4 bg-white text-xs font-semibold text-slate-600 gap-1 sm:gap-2">
          {[
            { id: 'details', label: wo.status === 'draft' ? 'Planning & Scope' : 'Details & Scope', icon: FileText },
            { id: 'checklist', label: `Checklist (${completedCount}/${totalCount})`, icon: CheckCircle2 },
            { id: 'parts', label: `Parts & Inventory (${wo.partsUsed.length})`, icon: Boxes },
            { id: 'costs', label: 'Duration & Cost', icon: Coins },
            { id: 'signoff', label: 'Sign-Off & Closure', icon: ShieldCheck },
            { id: 'print', label: 'Printable Sheet', icon: Printer }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-emerald-600 text-emerald-600 font-bold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="p-5 flex-1 overflow-y-auto overflow-x-hidden">
          {/* TAB 1: DETAILS / PLANNING EDITOR */}
          {activeTab === 'details' && (
            <div>
              {wo.status === 'draft' || isEditingPlanning ? (
                /* Interactive Planning Stage Form */
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {wo.status === 'draft' ? 'Planning Stage Specifications' : 'Edit Work Order Specifications'}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                        EDIT MODE
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {wo.status !== 'draft' && (
                        <button
                          type="button"
                          onClick={() => setIsEditingPlanning(false)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSavePlanningChanges(false)}
                        className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded text-xs font-semibold flex items-center gap-1 shadow-xs"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Updates</span>
                      </button>
                    </div>
                  </div>

                  {/* Title input */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Work Order Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="e.g. Centrifugal Chiller Bearing Overhaul"
                    />
                  </div>

                  {/* Equipment & Maintenance Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Equipment Asset
                      </label>
                      <select
                        value={editEquipmentId}
                        onChange={(e) => setEditEquipmentId(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                      >
                        <option value="">Select equipment...</option>
                        {equipment.map(eq => (
                          <option key={eq.id} value={eq.id}>
                            {eq.code} - {eq.name} ({eq.location})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Maintenance Classification
                      </label>
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value as MaintenanceType)}
                        className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                      >
                        <option value="corrective">Corrective Repair</option>
                        <option value="preventive">Preventive Maintenance (PM)</option>
                        <option value="emergency">Emergency Breakdown</option>
                        <option value="amc_service">AMC Contract Service</option>
                        <option value="inspection">Safety / Inspection</option>
                      </select>
                    </div>
                  </div>

                  {/* Priority, Start Date & Due Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Urgency / Priority
                      </label>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as Priority)}
                        className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                      >
                        <option value="low">Low Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="high">High Priority</option>
                        <option value="critical">Critical (Emergency)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Scheduled Start Date
                      </label>
                      <input
                        type="date"
                        value={editStartDate}
                        onChange={(e) => setEditStartDate(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                      >
                      </input>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Scheduled Due Date
                      </label>
                      <input
                        type="date"
                        value={editDueDate}
                        onChange={(e) => setEditDueDate(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                      >
                      </input>
                    </div>
                  </div>

                  {/* Duration */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Estimated Duration (Hours)
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={editEstHours}
                      onChange={(e) => setEditEstHours(parseFloat(e.target.value) || 2)}
                      className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                    />
                  </div>

                  {/* Assign Technicians */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Assigned Field Technicians
                    </label>
                    {technicians.length === 0 ? (
                      <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-200">
                        No technicians registered in the roster yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {technicians.map((tech) => {
                          const isSelected = editAssignedTechIds.includes(tech.id);
                          return (
                            <button
                              type="button"
                              key={tech.id}
                              onClick={() => toggleEditTech(tech.id)}
                              className={`p-2 rounded-md border text-left flex items-center justify-between transition-colors ${
                                isSelected 
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold' 
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="truncate">
                                <p className="truncate font-medium">{tech.name}</p>
                                <span className="text-[10px] text-slate-400 block truncate">{tech.roleTitle}</span>
                              </div>
                              {isSelected && <span className="text-emerald-600 text-xs">✓</span>}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Scope & Work Description */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Detailed Maintenance Scope & Safety Instructions
                    </label>
                    <textarea
                      rows={3}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="State breakdown symptoms, calibration specifications, manufacturer service manual references..."
                      className="w-full p-2.5 border border-slate-300 rounded-md text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Action Bar */}
                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-500 text-[11px]">
                      {wo.status === 'draft' ? 'Draft will remain in Planning Stage until dispatched.' : 'Changes will be saved immediately.'}
                    </span>

                    <div className="flex items-center gap-2">
                      {currentRole !== 'operator' && (
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(true)}
                          className="px-3 py-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-md font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
                          title="Delete this work order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSavePlanningChanges(false)}
                        className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
                      >
                        <Save className="w-3.5 h-3.5 text-amber-600" />
                        <span>Save</span>
                      </button>

                      {wo.status === 'draft' && (
                        <button
                          type="button"
                          onClick={() => handleSavePlanningChanges(true)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
                        >
                          <Wrench className="w-4 h-4" />
                          <span>Dispatch</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* Read-only details view */
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Scope & Work Description
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingPlanning(true)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                        title="Edit work order specifications"
                      >
                        <FileEdit className="w-3.5 h-3.5 text-slate-500" />
                        <span>Edit Details</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {wo.description || 'No detailed description specified.'}
                  </div>

                  {wo.status === 'closed' && (wo.resolutionNotes || wo.closedDate || wo.actualCompletedDate) && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Closure Details
                      </h4>
                      <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs text-slate-800 space-y-1.5 leading-relaxed">
                        {wo.closedDate && (
                          <div>
                            <span className="font-semibold text-slate-600">Closed Date:</span>{' '}
                            <span className="font-bold text-slate-900">{wo.closedDate.split(' ')[0].split('T')[0]}</span>
                          </div>
                        )}
                        {wo.resolutionNotes && (
                          <div className="whitespace-pre-line">{wo.resolutionNotes}</div>
                        )}
                      </div>
                    </div>
                  )}

                  {wo.failureCause && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Failure Cause / Diagnostic Findings
                      </h4>
                      <div className="bg-amber-50 p-3.5 rounded-lg border border-amber-200 text-xs text-amber-900 leading-relaxed">
                        {wo.failureCause}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs">
                      <h5 className="font-bold text-slate-700 flex items-center gap-1.5">
                        <User className="w-4 h-4 text-emerald-600" />
                        Assigned Field Technicians
                      </h5>
                      <div className="space-y-1 text-slate-800">
                        {wo.assignedTechnicianNames.length === 0 ? (
                          <p className="text-slate-400 italic">No technicians assigned</p>
                        ) : (
                          wo.assignedTechnicianNames.map((name, i) => (
                            <div key={i} className="flex items-center justify-between p-1.5 bg-white rounded border border-slate-200">
                              <span className="font-medium">{name}</span>
                              <span className="text-[10px] text-emerald-600 font-bold">Active Assignee</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs">
                      <h5 className="font-bold text-slate-700 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-emerald-600" />
                        Schedule Timestamps
                      </h5>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-slate-500 block">Created On</span>
                          <strong className="text-slate-800">{wo.createdDate}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Scheduled Start</span>
                          <strong className="text-slate-800">{wo.scheduledStartDate}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Scheduled Due Date</span>
                          <strong className="text-slate-800">{wo.scheduledDueDate}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Actual Started</span>
                          <strong className="text-slate-800">{wo.actualStartDate || 'Not clocked in yet'}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CHECKLIST */}
          {activeTab === 'checklist' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Operational Checklist Steps</h4>
                  <p className="text-xs text-slate-500">
                    Follow all safety isolation protocols and verify each action step.
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  {progressPct}% Completed ({completedCount}/{totalCount})
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Checklist items */}
              <div className="space-y-2 mt-3">
                {wo.checklist.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => toggleChecklistItem(wo.id, item.id, 'Marcus Vance')}
                    className={`p-3 rounded-lg border flex items-start gap-3 cursor-pointer transition-colors ${
                      item.completed 
                        ? 'bg-emerald-50/50 border-emerald-200 text-slate-700' 
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded flex items-center justify-center mt-0.5 shrink-0 transition-colors ${
                      item.completed ? 'bg-emerald-600 text-white' : 'border-2 border-slate-300 bg-white'
                    }`}>
                      {item.completed && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 text-xs">
                      <p className={`font-medium ${item.completed ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                        {item.title}
                      </p>
                      {item.completed && item.completedAt && (
                        <p className="text-[10px] text-emerald-700 mt-0.5">
                          Completed by {item.completedBy || 'Technician'} at {item.completedAt}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add checklist item form */}
              <form onSubmit={handleAddChecklist} className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Add custom task or inspection step..."
                  value={newChecklistTitle}
                  onChange={(e) => setNewChecklistTitle(e.target.value)}
                  className="flex-1 text-xs border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 rounded-md text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Task
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: PARTS & INVENTORY */}
          {activeTab === 'parts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Spare Parts Consumed</h4>
                  <p className="text-xs text-slate-500">
                    Logged spare parts are automatically deducted from the warehouse inventory in real time.
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-800">
                  Parts Cost: {formatCurrency(wo.partsCost)}
                </span>
              </div>

              {/* Parts list */}
              {wo.partsUsed.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
                  No spare parts logged yet for this work order.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <tr>
                        <th className="p-2.5">SKU / Part Name</th>
                        <th className="p-2.5 text-center">Qty Used</th>
                        <th className="p-2.5 text-right">Unit Cost ({currency})</th>
                        <th className="p-2.5 text-right">Total ({currency})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {wo.partsUsed.map((p, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5">
                            <span className="font-mono text-[10px] bg-slate-100 px-1 py-0.5 rounded text-slate-700 mr-1.5">
                              {p.sku}
                            </span>
                            <span className="font-medium text-slate-900">{p.partName}</span>
                          </td>
                          <td className="p-2.5 text-center font-bold">{p.quantity}</td>
                          <td className="p-2.5 text-right text-slate-600">{formatCurrency(p.unitCost)}</td>
                          <td className="p-2.5 text-right font-bold text-slate-900">{formatCurrency(p.totalCost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Issue new part form */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2">
                <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Boxes className="w-4 h-4 text-emerald-600" />
                  Issue Spare Part from Inventory
                </h5>
                <form onSubmit={handleAddPart} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                  <div className="sm:col-span-7">
                    <select
                      value={selectedPartId}
                      onChange={(e) => setSelectedPartId(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                    >
                      <option value="">-- Select Spare Part in Stock --</option>
                      {spareParts.map(part => (
                        <option key={part.id} value={part.id}>
                          {part.name} ({part.sku}) - Avail: {part.quantity} {part.unitOfMeasure} ({formatCurrency(part.unitCost)}/unit)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={partQty}
                      onChange={(e) => setPartQty(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800 text-center"
                      placeholder="Qty"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      disabled={!selectedPartId}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-2 px-3 rounded-md flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Issue Part
                    </button>
                  </div>
                </form>
                {partError && (
                  <p className="text-[11px] text-rose-600 font-semibold">{partError}</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: DURATION & MATERIALS COST */}
          {activeTab === 'costs' && (
            <div className="space-y-4 text-xs">
              <h4 className="text-sm font-bold text-slate-900">Duration Hours & Cost of Materials</h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Labor Hours Logged</span>
                  <span className="text-xl font-bold text-slate-900 mt-1 block">
                    {wo.actualHours} hrs
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Est: {wo.estimatedHours} hrs scheduled
                  </span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Spare Parts Consumed</span>
                  <span className="text-xl font-bold text-slate-900 mt-1 block">
                    {wo.partsUsed.length} item(s)
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {wo.partsUsed.reduce((sum, p) => sum + p.quantity, 0)} units total
                  </span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block">Cost of Materials (Total WO Cost)</span>
                  <span className="text-xl font-bold text-emerald-700 mt-1 block">
                    {formatCurrency(wo.totalCost || wo.partsCost || 0)}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Calculated strictly from materials & spare parts
                  </span>
                </div>
              </div>

              {/* Log hours form */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2">
                <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600" /> Log Additional Technician Hours
                </h5>
                <form onSubmit={handleLogHours} className="flex gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={hoursToAdd}
                    onChange={(e) => setHoursToAdd(parseFloat(e.target.value) || 1)}
                    className="w-28 p-2 border border-slate-300 rounded-md bg-white text-slate-800 text-center font-bold"
                  />
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Clock +{hoursToAdd} Hours
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 5: SIGNOFF */}
          {activeTab === 'signoff' && (
            <div className="space-y-4 text-xs">
              <h4 className="text-sm font-bold text-slate-900">Technician Sign-off & Quality Inspection</h4>
              <p className="text-slate-500">
                Verify that all work has been completed in compliance with plant safety guidelines and operational testing.
              </p>

              {wo.signedAt ? (
                <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    Work Order Officially Signed & Closed
                  </div>
                  <p className="text-slate-700">
                    Signed by: <strong>{wo.signedBy}</strong> on <strong>{wo.signedAt}</strong>
                  </p>
                  {wo.resolutionNotes && (
                    <div className="bg-white p-3 rounded border border-emerald-100 text-slate-800 mt-2">
                      <span className="font-semibold text-slate-600 block mb-1">Resolution Summary:</span>
                      {wo.resolutionNotes}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Lead Technician / Supervisor Name
                    </label>
                    <input
                      type="text"
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-900"
                      placeholder="e.g. Marcus Vance (Lead Electrical Tech)"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Resolution Notes & Operational Verification
                    </label>
                    <textarea
                      rows={3}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-900"
                      placeholder="Describe repair actions, baseline measurements taken, and post-service equipment status..."
                    />
                  </div>

                  <button
                    onClick={handleSignOff}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-lg shadow-sm flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Complete & Sign Off Work Order
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: PRINTABLE VIEW */}
          {activeTab === 'print' && (
            <div className="border border-slate-300 p-6 rounded-lg bg-white text-slate-900 space-y-5 text-xs">
              <div className="flex justify-between items-start border-b border-slate-300 pb-4">
                <div>
                  <h3 className="text-xl font-bold uppercase tracking-tight text-slate-900">
                    MaintenIQ Facility Maintenance Work Order
                  </h3>
                  <p className="text-slate-500">Asset Management & Operational Log</p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-base font-bold text-emerald-800">{wo.code}</span>
                  <p className="text-slate-500">Date: {wo.createdDate}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-500 uppercase font-semibold text-[10px]">Machine Number</p>
                  <p className="font-bold text-slate-900 text-sm">{getWorkOrderMachineNumber(wo)}</p>
                  <p className="text-slate-600">{wo.equipmentLocation}</p>
                </div>
                <div>
                  <p className="text-slate-500 uppercase font-semibold text-[10px]">Job Classification</p>
                  <p className="font-bold text-slate-900">{wo.type.toUpperCase().replace('_', ' ')} • {wo.priority.toUpperCase()} PRIORITY</p>
                  <p className="text-slate-600">Assigned: {wo.assignedTechnicianNames.join(', ')}</p>
                </div>
              </div>

              <div>
                <p className="text-slate-500 uppercase font-semibold text-[10px]">Work Description</p>
                <p className="p-2 bg-slate-50 rounded border border-slate-200 mt-1">{wo.description}</p>
              </div>

              <div>
                <p className="text-slate-500 uppercase font-semibold text-[10px] mb-1">Checklist Audit</p>
                <div className="space-y-1">
                  {wo.checklist.map((c, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="font-bold">{c.completed ? '[X]' : '[ ]'}</span>
                      <span className={c.completed ? 'text-slate-800' : 'text-slate-500'}>{c.title}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-300 pt-3 flex justify-between">
                <div>
                  <p className="text-slate-500 text-[10px]">TECHNICIAN SIGNATURE</p>
                  <p className="font-bold text-slate-800 mt-1">{wo.signedBy || 'Pending Signature'}</p>
                  <p className="text-[10px] text-slate-400">{wo.signedAt || 'Not completed'}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-500 text-[10px]">TOTAL MATERIALS COST</p>
                  <p className="font-bold text-base text-slate-900 mt-1">{formatCurrency(wo.totalCost)}</p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => window.print()}
                  className="bg-slate-900 text-white px-4 py-2 rounded text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Physical Copy
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            Lifecycle Status: <strong className={`uppercase ${wo.status === 'draft' ? 'text-amber-800 font-bold' : 'text-slate-800'}`}>{wo.status === 'draft' ? 'Planning Stage' : wo.status.replace('_', ' ')}</strong>
          </span>

          <div className="flex items-center gap-2">
            {wo.status === 'draft' && (
              <>
                <button
                  type="button"
                  onClick={() => handleSavePlanningChanges(false)}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Save className="w-3.5 h-3.5 text-amber-600" />
                  <span>Save Planning Updates</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSavePlanningChanges(true)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Dispatch to Scheduled</span>
                </button>
              </>
            )}
            {currentRole !== 'operator' && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-3 py-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors"
                title="Delete this work order"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-md text-xs font-semibold transition-colors"
            >
              Close Inspector
            </button>
          </div>
        </div>
      </div>

      {/* Delete Work Order Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-5">
              <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Delete Work Order?</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Are you sure you want to permanently delete work order <strong className="font-semibold text-slate-900">{wo.code} - {wo.title}</strong>?
              </p>
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-[11px] text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>This action cannot be undone. All checklists, consumed parts history, and technician labor logs associated with this work order will be permanently erased.</span>
              </div>
            </div>
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-semibold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteWorkOrder(wo.id);
                  setShowDeleteConfirm(false);
                  onClose();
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
    </div>
  );
};
