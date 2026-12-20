import React, { useState } from 'react';
import { 
  Smartphone, 
  Wrench, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Wifi, 
  WifiOff, 
  Play, 
  Pause, 
  CheckSquare, 
  Boxes, 
  AlertTriangle, 
  Camera, 
  FileCheck,
  ChevronRight,
  Send
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { WorkOrder } from '../../types';

interface FieldTechnicianViewProps {
  onSelectWorkOrder: (id: string) => void;
}

export const FieldTechnicianView: React.FC<FieldTechnicianViewProps> = ({ onSelectWorkOrder }) => {
  const { 
    workOrders, 
    technicians, 
    isOnline, 
    setIsOnline, 
    updateWorkOrderStatus, 
    toggleChecklistItem, 
    addNotification,
    offlineQueue,
    syncOfflineQueue
  } = useMaintenance();

  const [selectedTechId, setSelectedTechId] = useState<string>(technicians[0]?.id || '');
  const activeTech = technicians.find(t => t.id === selectedTechId) || technicians[0] || null;

  if (!activeTech) {
    return (
      <div className="max-w-xl mx-auto p-12 text-center bg-white rounded-xl border border-slate-200 shadow-sm space-y-4">
        <Smartphone className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Technician Terminal Standby</h2>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          No technicians are currently registered in the database. Please register a technician in the Technicians tab to operate the mobile field execution terminal.
        </p>
      </div>
    );
  }

  // Work orders assigned to this technician
  const assignedWorkOrders = workOrders.filter(w => 
    w.assignedTechnicianIds.includes(activeTech.id) || 
    w.assignedTechnicianNames.includes(activeTech.name)
  );

  const activeJobs = assignedWorkOrders.filter(w => w.status !== 'completed' && w.status !== 'closed');
  const completedJobs = assignedWorkOrders.filter(w => w.status === 'completed' || w.status === 'closed');

  const [activeJob, setActiveJob] = useState<WorkOrder | null>(activeJobs[0] || null);
  const [quickNote, setQuickNote] = useState('');

  const handleStartJob = (woId: string) => {
    updateWorkOrderStatus(woId, 'in_progress');
    addNotification(
      'Field Technician Clocked In',
      `${activeTech.name} initiated job execution in field.`,
      'info',
      'field'
    );
  };

  const handleCompleteJob = (woId: string) => {
    updateWorkOrderStatus(woId, 'completed');
    addNotification(
      'Field Work Order Completed',
      `${activeTech.name} finalized maintenance & signed off task.`,
      'info',
      'field'
    );
  };

  const handleSendFieldNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNote.trim()) return;
    addNotification(
      `Field Note from ${activeTech.name}`,
      `Asset log update: "${quickNote.trim()}" (Location: ${activeTech.location.zone})`,
      'info',
      'field'
    );
    setQuickNote('');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-12">
      {/* Mobile Header Banner */}
      <div className="bg-slate-900 text-white p-4 rounded-xl shadow-lg border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-base text-white">Technician Field Terminal</h1>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 font-semibold">
                Mobile Mode
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Touch-optimized workflow with offline data synchronization
            </p>
          </div>
        </div>

        {/* Technician Selector & Offline Toggle */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <select
            value={selectedTechId}
            onChange={(e) => setSelectedTechId(e.target.value)}
            className="flex-1 sm:flex-initial bg-slate-800 text-white text-xs border border-slate-700 rounded-lg px-2.5 py-1.5 font-medium"
          >
            {technicians.map(t => (
              <option key={t.id} value={t.id}>{t.name} ({t.roleTitle.split(' ')[0]})</option>
            ))}
          </select>

          <button
            onClick={() => setIsOnline(!isOnline)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              isOnline 
                ? 'bg-slate-800 text-emerald-400 border border-slate-700' 
                : 'bg-amber-600 text-white border border-amber-500 animate-pulse'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </button>
        </div>
      </div>

      {/* Offline Alert Box if disconnected */}
      {!isOnline && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Local Field Storage Engaged.</strong> Checklist steps, labor, and spare parts are securely saved on your device and will sync automatically.
            </span>
          </div>
          {offlineQueue.length > 0 && (
            <button
              onClick={syncOfflineQueue}
              className="px-2.5 py-1 bg-amber-700 text-white rounded font-bold text-[11px] shrink-0 ml-2"
            >
              Sync ({offlineQueue.length})
            </button>
          )}
        </div>
      )}

      {/* Active Shift Stats Bar */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-[10px] text-slate-400 block font-semibold uppercase">Assigned Jobs</span>
          <span className="text-xl font-bold text-slate-900">{activeJobs.length} Active</span>
        </div>
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-[10px] text-slate-400 block font-semibold uppercase">Current Zone</span>
          <span className="text-xs font-bold text-emerald-700 truncate block mt-1">
            {activeTech.location.zone.split(' ')[0]}
          </span>
        </div>
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-[10px] text-slate-400 block font-semibold uppercase">Shift Score</span>
          <span className="text-xl font-bold text-indigo-600">{activeTech.productivityScore}%</span>
        </div>
      </div>

      {/* Main Field Job Execution Card */}
      {activeJobs.length > 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                  {activeJobs[0].code}
                </span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  {activeJobs[0].priority} Priority
                </span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {activeJobs[0].status.replace('_', ' ')}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-1">
                {activeJobs[0].title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{activeJobs[0].equipmentName} ({activeJobs[0].equipmentLocation})</span>
              </p>
            </div>

            <button
              onClick={() => onSelectWorkOrder(activeJobs[0].id)}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-md border border-emerald-200 shrink-0"
            >
              Full Details →
            </button>
          </div>

          {/* Quick Action Touch Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {activeJobs[0].status !== 'in_progress' ? (
              <button
                onClick={() => handleStartJob(activeJobs[0].id)}
                className="col-span-1 p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <Play className="w-4 h-4 fill-white" /> Clock In / Start Work
              </button>
            ) : (
              <button
                onClick={() => handleCompleteJob(activeJobs[0].id)}
                className="col-span-1 p-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Finalize & Sign Off
              </button>
            )}

            <button
              onClick={() => onSelectWorkOrder(activeJobs[0].id)}
              className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Boxes className="w-4 h-4 text-slate-600" /> Log Spare Parts ({activeJobs[0].partsUsed.length})
            </button>

            <button
              onClick={() => onSelectWorkOrder(activeJobs[0].id)}
              className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-colors col-span-2 sm:col-span-1"
            >
              <FileCheck className="w-4 h-4 text-slate-600" /> Labor Time Log
            </button>
          </div>

          {/* Large Touch Checklist */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                Field Inspection Checklist
              </h3>
              <span className="text-xs text-slate-500 font-semibold">
                {activeJobs[0].checklist.filter(c => c.completed).length} of {activeJobs[0].checklist.length} Completed
              </span>
            </div>

            <div className="space-y-2">
              {activeJobs[0].checklist.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    toggleChecklistItem(activeJobs[0].id, item.id);
                  }}
                  className={`p-3 rounded-lg border flex items-center gap-3 cursor-pointer transition-colors ${
                    item.completed 
                      ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950' 
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border transition-colors ${
                    item.completed ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                  }`}>
                    {item.completed && <CheckSquare className="w-3.5 h-3.5" />}
                  </div>
                  <span className={`text-xs font-medium ${item.completed ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                    {item.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Direct Mobile Field Note Input */}
          <form onSubmit={handleSendFieldNote} className="pt-2 border-t border-slate-100 flex gap-2">
            <input
              type="text"
              placeholder="Add field observation note..."
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              className="flex-1 p-2.5 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white"
            />
            <button
              type="submit"
              className="px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              <Send className="w-3.5 h-3.5" /> Log Note
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
          <h3 className="font-bold text-sm text-slate-900">All Scheduled Tasks Completed!</h3>
          <p className="text-xs text-slate-500">
            No pending work orders currently assigned to {activeTech.name}. Stand by for new dispatches.
          </p>
        </div>
      )}

      {/* All Queue List for Field Technician */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
          All Field Work Queue ({assignedWorkOrders.length})
        </h3>

        <div className="divide-y divide-slate-100">
          {assignedWorkOrders.map((wo) => (
            <div
              key={wo.id}
              onClick={() => onSelectWorkOrder(wo.id)}
              className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 px-2 rounded transition-colors text-xs"
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-slate-700">{wo.code}</span>
                  <span className="font-bold text-slate-900">{wo.title}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Asset: {wo.equipmentName} • Due: {wo.scheduledDueDate}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                  wo.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                }`}>
                  {wo.status.replace('_', ' ')}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
