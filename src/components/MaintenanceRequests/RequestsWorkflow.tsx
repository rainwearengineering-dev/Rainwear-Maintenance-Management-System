import React, { useState } from 'react';
import { 
  Inbox, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertTriangle, 
  ArrowRight, 
  Layers, 
  User, 
  Calendar, 
  FileText, 
  Wrench,
  Sparkles,
  Paperclip
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { MaintenanceRequest, Priority } from '../../types';

interface RequestsWorkflowProps {
  onNavigateToWorkOrder?: (woId: string) => void;
}

export const RequestsWorkflow: React.FC<RequestsWorkflowProps> = ({ onNavigateToWorkOrder }) => {
  const { 
    requests, 
    equipment, 
    technicians, 
    submitRequest, 
    approveRequest, 
    rejectRequest, 
    currentRole 
  } = useMaintenance();

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [approvingRequest, setApprovingRequest] = useState<MaintenanceRequest | null>(null);
  const [rejectingRequest, setRejectingRequest] = useState<MaintenanceRequest | null>(null);

  // Submit Form state
  const [reqTitle, setReqTitle] = useState('');
  const [reqDescription, setReqDescription] = useState('');
  const [reqEquipmentId, setReqEquipmentId] = useState(equipment[0]?.id || '');
  const [customEquipmentName, setCustomEquipmentName] = useState('');
  const [reqUrgency, setReqUrgency] = useState<Priority>('medium');
  const [reportedBy, setReportedBy] = useState('Shift Operator');
  const [reportedByEmail, setReportedByEmail] = useState('operator@facilitymaint.io');
  const [attachmentName, setAttachmentName] = useState('');

  // Approval Modal state
  const [approvalPriority, setApprovalPriority] = useState<Priority>('medium');
  const [assignedTechId, setAssignedTechId] = useState(technicians[0]?.id || '');
  const [scheduledDueDate, setScheduledDueDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );

  // Rejection state
  const [rejectionReason, setRejectionReason] = useState('');

  // Filter tab: 'pending' | 'approved' | 'rejected' | 'all'
  const [activeFilter, setActiveFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');

  const filteredRequests = requests.filter(r => {
    if (activeFilter === 'pending') return r.status === 'pending_approval';
    if (activeFilter === 'approved') return r.status === 'approved';
    if (activeFilter === 'rejected') return r.status === 'rejected';
    return true;
  });

  const pendingCount = requests.filter(r => r.status === 'pending_approval').length;

  const handleOpenApprove = (req: MaintenanceRequest) => {
    setApprovingRequest(req);
    setApprovalPriority(req.urgency);
  };

  const handleConfirmApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingRequest) return;
    const wo = approveRequest(approvingRequest.id, approvalPriority, assignedTechId, scheduledDueDate);
    setApprovingRequest(null);
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingRequest || !rejectionReason.trim()) return;
    rejectRequest(rejectingRequest.id, rejectionReason.trim());
    setRejectingRequest(null);
    setRejectionReason('');
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    if (equipment.length > 0 && !reqEquipmentId && !customEquipmentName.trim()) return;

    const eq = equipment.find(e => e.id === reqEquipmentId);

    submitRequest({
      title: reqTitle.trim(),
      description: reqDescription.trim(),
      equipmentId: eq ? eq.id : (reqEquipmentId === '__custom__' ? '' : reqEquipmentId),
      equipmentName: eq ? eq.name : (customEquipmentName.trim() || 'Facility Machinery'),
      location: eq ? eq.location : 'Main Plant Site',
      urgency: reqUrgency,
      reportedBy: reportedBy.trim(),
      reportedByEmail: reportedByEmail.trim(),
      attachmentName: attachmentName || undefined
    });

    setShowSubmitModal(false);
    setReqTitle('');
    setReqDescription('');
    setCustomEquipmentName('');
    setAttachmentName('');
  };

  const urgencyBadge: Record<Priority, string> = {
    critical: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
    high: 'bg-orange-100 text-orange-800 border-orange-300 font-semibold',
    medium: 'bg-amber-100 text-amber-800 border-amber-300',
    low: 'bg-slate-100 text-slate-700 border-slate-300'
  };

  const handleOpenSubmitModal = () => {
    setReqTitle('');
    setReqDescription('');
    setReqEquipmentId(equipment[0]?.id || '');
    setCustomEquipmentName('');
    setReqUrgency('medium');
    setReportedBy('Shift Operator');
    setReportedByEmail('operator@facilitymaint.io');
    setAttachmentName('');
    setShowSubmitModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Inbox className="w-6 h-6 text-emerald-600" />
            Maintenance Notifications & Request Triage
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Report facility maintenance requirements and convert approved notifications directly into Work Orders.
          </p>
        </div>

        <button
          id="btn-new-maintenance-notification"
          onClick={handleOpenSubmitModal}
          className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" /> Report Issue / Notification
        </button>
      </div>

      {/* Info Card on Workflow */}
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-emerald-950">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold">
            1→2
          </div>
          <div>
            <strong className="text-emerald-900 text-sm block">Streamlined Request-to-Work Order Pipeline</strong>
            <span>
              Facility operators log notification tickets. Maintenance managers triage and approve issues, immediately dispatching crews and auto-converting tickets into scheduled Work Orders.
            </span>
          </div>
        </div>
        <div className="shrink-0 bg-white px-3 py-1.5 rounded border border-emerald-300 text-emerald-800 font-bold text-xs">
          {pendingCount} Pending Review
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-slate-200 gap-3 text-xs font-semibold">
        {[
          { id: 'pending', label: `Pending Approval (${pendingCount})`, highlight: pendingCount > 0 },
          { id: 'approved', label: 'Approved & Converted' },
          { id: 'rejected', label: 'Rejected Tickets' },
          { id: 'all', label: `All Requests (${requests.length})` }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveFilter(tab.id as any)}
            className={`pb-3 px-1 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeFilter === tab.id
                ? 'border-emerald-600 text-emerald-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>{tab.label}</span>
            {tab.highlight && <span className="w-2 h-2 rounded-full bg-rose-500" />}
          </button>
        ))}
      </div>

      {/* Requests List */}
      <div className="space-y-3">
        {filteredRequests.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-lg border border-slate-200 text-slate-500 space-y-2">
            <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-semibold text-sm text-slate-800">No Maintenance Notifications</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {requests.length === 0 
                ? 'No issues or breakdown tickets have been logged yet. Plant operators can submit maintenance notifications anytime.' 
                : 'No maintenance notifications found matching the active filter tab.'}
            </p>
            {requests.length === 0 && (
              <button
                onClick={handleOpenSubmitModal}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Submit First Notification</span>
              </button>
            )}
          </div>
        ) : (
          filteredRequests.map(req => {
            const isPending = req.status === 'pending_approval';
            const isApproved = req.status === 'approved';
            const isRejected = req.status === 'rejected';

            return (
              <div
                key={req.id}
                className="bg-white rounded-lg border border-slate-200 p-4 sm:p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                {/* Left: Code, Title, Urgency, Reporter */}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                      {req.code}
                    </span>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full border ${urgencyBadge[req.urgency]}`}>
                      {req.urgency.toUpperCase()} URGENCY
                    </span>

                    {isPending && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 font-semibold flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Awaiting Approval
                      </span>
                    )}

                    {isApproved && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Converted to WO
                      </span>
                    )}

                    {isRejected && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-300 font-semibold flex items-center gap-1">
                        <XCircle className="w-3 h-3" /> Rejected
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 tracking-tight">
                    {req.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-2">
                    {req.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      <strong>{req.equipmentName}</strong> ({req.location})
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Reported by {req.reportedBy} on {req.reportedDate}
                    </span>
                    {req.attachmentName && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-indigo-600 font-medium">
                          <Paperclip className="w-3 h-3" /> {req.attachmentName}
                        </span>
                      </>
                    )}
                  </div>

                  {isRejected && req.rejectionReason && (
                    <div className="bg-rose-50 p-2 rounded border border-rose-200 text-xs text-rose-800 mt-2">
                      <strong>Rejection Reason:</strong> {req.rejectionReason}
                    </div>
                  )}
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                  {isPending && currentRole !== 'operator' && (
                    <>
                      <button
                        onClick={() => setRejectingRequest(req)}
                        className="px-3 py-1.5 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded text-xs font-semibold transition-colors"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleOpenApprove(req)}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold shadow-xs flex items-center gap-1 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Dispatch WO
                      </button>
                    </>
                  )}

                  {isApproved && req.convertedWorkOrderId && (
                    <button
                      onClick={() => onNavigateToWorkOrder && onNavigateToWorkOrder(req.convertedWorkOrderId!)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Wrench className="w-3.5 h-3.5 text-emerald-600" />
                      <span>View Generated Work Order</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal 1: Submit Maintenance Notification */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Inbox className="w-5 h-5 text-emerald-400" />
                <h2 className="font-bold text-base">Submit Maintenance Notification</h2>
              </div>
              <button onClick={() => setShowSubmitModal(false)} className="text-slate-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Issue / Symptom Summary <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder="e.g. Excessive gear rattle and oil dripping near conveyor head pulley"
                  className="w-full p-2.5 border border-slate-300 rounded-md text-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Affected Equipment</label>
                  {equipment.length > 0 ? (
                    <select
                      value={reqEquipmentId}
                      onChange={(e) => setReqEquipmentId(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                    >
                      <option value="">Select equipment...</option>
                      {equipment.map(eq => (
                        <option key={eq.id} value={eq.id}>{eq.code} - {eq.name}</option>
                      ))}
                      <option value="__custom__">+ Enter Unregistered Asset Name</option>
                    </select>
                  ) : null}

                  {(equipment.length === 0 || reqEquipmentId === '__custom__') && (
                    <div className={equipment.length > 0 ? 'mt-1' : ''}>
                      {equipment.length === 0 && (
                        <p className="text-[11px] text-slate-500 mb-1">Enter affected machinery or asset name:</p>
                      )}
                      <input
                        type="text"
                        required
                        placeholder="e.g. Chiller Pump #2, Conveyor Head"
                        value={customEquipmentName}
                        onChange={(e) => setCustomEquipmentName(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Urgency Level</label>
                  <select
                    value={reqUrgency}
                    onChange={(e) => setReqUrgency(e.target.value as Priority)}
                    className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-800"
                  >
                    <option value="low">Low (Cosmetic / Minor)</option>
                    <option value="medium">Medium (Requires attention)</option>
                    <option value="high">High (Production hindered)</option>
                    <option value="critical">Critical (Line shutdown / Safety hazard)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reporter Name</label>
                  <input
                    type="text"
                    required
                    value={reportedBy}
                    onChange={(e) => setReportedBy(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email / Contact</label>
                  <input
                    type="email"
                    value={reportedByEmail}
                    onChange={(e) => setReportedByEmail(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Detailed Description of Problem</label>
                <textarea
                  rows={3}
                  required
                  value={reqDescription}
                  onChange={(e) => setReqDescription(e.target.value)}
                  placeholder="Describe when the issue started, unusual noises, smell, vibration, error codes, and operational impact..."
                  className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Attach Log or Diagnostic File Name (Optional)</label>
                <input
                  type="text"
                  value={attachmentName}
                  onChange={(e) => setAttachmentName(e.target.value)}
                  placeholder="e.g. pressure-sensor-log.csv, fault-code-capture.png"
                  className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold shadow-xs"
                >
                  Submit Maintenance Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Approval & Conversion */}
      {approvingRequest && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h2 className="font-bold text-base">Approve & Dispatch Work Order</h2>
              </div>
              <button onClick={() => setApprovingRequest(null)} className="text-slate-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmApprove} className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <p className="font-bold text-slate-900">{approvingRequest.title}</p>
                <p className="text-slate-500 text-[11px] mt-0.5">Asset: {approvingRequest.equipmentName}</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Confirmed Work Order Priority</label>
                <select
                  value={approvalPriority}
                  onChange={(e) => setApprovalPriority(e.target.value as Priority)}
                  className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-900"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                  <option value="critical">Critical (Emergency Breakdown)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assign Lead Field Technician</label>
                <select
                  value={assignedTechId}
                  onChange={(e) => setAssignedTechId(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-900"
                >
                  {technicians.length === 0 ? (
                    <option value="">Unassigned (no technicians registered)</option>
                  ) : (
                    technicians.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.roleTitle})</option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Scheduled Due Date</label>
                <input
                  type="date"
                  value={scheduledDueDate}
                  onChange={(e) => setScheduledDueDate(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-md bg-white text-slate-900"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setApprovingRequest(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold shadow-xs"
                >
                  Approve & Create Work Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Rejection */}
      {rejectingRequest && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
              <h2 className="font-bold text-base text-rose-400">Reject Maintenance Notification</h2>
              <button onClick={() => setRejectingRequest(null)} className="text-slate-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="p-5 space-y-4 text-xs">
              <p className="text-slate-600">
                Please state the reason for rejection (e.g. duplicate ticket, operator error, scheduled for replacement, non-issue).
              </p>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter justification..."
                className="w-full p-2 border border-slate-300 rounded-md text-slate-900"
              />

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectingRequest(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-md font-semibold"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
