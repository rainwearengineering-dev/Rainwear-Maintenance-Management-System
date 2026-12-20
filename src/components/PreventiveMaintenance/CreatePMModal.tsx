import React, { useState, useEffect } from 'react';
import { X, CalendarClock, Plus, Trash2, Save, Search, Layers } from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import {
  PMFrequency,
  PreventiveMaintenance,
  generateNextPMScheduleCode,
  formatLocalYMD
} from '../../types';

interface CreatePMModalProps {
  isOpen: boolean;
  onClose: () => void;
  pmToEdit?: PreventiveMaintenance | null;
}

const FREQUENCY_OPTIONS: { value: PMFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'bi-weekly', label: 'Bi-Weekly (Every 2 Weeks)' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly (Every 3 Months)' },
  { value: 'semi-annual', label: 'Semi-Annual (Every 6 Months)' },
  { value: 'annually', label: 'Annually (Yearly)' },
  { value: 'meter_hours', label: 'Meter Hours' },
];

const normalizeLegacyFrequency = (raw?: string): PMFrequency => {
  const val = (raw || '').trim().toLowerCase();
  if (val === 'daily') return 'daily';
  if (val === 'weekly') return 'weekly';
  if (val === 'bi-weekly' || val === '2-weekly' || val === 'biweekly') return 'bi-weekly';
  if (val === 'monthly' || val === '2-monthly') return 'monthly';
  if (val === 'quarterly' || val === '3-monthly') return 'quarterly';
  if (val === 'semi-annual' || val === '4-monthly' || val === '6-monthly') return 'semi-annual';
  if (val === 'annually' || val === 'yearly') return 'annually';
  if (val === 'meter_hours') return 'meter_hours';
  return 'monthly';
};

const getDefaultNextDueDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return formatLocalYMD(d);
};

