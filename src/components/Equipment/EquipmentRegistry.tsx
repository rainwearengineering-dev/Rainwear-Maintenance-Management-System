import React, { useState } from 'react';
import { 
  Layers, 
  Search, 
  Filter, 
  Activity, 
  Clock, 
  ShieldCheck, 
  Wrench, 
  AlertTriangle, 
  CheckCircle2,
  Calendar,
  Zap,
  TrendingUp,
  Plus,
  Edit2,
  FileSpreadsheet
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { Equipment, EquipmentStatus } from '../../types';
import { CreateEquipmentModal } from './CreateEquipmentModal';
import { BulkEquipmentSheetModal } from './BulkEquipmentSheetModal';

interface EquipmentRegistryProps {
  onPlanWorkOrderForEquipment?: (eqId: string) => void;
}

export const EquipmentRegistry: React.FC<EquipmentRegistryProps> = ({ onPlanWorkOrderForEquipment }) => {
  const { equipment, workOrders, amcContracts } = useMaintenance();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [equipmentToEdit, setEquipmentToEdit] = useState<Equipment | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createEquipmentKey, setCreateEquipmentKey] = useState(0);
  const [isBulkSheetOpen, setIsBulkSheetOpen] = useState(false);

  const categories = Array.from(new Set(equipment.map(e => e.category)));

  const filteredEquipment = equipment.filter(eq => {
    if (statusFilter !== 'all' && eq.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && eq.category !== categoryFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        eq.name.toLowerCase().includes(q) ||
        eq.code.toLowerCase().includes(q) ||
        eq.location.toLowerCase().includes(q) ||
        eq.department.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const statusBadge: Record<EquipmentStatus, { label: string; style: string }> = {
    operational: { label: 'Operational', style: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    under_maintenance: { label: 'Under Maintenance', style: 'bg-blue-100 text-blue-800 border-blue-300 animate-pulse' },
    breakdown: { label: 'Breakdown Fault', style: 'bg-rose-100 text-rose-800 border-rose-300 font-bold' },
    standby: { label: 'Standby / Ready', style: 'bg-slate-100 text-slate-800 border-slate-300' }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-emerald-600" />
            Equipment & Machinery Registry
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time asset telemetry, MTBF, MTTR, runtime hours, and attached AMC contract statuses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-bulk-equipment-sheet"
            onClick={() => setIsBulkSheetOpen(true)}
            className="flex items-center gap-1.5 bg-white border border-emerald-600 text-emerald-700 hover:bg-emerald-50 px-3 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
            title="Register multiple equipment items in an Excel spreadsheet form"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Bulk Excel Registry</span>
          </button>

          <button
            id="btn-create-equipment"
            onClick={() => {
              setEquipmentToEdit(null);
              setCreateEquipmentKey(k => k + 1);
              setIsCreateModalOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Equipment</span>
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center justify-between text-xs">
        <div className="flex flex-wrap gap-2 items-center flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search equipment by code, name, location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-1.5 px-2.5 border border-slate-300 rounded-md bg-white text-slate-800"
          >
            <option value="all">All Operational Statuses</option>
            <option value="operational">Operational</option>
            <option value="under_maintenance">Under Maintenance</option>
            <option value="breakdown">Breakdown</option>
            <option value="standby">Standby</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-1.5 px-2.5 border border-slate-300 rounded-md bg-white text-slate-800"
          >
            <option value="all">All Asset Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="text-slate-500 text-xs">
          Showing {filteredEquipment.length} of {equipment.length} assets
        </div>
      </div>

      {/* Equipment Cards Grid */}
      {filteredEquipment.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-12 text-center">
          <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Equipment in Registry</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {equipment.length === 0 
              ? 'Get started by registering your plant equipment, machines, and critical assets.' 
              : 'No equipment matches the selected search and filter criteria.'}
          </p>
          {equipment.length === 0 && (
            <button
              onClick={() => {
                setEquipmentToEdit(null);
                setIsCreateModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Register First Equipment</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEquipment.map((eq) => {
            const relatedWOs = workOrders.filter(w => w.equipmentId === eq.id);
            const activeWOs = relatedWOs.filter(w => w.status !== 'completed' && w.status !== 'closed');
            const amc = amcContracts.find(a => a.id === eq.amcContractId);

            return (
              <div
                key={eq.id}
                className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-xs font-bold text-slate-500 block mb-0.5">
                        {eq.code}
                      </span>
                      <h3 className="font-bold text-sm text-slate-900 tracking-tight leading-snug">
                        {eq.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {eq.category} • Model: {eq.model}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border shrink-0 ${statusBadge[eq.status].style}`}>
                        {statusBadge[eq.status].label}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEquipmentToEdit(eq);
                          setIsCreateModalOpen(true);
                        }}
                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                        title={`Edit ${eq.name}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between text-slate-600">
                      <span>Location:</span>
                      <strong className="text-slate-800">{eq.location}</strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Department:</span>
                      <strong className="text-slate-800">{eq.department}</strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Runtime Hours:</span>
                      <strong className="text-slate-800">{eq.runningHours.toLocaleString()} hrs</strong>
                    </div>
                  </div>

                  {/* Key Reliability Metrics */}
                  <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                    <div className="bg-slate-50 p-2 rounded border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">MTBF</span>
                      <strong className="text-slate-900 text-xs">{eq.mtbfHours} hrs</strong>
                    </div>
                    <div className="bg-slate-50 p-2 rounded border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">MTTR</span>
                      <strong className="text-slate-900 text-xs">{eq.mttrHours} hrs</strong>
                    </div>
                    <div className="bg-slate-50 p-2 rounded border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">Availability</span>
                      <strong className="text-emerald-700 text-xs font-bold">{eq.uptimePercentage}%</strong>
                    </div>
                  </div>

                  {/* AMC Contract info if linked */}
                  {amc && (
                    <div className="p-2 rounded bg-indigo-50/70 border border-indigo-200 text-[11px] text-indigo-900 flex items-center justify-between">
                      <span className="flex items-center gap-1 font-medium truncate">
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span className="truncate">{amc.title}</span>
                      </span>
                      <span className="font-bold shrink-0 ml-1">SLA: {amc.slaResponseHours}h</span>
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-500 text-[11px]">
                    {activeWOs.length > 0 ? (
                      <strong className="text-indigo-600">{activeWOs.length} Active Work Order(s)</strong>
                    ) : (
                      <span>No open faults</span>
                    )}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEquipmentToEdit(eq);
                        setIsCreateModalOpen(true);
                      }}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold flex items-center gap-1 transition-colors border border-slate-200"
                      title={`Edit ${eq.name}`}
                    >
                      <Edit2 className="w-3 h-3" /> Edit
                    </button>

                    <button
                      onClick={() => onPlanWorkOrderForEquipment && onPlanWorkOrderForEquipment(eq.id)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Wrench className="w-3 h-3" /> Dispatch WO
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateEquipmentModal
        key={equipmentToEdit ? `edit-${equipmentToEdit.id}` : `create-eq-${createEquipmentKey}`}
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEquipmentToEdit(null);
        }}
        equipmentToEdit={equipmentToEdit}
      />

      <BulkEquipmentSheetModal
        isOpen={isBulkSheetOpen}
        onClose={() => setIsBulkSheetOpen(false)}
      />
    </div>
  );
};
