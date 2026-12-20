import React, { useState, useEffect } from 'react';
import { X, Wrench, Plus, ShieldCheck, AlertCircle, Save, Calendar, User, MapPin, Tag } from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { ToolItem, ToolType, ToolStatus, ToolCondition } from '../../types';

interface CreateToolModalProps {
  isOpen: boolean;
  onClose: () => void;
  toolToEdit?: ToolItem | null;
}

const TOOL_CATEGORIES = [
  'Drills & Drivers',
  'Wrenches & Fastening',
  'Grinders & Cutters',
  'Saws & Cutting Tools',
  'Torque & Measuring',
  'Electrical & Diagnostic',
  'Pliers, Clamps & Vices',
  'Pneumatic & Air Tools',
  'Hydraulic Tools',
  'Safety & Rigging',
  'General Hand Tools',
  'Other'
];

export const CreateToolModal: React.FC<CreateToolModalProps> = ({
  isOpen,
  onClose,
  toolToEdit
}) => {
  const { tools, technicians, createTool, updateTool } = useMaintenance();

  const nextNum = tools.length + 1;
  const suggestedCode = `PT-2026-${String(nextNum).padStart(3, '0')}`;

  const [code, setCode] = useState(suggestedCode);
  const [name, setName] = useState('');
  const [type, setType] = useState<ToolType>('power_tool');
  const [category, setCategory] = useState('Drills & Drivers');
  const [brand, setBrand] = useState('DeWalt');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [location, setLocation] = useState('Tool Crib A - Shelf 1');
  const [status, setStatus] = useState<ToolStatus>('available');
  const [condition, setCondition] = useState<ToolCondition>('good');
  const [assignedTechnicianId, setAssignedTechnicianId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [purchaseCost, setPurchaseCost] = useState<number>(0);
  const [requiresCalibration, setRequiresCalibration] = useState(false);
  const [lastCalibrationDate, setLastCalibrationDate] = useState('');
  const [nextCalibrationDate, setNextCalibrationDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (toolToEdit) {
      setCode(toolToEdit.code || '');
      setName(toolToEdit.name || '');
      setType(toolToEdit.type || 'power_tool');
      setCategory(toolToEdit.category || 'Drills & Drivers');
      setBrand(toolToEdit.brand || '');
      setModel(toolToEdit.model || '');
      setSerialNumber(toolToEdit.serialNumber || '');
      setLocation(toolToEdit.location || 'Tool Crib A');
      setStatus(toolToEdit.status || 'available');
      setCondition(toolToEdit.condition || 'good');
      setAssignedTechnicianId(toolToEdit.assignedTechnicianId || '');
      setPurchaseDate(toolToEdit.purchaseDate || new Date().toISOString().split('T')[0]);
      setPurchaseCost(toolToEdit.purchaseCost || 0);
      setRequiresCalibration(toolToEdit.requiresCalibration || false);
      setLastCalibrationDate(toolToEdit.lastCalibrationDate || '');
      setNextCalibrationDate(toolToEdit.nextCalibrationDate || '');
      setNotes(toolToEdit.notes || '');
      setError(null);
    } else {
      const nextN = tools.length + 1;
      const prefix = type === 'hand_tool' ? 'HT-2026-' : 'PT-2026-';
      setCode(`${prefix}${String(nextN).padStart(3, '0')}`);
      setName('');
      setType('power_tool');
      setCategory('Drills & Drivers');
      setBrand('DeWalt');
      setModel('');
      setSerialNumber('');
      setLocation('Tool Crib A - Shelf 1');
      setStatus('available');
      setCondition('good');
      setAssignedTechnicianId('');
      setPurchaseDate(new Date().toISOString().split('T')[0]);
      setPurchaseCost(0);
      setRequiresCalibration(false);
      setLastCalibrationDate('');
      setNextCalibrationDate('');
      setNotes('');
      setError(null);
    }
  }, [isOpen, toolToEdit, tools.length]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const assignedTech = assignedTechnicianId ? technicians.find(t => t.id === assignedTechnicianId) : undefined;
    const finalStatus = assignedTechnicianId ? 'checked_out' : status;

    if (toolToEdit) {
      updateTool(toolToEdit.id, {
        code: code.trim() || toolToEdit.code,
        name: name.trim() || toolToEdit.name,
        type,
        category,
        brand: brand.trim() || 'Standard',
        model: model.trim() || 'Standard',
        serialNumber: serialNumber.trim() || toolToEdit.serialNumber,
        location: location.trim() || 'Tool Crib A',
        status: finalStatus,
        condition,
        assignedTechnicianId: assignedTechnicianId || undefined,
        assignedTechnicianName: assignedTech?.name || undefined,
        purchaseDate,
        purchaseCost: Number(purchaseCost) || 0,
        requiresCalibration,
        lastCalibrationDate: requiresCalibration ? lastCalibrationDate : undefined,
        nextCalibrationDate: requiresCalibration ? nextCalibrationDate : undefined,
        notes: notes.trim()
      });
    } else {
      createTool({
        code: code.trim(),
        name: name.trim(),
        type,
        category,
        brand: brand.trim(),
        model: model.trim(),
        serialNumber: serialNumber.trim(),
        location: location.trim(),
        status: finalStatus,
        condition,
        assignedTechnicianId: assignedTechnicianId || undefined,
        assignedTechnicianName: assignedTech?.name || undefined,
        checkedOutDate: assignedTechnicianId ? new Date().toISOString().split('T')[0] : undefined,
        purchaseDate,
        purchaseCost: Number(purchaseCost) || 0,
        requiresCalibration,
        lastCalibrationDate: requiresCalibration ? lastCalibrationDate : undefined,
        nextCalibrationDate: requiresCalibration ? nextCalibrationDate : undefined,
        notes: notes.trim()
      });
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
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {toolToEdit ? 'Edit Hand & Power Tool' : 'Register New Hand / Power Tool'}
              </h2>
              <p className="text-xs text-slate-400">
                {toolToEdit ? `Updating profile and crib location for ${toolToEdit.code}` : 'Add equipment to crib inventory, checkout status & calibration tracking'}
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
            {/* Tool Code / Tag */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tool Code / Barcode Tag
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. PT-2026-001"
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Tool Type */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tool Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ToolType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="power_tool">Power Tool (Cordless / Electric / Pneumatic)</option>
                <option value="hand_tool">Hand Tool (Manual / Mechanical)</option>
                <option value="measuring_diagnostic">Measuring & Diagnostic Device</option>
                <option value="safety_rigging">Safety, Lifting & Rigging Tool</option>
              </select>
            </div>

            {/* Tool Name */}
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Tool Name / Description
              </label>
              <input
                type="text"
                placeholder="e.g. Milwaukee M18 FUEL 1/2&quot; High Torque Impact Wrench"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tool Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {TOOL_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Brand / Manufacturer */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Brand / Manufacturer
              </label>
              <input
                type="text"
                placeholder="e.g. DeWalt, Milwaukee, Fluke, Snap-on, Bosch..."
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Model */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Model Number
              </label>
              <input
                type="text"
                placeholder="e.g. DCD996B, 2767-20, 87V"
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
                placeholder="e.g. SN-8829104"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Crib / Storage Location */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Storage / Crib Location
              </label>
              <input
                type="text"
                placeholder="e.g. Tool Crib A - Cabinet 2 - Shelf B"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Operational Status */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ToolStatus)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="available">Available in Crib</option>
                <option value="checked_out">Checked Out to Tech</option>
                <option value="maintenance">Under Repair / Maintenance</option>
                <option value="calibration_due">Calibration Due</option>
                <option value="retired">Retired / Decommissioned</option>
              </select>
            </div>

            {/* Physical Condition */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Physical Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ToolCondition)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="new">Brand New</option>
                <option value="good">Good Condition</option>
                <option value="fair">Fair (Normal Wear)</option>
                <option value="needs_service">Needs Service / Inspection</option>
              </select>
            </div>

            {/* Assigned Technician (Optional Checkout) */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Checked Out To (Optional)
              </label>
              <select
                value={assignedTechnicianId}
                onChange={(e) => setAssignedTechnicianId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">None / In Tool Crib</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.roleTitle})
                  </option>
                ))}
              </select>
            </div>

            {/* Purchase Date */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Purchase Date
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Purchase Cost */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Purchase Cost
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={purchaseCost}
                onChange={(e) => setPurchaseCost(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Calibration Panel */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="requiresCalibration"
                checked={requiresCalibration}
                onChange={(e) => setRequiresCalibration(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <label htmlFor="requiresCalibration" className="font-semibold text-slate-800 cursor-pointer">
                Requires Periodic Calibration (e.g. Torque Wrenches, Multimeters, Gauges)
              </label>
            </div>

            {requiresCalibration && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Last Calibration Date</label>
                  <input
                    type="date"
                    value={lastCalibrationDate}
                    onChange={(e) => setLastCalibrationDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Next Calibration Due Date</label>
                  <input
                    type="date"
                    value={nextCalibrationDate}
                    onChange={(e) => setNextCalibrationDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Inspection Notes / Special Instructions
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Calibrated to ISO 6789. Requires clean storage in dry cabinet."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{toolToEdit ? 'Save Changes' : 'Register Tool'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