export const CreatePMModal: React.FC<CreatePMModalProps> = ({ isOpen, onClose, pmToEdit }) => {
  const { pmSchedules, equipment, technicians, createPMSchedule, updatePMSchedule, amcContracts } = useMaintenance();

  const [scheduleCode, setScheduleCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEquipmentIds, setSelectedEquipmentIds] = useState<string[]>([]);
  const [equipmentSearch, setEquipmentSearch] = useState('');
  const [frequency, setFrequency] = useState<PMFrequency>('monthly');
  const [assignedTechnicianId, setAssignedTechnicianId] = useState(technicians[0]?.id || '');
  const [estimatedDurationHours, setEstimatedDurationHours] = useState(2);
  const [nextDueDate, setNextDueDate] = useState(getDefaultNextDueDate);
  const [amcContractId, setAmcContractId] = useState('');
  const [checklistTemplate, setChecklistTemplate] = useState<string[]>([
    'Inspect mechanical couplings and lubricate bearings',
    'Verify electrical supply voltage and terminal tightness',
    'Clean filters and check pressure drop differential',
    'Test safety interlocks and log operating parameters'
  ]);
  const [newChecklistText, setNewChecklistText] = useState('');

  useEffect(() => {
    if (pmToEdit) {
      let codeToUse = pmToEdit.code || '';
      if (codeToUse.startsWith('PM-SCH-')) {
        codeToUse = codeToUse.replace(/^PM-SCH-/, 'WO/PM01/');
      }
      setScheduleCode(codeToUse || generateNextPMScheduleCode(pmSchedules));
      setTitle(pmToEdit.title || '');
      setDescription(pmToEdit.description || '');
      const initialEqIds = (pmToEdit.equipmentIds && pmToEdit.equipmentIds.length > 0)
        ? pmToEdit.equipmentIds
        : (pmToEdit.equipmentId ? [pmToEdit.equipmentId] : (equipment.length > 0 ? [equipment[0].id] : []));
      setSelectedEquipmentIds(initialEqIds);
      setFrequency(normalizeLegacyFrequency(pmToEdit.frequency));
      setAssignedTechnicianId(pmToEdit.assignedTechnicianId || technicians[0]?.id || '');
      setEstimatedDurationHours(pmToEdit.estimatedDurationHours || 2);
      setNextDueDate(pmToEdit.nextDueDate || getDefaultNextDueDate());
      setAmcContractId(pmToEdit.amcContractId || '');
      setChecklistTemplate(
        pmToEdit.checklistTemplate && pmToEdit.checklistTemplate.length > 0
          ? pmToEdit.checklistTemplate
          : [
              'Inspect mechanical couplings and lubricate bearings',
              'Verify electrical supply voltage and terminal tightness',
              'Clean filters and check pressure drop differential',
              'Test safety interlocks and log operating parameters'
            ]
      );
      setNewChecklistText('');
      setEquipmentSearch('');
    } else if (isOpen) {
      setScheduleCode(generateNextPMScheduleCode(pmSchedules));
      setTitle('');
      setDescription('');
      setSelectedEquipmentIds(equipment.length > 0 ? [equipment[0].id] : []);
      setFrequency('monthly');
      setAssignedTechnicianId(technicians[0]?.id || '');
      setEstimatedDurationHours(2);
      setNextDueDate(getDefaultNextDueDate());
      setAmcContractId('');
      setChecklistTemplate([
        'Inspect mechanical couplings and lubricate bearings',
        'Verify electrical supply voltage and terminal tightness',
        'Clean filters and check pressure drop differential',
        'Test safety interlocks and log operating parameters'
      ]);
      setNewChecklistText('');
      setEquipmentSearch('');
    }
  }, [isOpen, pmToEdit]);

  if (!isOpen) return null;

  const toggleEquipment = (id: string) => {
    setSelectedEquipmentIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllEquipment = () => {
    setSelectedEquipmentIds(equipment.map(e => e.id));
  };

  const handleClearAllEquipment = () => {
    setSelectedEquipmentIds([]);
  };

  const filteredEquipment = equipment.filter(eq =>
    eq.name.toLowerCase().includes(equipmentSearch.toLowerCase()) ||
    eq.code.toLowerCase().includes(equipmentSearch.toLowerCase()) ||
    (eq.category && eq.category.toLowerCase().includes(equipmentSearch.toLowerCase())) ||
    (eq.location && eq.location.toLowerCase().includes(equipmentSearch.toLowerCase()))
  );

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistText.trim()) return;
    setChecklistTemplate([...checklistTemplate, newChecklistText.trim()]);
    setNewChecklistText('');
  };

  const handleRemoveChecklist = (idx: number) => {
    setChecklistTemplate(checklistTemplate.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || selectedEquipmentIds.length === 0) return;

    const coveredNames = selectedEquipmentIds
      .map(id => equipment.find(e => e.id === id)?.name)
      .filter((n): n is string => Boolean(n));

    const primaryEq = equipment.find(e => e.id === selectedEquipmentIds[0]);
    const primaryId = selectedEquipmentIds[0] || '';
    const primaryName = coveredNames.join(', ') || primaryEq?.name || 'Primary Asset';
    const targetTech = technicians.find(t => t.id === assignedTechnicianId);
    const finalCode = scheduleCode.trim() || generateNextPMScheduleCode(pmSchedules);

    const payload: Partial<PreventiveMaintenance> = {
      code: finalCode,
      title: title.trim(),
      description: description.trim(),
      equipmentId: primaryId,
      equipmentName: primaryName,
      equipmentIds: selectedEquipmentIds,
      equipmentNames: coveredNames,
      frequency,
      assignedTechnicianId,
      assignedTechnicianName: targetTech ? targetTech.name : (pmToEdit?.assignedTechnicianName || 'Lead Tech'),
      estimatedDurationHours: Number(estimatedDurationHours) || 2,
      nextDueDate,
      checklistTemplate,
      amcContractId: amcContractId || undefined,
    };

    if (pmToEdit) {
      updatePMSchedule(pmToEdit.id, payload);
      onClose();
      return;
    }

    createPMSchedule({
      ...payload,
      autoGenerateWorkOrder: true
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-bold text-base">
                {pmToEdit ? 'Edit Preventive Maintenance Routine' : 'New Preventive Maintenance Routine'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {pmToEdit ? `Updating schedule and inspection parameters for ${scheduleCode || pmToEdit.code}` : 'Configure recurring equipment service schedule and checklist'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Schedule Number (Editable) & Routine Title */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block font-semibold text-slate-700 mb-1">
                Schedule Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={scheduleCode}
                onChange={(e) => setScheduleCode(e.target.value)}
                placeholder="WO/PM01/001"
                className="w-full p-2.5 border border-slate-300 rounded-md text-slate-900 font-mono font-bold text-sm focus:ring-2 focus:ring-emerald-500 bg-emerald-50/20"
              />
              <p className="text-[10px] text-slate-500 mt-1">Format: WO/PM01/001</p>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Routine Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Monthly Air Compressor Desiccant & Oil Check"
                className="w-full p-2.5 border border-slate-300 rounded-md text-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Target Equipments & Machinery Multi-Select */}
          <div className="space-y-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-emerald-600" />
                <span>Target Equipment & Machinery ({selectedEquipmentIds.length} selected)</span>
                <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={handleSelectAllEquipment}
                  className="text-emerald-700 hover:text-emerald-800 font-semibold hover:underline"
                >
                  Select All ({equipment.length})
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={handleClearAllEquipment}
                  className="text-slate-500 hover:text-slate-700 hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Selected equipment chips */}
            {selectedEquipmentIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 bg-white rounded border border-slate-200">
                {selectedEquipmentIds.map(id => {
                  const eq = equipment.find(e => e.id === id);
                  if (!eq) return null;
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 text-[11px] bg-emerald-50 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded-md font-medium"
                    >
                      <span className="font-mono font-bold text-emerald-700">{eq.code}</span>
                      <span className="truncate max-w-[150px]">{eq.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleEquipment(id)}
                        className="hover:text-rose-600 p-0.5 rounded transition-colors"
                        title="Remove machinery"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {equipment.length === 0 ? (
              <p className="text-xs text-slate-500 p-2 bg-white rounded border border-slate-200">
                No equipment registered yet. Please register equipment in the registry first.
              </p>
            ) : (
              <div className="space-y-2">
                {equipment.length > 4 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter machinery by name, code tag, or category..."
                      value={equipmentSearch}
                      onChange={(e) => setEquipmentSearch(e.target.value)}
                      className="w-full pl-8 pr-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-2 bg-white border border-slate-200 rounded-md">
                  {filteredEquipment.length === 0 ? (
                    <p className="text-[11px] text-slate-400 col-span-2 py-2 text-center">
                      No matching equipment found for "{equipmentSearch}"
                    </p>
                  ) : (
                    filteredEquipment.map(eq => {
                      const isSelected = selectedEquipmentIds.includes(eq.id);
                      return (
                        <label
                          key={eq.id}
                          className={`flex items-start gap-2 p-1.5 rounded cursor-pointer transition-colors text-xs border ${
                            isSelected
                              ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                              : 'bg-slate-50/50 border-slate-200 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleEquipment(eq.id)}
                            className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] font-bold bg-white px-1 rounded border border-slate-200 text-slate-700">
                                {eq.code}
                              </span>
                              <span className="truncate font-medium">{eq.name}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate mt-0.5">
                              {eq.category} • {eq.location}
                            </div>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {selectedEquipmentIds.length === 0 && (
              <p className="text-[11px] text-rose-600 font-medium">
                * Please select at least one piece of equipment maintained by this schedule.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Frequency Interval</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as PMFrequency)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800 font-medium"
              >
                {FREQUENCY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assigned Lead Tech</label>
              <select
                value={assignedTechnicianId}
                onChange={(e) => setAssignedTechnicianId(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              >
                {technicians.length === 0 ? (
                  <option value="">Unassigned</option>
                ) : (
                  technicians.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Next Due Date</label>
              <input
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Est. Duration (Hours)</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={estimatedDurationHours}
                onChange={(e) => setEstimatedDurationHours(parseFloat(e.target.value) || 2)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Link to AMC Contract (Optional)
            </label>
            <select
              value={amcContractId}
              onChange={(e) => setAmcContractId(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
            >
              <option value="">-- Standalone Internal PM (No AMC) --</option>
              {amcContracts.map(amc => (
                <option key={amc.id} value={amc.id}>
                  {amc.contractNumber} - {amc.title} ({amc.vendorName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Instructions / Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide special instructions or required instrumentation..."
              className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          {/* Standard Checklist Template */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Checklist Template Steps ({checklistTemplate.length})
            </label>
            <div className="space-y-1.5 mb-2 max-h-32 overflow-y-auto">
              {checklistTemplate.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded border border-slate-200">
                  <span className="text-slate-800">{idx + 1}. {item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveChecklist(idx)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add checklist step..."
                value={newChecklistText}
                onChange={(e) => setNewChecklistText(e.target.value)}
                className="flex-1 p-2 border border-slate-300 rounded-md bg-white text-slate-800 text-xs"
              />
              <button
                type="button"
                onClick={handleAddChecklist}
                className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold shadow-xs flex items-center gap-1.5"
            >
              {pmToEdit ? (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save PM Changes</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Save PM Routine</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
