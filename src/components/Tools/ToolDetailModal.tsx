import React, { useState } from 'react';
import {
  X,
  Wrench,
  User,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Clock,
  MapPin,
  Tag,
  ShieldCheck,
  Edit2,
  Trash2,
  LogIn,
  LogOut,
  Sparkles,
  Zap,
  Hammer
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { ToolItem, ToolCondition } from '../../types';

interface ToolDetailModalProps {
  tool: ToolItem | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (tool: ToolItem) => void;
}

export const ToolDetailModal: React.FC<ToolDetailModalProps> = ({
  tool,
  isOpen,
  onClose,
  onEdit
}) => {
  const { technicians, checkOutTool, checkInTool, deleteTool, formatCurrency } = useMaintenance();

  const [showCheckOutForm, setShowCheckOutForm] = useState(false);
  const [selectedTechId, setSelectedTechId] = useState('');
  const [expectedReturnDate, setExpectedReturnDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [checkOutNotes, setCheckOutNotes] = useState('');

  const [showCheckInForm, setShowCheckInForm] = useState(false);
  const [returnCondition, setReturnCondition] = useState<ToolCondition>('good');
  const [returnNotes, setReturnNotes] = useState('');

  if (!isOpen || !tool) return null;

  const handleConfirmCheckOut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTechId) {
      alert('Please select a technician to check out the tool.');
      return;
    }
    checkOutTool(tool.id, selectedTechId, expectedReturnDate, checkOutNotes);
    setShowCheckOutForm(false);
    onClose();
  };

  const handleConfirmCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    checkInTool(tool.id, returnCondition, returnNotes);
    setShowCheckInForm(false);
    onClose();
  };

  const handleDelete = () => {
    if (confirm(`Are you sure you want to remove ${tool.name} (${tool.code}) from inventory?`)) {
      deleteTool(tool.id);
      onClose();
    }
  };

  const statusConfig = {
    available: { label: 'Available in Crib', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    checked_out: { label: 'Checked Out', bg: 'bg-blue-100 text-blue-800 border-blue-300' },
    maintenance: { label: 'Under Repair', bg: 'bg-amber-100 text-amber-800 border-amber-300' },
    calibration_due: { label: 'Calibration Due', bg: 'bg-rose-100 text-rose-800 border-rose-300 font-bold' },
    retired: { label: 'Retired', bg: 'bg-slate-100 text-slate-700 border-slate-300' }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              {tool.type === 'power_tool' ? <Zap className="w-5 h-5" /> : <Hammer className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                  {tool.code}
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${statusConfig[tool.status]?.bg}`}>
                  {statusConfig[tool.status]?.label}
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-1 leading-snug">
                {tool.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                onEdit(tool);
                onClose();
              }}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
              title="Edit tool"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-md transition-colors"
              title="Delete tool"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Action Bar (Check Out / Check In) */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-slate-400 block mb-0.5">CURRENT ASSIGNMENT</span>
              {tool.status === 'checked_out' && tool.assignedTechnicianName ? (
                <div className="flex items-center gap-1.5 text-slate-800 font-bold">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span>Checked out to {tool.assignedTechnicianName}</span>
                  {tool.expectedReturnDate && (
                    <span className="text-slate-500 font-normal">
                      • Return due: {tool.expectedReturnDate}
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>In Tool Crib ({tool.location})</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {tool.status === 'checked_out' ? (
                <button
                  type="button"
                  onClick={() => setShowCheckInForm(!showCheckInForm)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Check In / Return Tool</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowCheckOutForm(!showCheckOutForm)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Check Out to Technician</span>
                </button>
              )}
            </div>
          </div>

          {/* Checkout Form */}
          {showCheckOutForm && (
            <form onSubmit={handleConfirmCheckOut} className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-3 animate-in fade-in">
              <h4 className="font-bold text-emerald-900 flex items-center gap-1.5 text-xs">
                <LogOut className="w-4 h-4 text-emerald-700" /> Check Out Tool to Technician
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-emerald-800 mb-1">Select Technician *</label>
                  <select
                    required
                    value={selectedTechId}
                    onChange={(e) => setSelectedTechId(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-emerald-300 rounded bg-white text-slate-900 text-xs focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="">-- Choose Field Tech --</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.roleTitle})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-emerald-800 mb-1">Expected Return Date</label>
                  <input
                    type="date"
                    value={expectedReturnDate}
                    onChange={(e) => setExpectedReturnDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-emerald-300 rounded bg-white text-slate-900 text-xs focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-emerald-800 mb-1">Checkout Reason / Job Assignment</label>
                  <input
                    type="text"
                    placeholder="e.g. Work Order WO-2026-004 motor overhaul"
                    value={checkOutNotes}
                    onChange={(e) => setCheckOutNotes(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-emerald-300 rounded bg-white text-slate-900 text-xs focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCheckOutForm(false)}
                  className="px-3 py-1 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold shadow-xs"
                >
                  Confirm Check Out
                </button>
              </div>
            </form>
          )}

          {/* Checkin Form */}
          {showCheckInForm && (
            <form onSubmit={handleConfirmCheckIn} className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3 animate-in fade-in">
              <h4 className="font-bold text-blue-900 flex items-center gap-1.5 text-xs">
                <LogIn className="w-4 h-4 text-blue-700" /> Return Tool to Crib
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-blue-800 mb-1">Returned Condition</label>
                  <select
                    value={returnCondition}
                    onChange={(e) => setReturnCondition(e.target.value as ToolCondition)}
                    className="w-full px-2.5 py-1.5 border border-blue-300 rounded bg-white text-slate-900 text-xs focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="good">Good (Clean & Fully Functional)</option>
                    <option value="fair">Fair (Normal Wear)</option>
                    <option value="needs_service">Needs Service / Fault Detected</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-blue-800 mb-1">Inspection / Return Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Battery recharged, bits returned"
                    value={returnNotes}
                    onChange={(e) => setReturnNotes(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-blue-300 rounded bg-white text-slate-900 text-xs focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCheckInForm(false)}
                  className="px-3 py-1 bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 rounded text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold shadow-xs"
                >
                  Confirm Tool Check In
                </button>
              </div>
            </form>
          )}

          {/* Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Brand / Make</span>
              <span className="text-slate-800 font-bold">{tool.brand}</span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Model Number</span>
              <span className="text-slate-800 font-mono font-bold">{tool.model || 'N/A'}</span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Serial Number</span>
              <span className="text-slate-800 font-mono font-bold">{tool.serialNumber || 'N/A'}</span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Category</span>
              <span className="text-slate-800 font-medium">{tool.category}</span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Storage Location</span>
              <span className="text-slate-800 font-medium">{tool.location}</span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">Condition</span>
              <span className="text-slate-800 font-bold uppercase">{tool.condition}</span>
            </div>
          </div>

          {/* Calibration & Inspection Info */}
          {tool.requiresCalibration && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>Calibration & Measurement Certification</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 block">Last Calibration</span>
                  <span className="font-semibold text-slate-800">{tool.lastCalibrationDate || 'Not recorded'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Next Calibration Due</span>
                  <span className="font-bold text-rose-700">{tool.nextCalibrationDate || 'Pending scheduling'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          {tool.notes && (
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
              <span className="font-bold text-slate-700 block mb-1">Notes & Specifications</span>
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{tool.notes}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Registered: {tool.purchaseDate} {tool.purchaseCost ? `• Cost: ${formatCurrency(tool.purchaseCost)}` : ''}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
