import React, { useState, useEffect } from 'react';
import { X, Layers, Plus, ShieldCheck, AlertCircle, Save, Edit2 } from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { Equipment, EquipmentStatus, EquipmentCriticality } from '../../types';

interface CreateEquipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (newEquipment: Equipment) => void;
  equipmentToEdit?: Equipment | null;
}

export const CreateEquipmentModal: React.FC<CreateEquipmentModalProps> = ({
  isOpen,
  onClose,
  onCreated,
  equipmentToEdit,
}) => {
  const { equipment, amcContracts, createEquipment, updateEquipment } = useMaintenance();

  const nextNumber = equipment.length + 1;
  const suggestedCode = `EQ-2026-${String(nextNumber).padStart(3, '0')}`;

  const [name, setName] = useState('');
  const [code, setCode] = useState(suggestedCode);
  const [category, setCategory] = useState('Mechanical');
  const [customCategory, setCustomCategory] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [location, setLocation] = useState('');
  const [department, setDepartment] = useState('Production');
  const [status, setStatus] = useState<EquipmentStatus>('operational');
  const [criticality, setCriticality] = useState<EquipmentCriticality>('medium');
  const [runningHours, setRunningHours] = useState<number>(0);
  const [amcContractId, setAmcContractId] = useState<string>('');
  const [mtbfHours, setMtbfHours] = useState<number>(720);
  const [mttrHours, setMttrHours] = useState<number>(3.5);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (equipmentToEdit) {
      setName(equipmentToEdit.name || '');
      setCode(equipmentToEdit.code || '');
      setCategory(equipmentToEdit.category || 'Mechanical');
      setCustomCategory('');
      setModel(equipmentToEdit.model || '');
      setSerialNumber(equipmentToEdit.serialNumber || '');
      setLocation(equipmentToEdit.location || '');
      setDepartment(equipmentToEdit.department || 'Production');
      setStatus(equipmentToEdit.status || 'operational');
      setCriticality(equipmentToEdit.criticality || 'medium');
      setRunningHours(equipmentToEdit.runningHours || 0);
      setAmcContractId(equipmentToEdit.amcContractId || '');
      setMtbfHours(equipmentToEdit.mtbfHours || 720);
      setMttrHours(equipmentToEdit.mttrHours || 3.5);
      setError(null);
    } else {
      const nextNum = equipment.length + 1;
      setName('');
      setCode(`EQ-2026-${String(nextNum).padStart(3, '0')}`);
      setCategory('Mechanical');
      setCustomCategory('');
      setModel('');
      setSerialNumber('');
      setLocation('');
      setDepartment('Production');
      setStatus('operational');
      setCriticality('medium');
      setRunningHours(0);
      setAmcContractId('');
      setMtbfHours(720);
      setMttrHours(3.5);
      setError(null);
    }
  }, [isOpen, equipmentToEdit, equipment.length]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Equipment name is required.');
      return;
    }
    if (!location.trim()) {
      setError('Facility location is required.');
      return;
    }

    const finalCategory = category === 'Other' && customCategory.trim() ? customCategory.trim() : category;
    const selectedAmc = amcContracts.find(a => a.id === amcContractId);

    if (equipmentToEdit) {
      updateEquipment(equipmentToEdit.id, {
        name: name.trim(),
        code: code.trim() || equipmentToEdit.code,
        category: finalCategory,
        model: model.trim() || equipmentToEdit.model,
        serialNumber: serialNumber.trim() || equipmentToEdit.serialNumber,
        location: location.trim(),
        department,
        status,
        criticality,
        runningHours: Number(runningHours) || 0,
        amcContractId: selectedAmc ? selectedAmc.id : undefined,
        amcContractTitle: selectedAmc ? selectedAmc.title : undefined,
        mtbfHours: Number(mtbfHours) || 720,
        mttrHours: Number(mttrHours) || 3.5,
      });
      onClose();
      return;
    }

    const newEq = createEquipment({
      name: name.trim(),
      code: code.trim() || suggestedCode,
      category: finalCategory,
      model: model.trim() || 'Standard Industrial Model',
      serialNumber: serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
      location: location.trim(),
      department,
      status,
      criticality,
      runningHours: Number(runningHours) || 0,
      installDate: new Date().toISOString().split('T')[0],
      lastMaintenanceDate: new Date().toISOString().split('T')[0],
      nextMaintenanceDate: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
      amcContractId: selectedAmc ? selectedAmc.id : undefined,
      amcContractTitle: selectedAmc ? selectedAmc.title : undefined,
      mtbfHours: Number(mtbfHours) || 720,
      mttrHours: Number(mttrHours) || 3.5,
      uptimePercentage: 99.2
    });

    if (onCreated) {
      onCreated(newEq);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {equipmentToEdit ? 'Edit Equipment & Machinery' : 'Register New Equipment'}
              </h2>
              <p className="text-xs text-slate-400">
                {equipmentToEdit ? `Updating telemetry and profile for ${equipmentToEdit.name}` : 'Add asset telemetry, location, and operational profile'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Equipment Name */}
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Equipment Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. CNC Milling Center 04, Air Handling Unit 2..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Equipment Code / Tag */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Asset Code / Tag
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Mechanical">Mechanical</option>
                <option value="Electrical">Electrical</option>
                <option value="HVAC">HVAC & Climate</option>
                <option value="Hydraulic">Hydraulic & Pneumatic</option>
                <option value="Robotics & Automation">Robotics & Automation</option>
                <option value="Packaging">Packaging</option>
                <option value="Facilities">Facilities & Utilities</option>
                <option value="Other">Other (Custom)</option>
              </select>
              {category === 'Other' && (
                <input
                  type="text"
                  placeholder="Enter custom category"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="mt-2 w-full px-3 py-1.5 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              )}
            </div>

            {/* Model */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Model / Specification
              </label>
              <input
                type="text"
                placeholder="e.g. Haas VF-4SS, Trane RTAC-200"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Serial Number */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Serial Number
              </label>
              <input
                type="text"
                placeholder="e.g. SN-9982410-X"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Facility Location */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Facility Location <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Bay 4, South Facility, Roof Level 2"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Department */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Production">Production</option>
                <option value="Packaging">Packaging</option>
                <option value="Facilities">Facilities</option>
                <option value="Utilities">Utilities & Power</option>
                <option value="Quality & Lab">Quality & Lab</option>
                <option value="Logistics">Logistics & Warehouse</option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Initial Operational Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="operational">Operational</option>
                <option value="standby">Standby / Ready</option>
                <option value="under_maintenance">Under Maintenance</option>
                <option value="breakdown">Breakdown Fault</option>
              </select>
            </div>

            {/* Criticality */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Asset Criticality
              </label>
              <select
                value={criticality}
                onChange={(e) => setCriticality(e.target.value as EquipmentCriticality)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="critical">Critical (Zero tolerated downtime)</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            {/* Running Hours */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Current Runtime Hours
              </label>
              <input
                type="number"
                min="0"
                value={runningHours}
                onChange={(e) => setRunningHours(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Linked AMC Contract */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Linked AMC Service Contract
              </label>
              <select
                value={amcContractId}
                onChange={(e) => setAmcContractId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">None / In-House Maintenance</option>
                {amcContracts.map((amc) => (
                  <option key={amc.id} value={amc.id}>
                    {amc.title} ({amc.vendorName} - SLA {amc.slaResponseHours}h)
                  </option>
                ))}
              </select>
            </div>

            {/* MTBF Estimate */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                MTBF Target (Hours)
              </label>
              <input
                type="number"
                min="10"
                value={mtbfHours}
                onChange={(e) => setMtbfHours(parseFloat(e.target.value) || 720)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* MTTR Estimate */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Target MTTR (Hours)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                value={mttrHours}
                onChange={(e) => setMttrHours(parseFloat(e.target.value) || 3.5)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Footer inside modal */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              {equipmentToEdit ? (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Equipment Changes</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Register Equipment</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
