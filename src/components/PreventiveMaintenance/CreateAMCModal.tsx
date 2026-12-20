import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, Save, Plus } from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { AMCContract } from '../../types';

interface CreateAMCModalProps {
  isOpen: boolean;
  onClose: () => void;
  amcToEdit?: AMCContract | null;
}

export const CreateAMCModal: React.FC<CreateAMCModalProps> = ({ isOpen, onClose, amcToEdit }) => {
  const { equipment, createAMCContract, updateAMCContract } = useMaintenance();

  const [title, setTitle] = useState('');
  const [contractNumber, setContractNumber] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 86400000 * 365).toISOString().split('T')[0]
  );
  const [slaResponseHours, setSlaResponseHours] = useState(4);
  const [annualCost, setAnnualCost] = useState(15000);
  const [scheduledVisitsPerYear, setScheduledVisitsPerYear] = useState(4);
  const [completedVisits, setCompletedVisits] = useState(0);
  const [status, setStatus] = useState<AMCContract['status']>('active');
  const [nextVisitDate, setNextVisitDate] = useState('');
  const [coveredEquipmentIds, setCoveredEquipmentIds] = useState<string[]>([]);
  const [scopeOfWork, setScopeOfWork] = useState('');

  useEffect(() => {
    if (amcToEdit) {
      setTitle(amcToEdit.title || '');
      setContractNumber(amcToEdit.contractNumber || '');
      setVendorName(amcToEdit.vendorName || '');
      setContactPerson(amcToEdit.contactPerson || '');
      setContactPhone(amcToEdit.contactPhone || '');
      setContactEmail(amcToEdit.contactEmail || '');
      setStartDate(amcToEdit.startDate || new Date().toISOString().split('T')[0]);
      setEndDate(amcToEdit.endDate || new Date(Date.now() + 86400000 * 365).toISOString().split('T')[0]);
      setSlaResponseHours(amcToEdit.slaResponseHours || 4);
      setAnnualCost(amcToEdit.annualCost || 10000);
      setScheduledVisitsPerYear(amcToEdit.scheduledVisitsPerYear || 4);
      setCompletedVisits(amcToEdit.completedVisits || 0);
      setStatus(amcToEdit.status || 'active');
      setNextVisitDate(amcToEdit.nextVisitDate || '');
      setCoveredEquipmentIds(amcToEdit.coveredEquipmentIds || []);
      setScopeOfWork(amcToEdit.scopeOfWork || '');
    } else {
      setTitle('');
      setContractNumber(`AMC-2026-CTR-0${Math.floor(Math.random() * 90 + 10)}`);
      setVendorName('');
      setContactPerson('');
      setContactPhone('');
      setContactEmail('');
      setStartDate(new Date().toISOString().split('T')[0]);
      setEndDate(new Date(Date.now() + 86400000 * 365).toISOString().split('T')[0]);
      setSlaResponseHours(4);
      setAnnualCost(15000);
      setScheduledVisitsPerYear(4);
      setCompletedVisits(0);
      setStatus('active');
      setNextVisitDate(new Date(Date.now() + 86400000 * 90).toISOString().split('T')[0]);
      setCoveredEquipmentIds(equipment[0]?.id ? [equipment[0].id] : []);
      setScopeOfWork('');
    }
  }, [isOpen, amcToEdit, equipment]);

  if (!isOpen) return null;

  const toggleEquipment = (id: string) => {
    if (coveredEquipmentIds.includes(id)) {
      setCoveredEquipmentIds(coveredEquipmentIds.filter(e => e !== id));
    } else {
      setCoveredEquipmentIds([...coveredEquipmentIds, id]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !vendorName.trim()) return;

    const coveredNames = coveredEquipmentIds.map(id => {
      const eq = equipment.find(e => e.id === id);
      return eq ? eq.name : 'Asset';
    });

    if (amcToEdit) {
      updateAMCContract(amcToEdit.id, {
        title: title.trim(),
        contractNumber: contractNumber.trim() || amcToEdit.contractNumber,
        vendorName: vendorName.trim(),
        contactPerson: contactPerson.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        startDate,
        endDate,
        slaResponseHours: Number(slaResponseHours) || 4,
        annualCost: Number(annualCost) || 10000,
        scheduledVisitsPerYear: Number(scheduledVisitsPerYear) || 4,
        completedVisits: Number(completedVisits) || 0,
        status,
        nextVisitDate: nextVisitDate || amcToEdit.nextVisitDate,
        coveredEquipmentIds,
        coveredEquipmentNames: coveredNames,
        scopeOfWork: scopeOfWork.trim() || amcToEdit.scopeOfWork,
      });
      onClose();
      return;
    }

    createAMCContract({
      title: title.trim(),
      contractNumber: contractNumber.trim(),
      vendorName: vendorName.trim(),
      contactPerson: contactPerson.trim(),
      contactPhone: contactPhone.trim(),
      contactEmail: contactEmail.trim(),
      startDate,
      endDate,
      slaResponseHours: Number(slaResponseHours) || 4,
      annualCost: Number(annualCost) || 10000,
      scheduledVisitsPerYear: Number(scheduledVisitsPerYear) || 4,
      coveredEquipmentIds,
      coveredEquipmentNames: coveredNames,
      scopeOfWork: scopeOfWork.trim() || 'Comprehensive preventive servicing and priority emergency dispatch.'
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="font-bold text-base">
                {amcToEdit ? 'Edit Annual Maintenance Contract (AMC)' : 'New Annual Maintenance Contract (AMC)'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {amcToEdit ? `Updating contract parameters for ${amcToEdit.contractNumber}` : 'Register vendor SLA, service coverage, and annual terms'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contract Number</label>
              <input
                type="text"
                required
                value={contractNumber}
                onChange={(e) => setContractNumber(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-md font-mono text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contract Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Total Chiller Service & Overhaul"
                className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vendor / Contractor</label>
              <input
                type="text"
                required
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="e.g. Carrier Global Services"
                className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="e.g. Robert Sterling"
                className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+1 (800) 555-0199"
                className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contact Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="service@vendor.com"
                className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">SLA Response (Hrs)</label>
              <input
                type="number"
                min="1"
                value={slaResponseHours}
                onChange={(e) => setSlaResponseHours(parseInt(e.target.value) || 4)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Annual Cost ($)</label>
              <input
                type="number"
                min="0"
                value={annualCost}
                onChange={(e) => setAnnualCost(parseInt(e.target.value) || 10000)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Expiry Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contract Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AMCContract['status'])}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              >
                <option value="active">Active</option>
                <option value="expiring_soon">Expiring Soon</option>
                <option value="expired">Expired</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Next Visit Date</label>
              <input
                type="date"
                value={nextVisitDate}
                onChange={(e) => setNextVisitDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Scheduled Visits / Year</label>
              <input
                type="number"
                min="1"
                value={scheduledVisitsPerYear}
                onChange={(e) => setScheduledVisitsPerYear(parseInt(e.target.value) || 4)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Completed Visits</label>
              <input
                type="number"
                min="0"
                value={completedVisits}
                onChange={(e) => setCompletedVisits(parseInt(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Covered Equipment Assets
            </label>
            {equipment.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-200">
                No equipment registered in the database yet. You can register equipment first or update the AMC contract coverage later.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-md bg-slate-50">
                {equipment.map(eq => {
                  const isSelected = coveredEquipmentIds.includes(eq.id);
                  return (
                    <label key={eq.id} className="flex items-center gap-2 cursor-pointer text-xs p-1 hover:bg-white rounded">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleEquipment(eq.id)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="truncate">{eq.code} - {eq.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Scope of Work & SLA Coverage</label>
            <textarea
              rows={3}
              value={scopeOfWork}
              onChange={(e) => setScopeOfWork(e.target.value)}
              placeholder="Detail scheduled visits, included spare parts discounts, eddy current testing, OEM warranty terms..."
              className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
            />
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
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-semibold shadow-xs flex items-center gap-1.5"
            >
              {amcToEdit ? (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save AMC Changes</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Register AMC Contract</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
