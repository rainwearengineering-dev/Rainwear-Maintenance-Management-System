import React, { useState, useMemo } from 'react';
import {
  Wrench,
  Plus,
  FileSpreadsheet,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  User,
  Layers,
  MapPin,
  Tag,
  ShieldCheck,
  Zap,
  Hammer,
  RotateCcw,
  LogIn,
  LogOut,
  Edit2,
  Trash2,
  ChevronRight,
  Sparkles,
  Archive,
  X
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { ToolItem, ToolType, ToolStatus, ToolCondition } from '../../types';
import { CreateToolModal } from './CreateToolModal';
import { BulkToolSheetModal } from './BulkToolSheetModal';
import { ToolDetailModal } from './ToolDetailModal';

export type ToolSegregationTab = 'all' | 'available' | 'checked_out' | 'maintenance' | 'calibration_due';

export const HandPowerTools: React.FC = () => {
  const { tools, technicians, checkOutTool, checkInTool, deleteTool } = useMaintenance();

  const [activeTab, setActiveTab] = useState<ToolSegregationTab>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [conditionFilter, setConditionFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'code' | 'name' | 'brand' | 'location' | 'status'>('code');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createToolKey, setCreateToolKey] = useState(0);
  const [isBulkSheetOpen, setIsBulkSheetOpen] = useState(false);
  const [toolToEdit, setToolToEdit] = useState<ToolItem | null>(null);
  const [selectedTool, setSelectedTool] = useState<ToolItem | null>(null);

  // Quick Check Out dialog state
  const [quickCheckOutTool, setQuickCheckOutTool] = useState<ToolItem | null>(null);
  const [quickTechId, setQuickTechId] = useState('');

  // Counts
  const totalCount = tools.length;
  const availableCount = tools.filter(t => t.status === 'available').length;
  const checkedOutCount = tools.filter(t => t.status === 'checked_out').length;
  const maintenanceCount = tools.filter(t => t.status === 'maintenance').length;
  const calibrationDueCount = tools.filter(t => t.status === 'calibration_due').length;

  // Filter & Sort
  const filteredTools = useMemo(() => {
    return tools
      .filter(tool => {
        // Tab segregation
        if (activeTab === 'available' && tool.status !== 'available') return false;
        if (activeTab === 'checked_out' && tool.status !== 'checked_out') return false;
        if (activeTab === 'maintenance' && tool.status !== 'maintenance') return false;
        if (activeTab === 'calibration_due' && tool.status !== 'calibration_due') return false;

        // Type filter
        if (typeFilter !== 'all' && tool.type !== typeFilter) return false;

        // Condition filter
        if (conditionFilter !== 'all' && tool.condition !== conditionFilter) return false;

        // Search term
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          const matchCode = tool.code.toLowerCase().includes(q);
          const matchName = tool.name.toLowerCase().includes(q);
          const matchBrand = tool.brand.toLowerCase().includes(q);
          const matchModel = tool.model.toLowerCase().includes(q);
          const matchSerial = tool.serialNumber.toLowerCase().includes(q);
          const matchLoc = tool.location.toLowerCase().includes(q);
          const matchTech = tool.assignedTechnicianName?.toLowerCase().includes(q);
          if (!matchCode && !matchName && !matchBrand && !matchModel && !matchSerial && !matchLoc && !matchTech) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        let compare = 0;
        if (sortBy === 'code') compare = a.code.localeCompare(b.code);
        else if (sortBy === 'name') compare = a.name.localeCompare(b.name);
        else if (sortBy === 'brand') compare = a.brand.localeCompare(b.brand);
        else if (sortBy === 'location') compare = a.location.localeCompare(b.location);
        else if (sortBy === 'status') compare = a.status.localeCompare(b.status);
        return sortOrder === 'asc' ? compare : -compare;
      });
  }, [tools, activeTab, typeFilter, conditionFilter, searchTerm, sortBy, sortOrder]);

  const formatToolType = (type: ToolType): string => {
    switch (type) {
      case 'power_tool': return 'Power Tool';
      case 'hand_tool': return 'Hand Tool';
      case 'measuring_diagnostic': return 'Diagnostic';
      case 'safety_rigging': return 'Safety / Rigging';
      default: return 'Tool';
    }
  };

  const statusBadgeConfig: Record<ToolStatus, { label: string; style: string }> = {
    available: { label: 'Available', style: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    checked_out: { label: 'Checked Out', style: 'bg-blue-100 text-blue-800 border-blue-300' },
    maintenance: { label: 'Under Repair', style: 'bg-amber-100 text-amber-800 border-amber-300' },
    calibration_due: { label: 'Calib Due', style: 'bg-rose-100 text-rose-800 border-rose-300 font-bold' },
    retired: { label: 'Retired', style: 'bg-slate-100 text-slate-700 border-slate-300' }
  };

  const handleQuickCheckOutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCheckOutTool || !quickTechId) return;
    checkOutTool(quickCheckOutTool.id, quickTechId);
    setQuickCheckOutTool(null);
    setQuickTechId('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Wrench className="w-6 h-6 text-emerald-600" />
            Hand & Power Tools
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tool crib inventory, check-out tracking, brand/model telemetry & calibration management.
          </p>
        </div>

        {/* Buttons for New Tool and Bulk Tool Entry */}
        <div className="flex items-center gap-2">
          <button
            id="btn-bulk-tool-entry"
            onClick={() => setIsBulkSheetOpen(true)}
            className="flex items-center gap-1.5 bg-white border border-emerald-600 text-emerald-700 hover:bg-emerald-50 px-3 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
            title="Register multiple tools via Excel spreadsheet mode"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Bulk Tool Entry</span>
          </button>

          <button
            id="btn-create-tool"
            onClick={() => {
              setToolToEdit(null);
              setCreateToolKey(k => k + 1);
              setIsCreateModalOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Tool</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total Tools</div>
          <div className="text-xl font-bold text-slate-900 mt-0.5">{totalCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">All registered units</div>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-emerald-600 uppercase">Available in Crib</div>
          <div className="text-xl font-bold text-emerald-700 mt-0.5">{availableCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Ready for checkout</div>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-blue-600 uppercase">Checked Out</div>
          <div className="text-xl font-bold text-blue-700 mt-0.5">{checkedOutCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">With technicians</div>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-amber-600 uppercase">Under Repair</div>
          <div className="text-xl font-bold text-amber-700 mt-0.5">{maintenanceCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">In maintenance</div>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-rose-600 uppercase">Calibration Due</div>
          <div className="text-xl font-bold text-rose-700 mt-0.5">{calibrationDueCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Precision inspection</div>
        </div>
      </div>

      {/* Primary Sub-Tabs (Same design as Preventive & AMC Scheduling) */}
      <div className="flex border-b border-slate-200 gap-3 sm:gap-6 overflow-x-auto text-sm">
        {[
          { key: 'all', label: `All Tools (${totalCount})`, icon: Layers },
          { key: 'available', label: `In Crib (${availableCount})`, icon: CheckCircle2 },
          { key: 'checked_out', label: `Checked Out (${checkedOutCount})`, icon: LogOut },
          { key: 'maintenance', label: `Under Repair (${maintenanceCount})`, icon: Wrench },
          { key: 'calibration_due', label: `Calibration Due (${calibrationDueCount})`, icon: Clock }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as ToolSegregationTab)}
              className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.key
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center justify-between text-xs">
        <div className="flex flex-wrap gap-2 items-center flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search by code, name, brand, model, serial, tech..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-700"
          >
            <option value="all">All Tool Types</option>
            <option value="power_tool">Power Tools</option>
            <option value="hand_tool">Hand Tools</option>
            <option value="measuring_diagnostic">Measuring & Diagnostic</option>
            <option value="safety_rigging">Safety & Rigging</option>
          </select>

          {/* Condition Filter */}
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-700"
          >
            <option value="all">All Conditions</option>
            <option value="new">Brand New</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="needs_service">Needs Service</option>
          </select>
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2">
          <span className="text-slate-500 font-medium">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2 py-1 border border-slate-300 rounded-md bg-white text-slate-700 font-medium"
          >
            <option value="code">Tool Code</option>
            <option value="name">Tool Name</option>
            <option value="brand">Brand</option>
            <option value="location">Crib Location</option>
            <option value="status">Status</option>
          </select>
          <button
            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-mono text-xs font-bold"
            title="Toggle sort order"
          >
            {sortOrder.toUpperCase()}
          </button>
        </div>
      </div>

      {/* ===================== TOOLS TABLE (LIKE IN WORK ORDERS) ===================== */}
      {filteredTools.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-12 text-center">
          <Wrench className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No Hand & Power Tools Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {tools.length === 0
              ? 'Start building your tool crib inventory by clicking "New Tool" or "Bulk Tool Entry".'
              : 'No tools match the selected filters and search query.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              onClick={() => setIsBulkSheetOpen(true)}
              className="px-3.5 py-1.5 border border-emerald-600 text-emerald-700 hover:bg-emerald-50 rounded-lg text-xs font-semibold"
            >
              Bulk Tool Entry (Excel)
            </button>
            <button
              onClick={() => {
                setToolToEdit(null);
                setIsCreateModalOpen(true);
              }}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
            >
              + Register New Tool
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-200">
          {filteredTools.map((tool) => {
            const isCheckedOut = tool.status === 'checked_out';
            const isCalibDue = tool.status === 'calibration_due';

            return (
              <div
                key={tool.id}
                id={`tool-row-${tool.id}`}
                onClick={() => setSelectedTool(tool)}
                className="h-[60px] px-4 py-2 hover:bg-slate-50 transition-colors cursor-pointer grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 items-center content-center w-full"
              >
                {/* Left Column: Tool Code, Title, Specs & Location Details (Exactly like Work Orders) */}
                <div className="col-span-1 xl:col-start-1 xl:row-start-1 xl:row-span-2 space-y-1 w-full max-w-[775px] min-w-0 self-center font-sans">
                  <div className="flex items-center gap-2">
                    <span className="h-[24px] inline-flex items-center font-sans font-bold text-[14px] text-[#000000] leading-none">
                      {tool.code}
                    </span>
                    <span className="h-[24px] inline-flex items-center justify-center text-slate-300 select-none text-[15px] leading-none" aria-hidden="true">
                      |
                    </span>
                    <h3 className="h-[24px] inline-flex items-center font-sans font-bold text-sm text-slate-900 tracking-tight leading-none truncate">
                      {tool.name}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-[12px] font-sans text-slate-500">
                    {/* 1. Type of Tool */}
                    <span className="flex items-center gap-1">
                      {tool.type === 'power_tool' ? (
                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                      ) : (
                        <Hammer className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <span className="font-bold text-[#90a1b9]">{formatToolType(tool.type)}</span>
                    </span>

                    <span>•</span>

                    {/* 2. Make, 3. Model, 4. Serial Number (grouped tightly so they appear as one) */}
                    <span className="inline-flex items-center gap-1 font-bold text-[#90a1b9]">
                      <span>{tool.brand || 'N/A'}</span>
                      <span>-</span>
                      <span>{tool.model || 'N/A'}</span>
                      <span>-</span>
                      <span>{tool.serialNumber || 'N/A'}</span>
                    </span>

                    <span>•</span>

                    {/* 5. Condition (New / Good / Fair / Needs Service) */}
                    <span className="font-bold text-[#90a1b9] uppercase">
                      {tool.condition === 'needs_service' ? 'NEEDS SERVICE' : (tool.condition || 'NEW')}
                    </span>

                    <span>•</span>

                    {/* 6. Location */}
                    <span className="font-bold text-[#90a1b9]">{tool.location}</span>

                    {tool.status === 'checked_out' && tool.expectedReturnDate && (
                      <>
                        <span>•</span>
                        <span className="text-slate-500 italic">
                          Return Due: {tool.expectedReturnDate}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Right Column: Checked Out To, Status & Actions (Exactly like Work Orders) */}
                <div className="col-span-1 xl:col-start-2 xl:row-start-1 xl:row-span-2 xl:self-center flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-600 shrink-0 xl:pl-6 xl:border-l xl:border-slate-200">
                  {/* Checked Out To Column */}
                  <div className="min-w-[130px]">
                    <span className="text-[11px] font-bold text-slate-400 block mb-0.5">Checked Out To</span>
                    <div className="flex items-center gap-1.5 font-medium text-slate-800">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate max-w-[110px] font-bold">
                        {tool.assignedTechnicianName || 'In Tool Crib'}
                      </span>
                    </div>
                  </div>

                  {/* Status Column */}
                  <div className="min-w-[110px]">
                    <span className="text-[11px] font-bold text-slate-400 block mb-0.5">Status</span>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${statusBadgeConfig[tool.status]?.style}`}>
                        {statusBadgeConfig[tool.status]?.label}
                      </span>
                    </div>
                  </div>

                  {/* Quick Action Button */}
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {tool.status === 'available' ? (
                      <button
                        onClick={() => {
                          setQuickCheckOutTool(tool);
                          setQuickTechId(technicians[0]?.id || '');
                        }}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold shadow-xs flex items-center gap-1 transition-colors"
                        title="Check out tool to a technician"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>Check Out</span>
                      </button>
                    ) : tool.status === 'checked_out' ? (
                      <button
                        onClick={() => checkInTool(tool.id)}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-xs flex items-center gap-1 transition-colors"
                        title="Return tool back to crib"
                      >
                        <LogIn className="w-3 h-3" />
                        <span>Check In</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setSelectedTool(tool)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold transition-colors"
                      >
                        View Details
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setToolToEdit(tool);
                        setIsCreateModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                      title="Edit tool"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Delete ${tool.name} (${tool.code})?`)) {
                          deleteTool(tool.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                      title="Delete tool"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Check Out Modal */}
      {quickCheckOutTool && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-sm p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <LogOut className="w-4 h-4 text-emerald-600" /> Check Out Tool
              </h4>
              <button
                onClick={() => setQuickCheckOutTool(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Assign <strong>{quickCheckOutTool.code} - {quickCheckOutTool.name}</strong> to a technician:
            </p>

            <form onSubmit={handleQuickCheckOutSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Technician</label>
                <select
                  required
                  value={quickTechId}
                  onChange={(e) => setQuickTechId(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-slate-900 bg-white"
                >
                  <option value="">Select Technician</option>
                  {technicians.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.roleTitle})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickCheckOutTool(null)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!quickTechId}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded shadow-xs"
                >
                  Confirm Check Out
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateToolModal
        key={toolToEdit ? `edit-${toolToEdit.id}` : `create-tool-${createToolKey}`}
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setToolToEdit(null);
        }}
        toolToEdit={toolToEdit}
      />

      <BulkToolSheetModal
        isOpen={isBulkSheetOpen}
        onClose={() => setIsBulkSheetOpen(false)}
      />

      <ToolDetailModal
        tool={selectedTool}
        isOpen={Boolean(selectedTool)}
        onClose={() => setSelectedTool(null)}
        onEdit={(tool) => {
          setToolToEdit(tool);
          setIsCreateModalOpen(true);
        }}
      />
    </div>
  );
};
