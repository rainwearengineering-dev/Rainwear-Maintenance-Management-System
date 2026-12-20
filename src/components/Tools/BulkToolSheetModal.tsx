import React, { useState, useRef } from 'react';
import {
  X,
  Plus,
  Trash2,
  Copy,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  Calendar,
  Wrench,
  Clock,
  ShieldCheck,
  Check,
  Sparkles,
  ClipboardPaste,
  RotateCcw,
  Zap,
  Hammer
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { ToolItem, ToolType, ToolStatus, ToolCondition } from '../../types';

interface BulkToolSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface ToolSheetRowData {
  id: string;
  code: string;
  name: string;
  type: ToolType;
  category: string;
  brand: string;
  model: string;
  serialNumber: string;
  location: string;
  status: ToolStatus;
  condition: ToolCondition;
  assignedTechnicianId: string;
  purchaseCost: number;
  nextCalibrationDate: string;
}

const TOOL_TYPE_OPTIONS: { value: ToolType; label: string }[] = [
  { value: 'power_tool', label: 'Power Tool' },
  { value: 'hand_tool', label: 'Hand Tool' },
  { value: 'measuring_diagnostic', label: 'Measuring / Diagnostic' },
  { value: 'safety_rigging', label: 'Safety & Rigging' }
];

const CATEGORY_OPTIONS = [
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

const STATUS_OPTIONS: { value: ToolStatus; label: string }[] = [
  { value: 'available', label: 'Available in Crib' },
  { value: 'checked_out', label: 'Checked Out' },
  { value: 'maintenance', label: 'Under Repair' },
  { value: 'calibration_due', label: 'Calibration Due' },
  { value: 'retired', label: 'Retired' }
];

const CONDITION_OPTIONS: { value: ToolCondition; label: string }[] = [
  { value: 'new', label: 'Brand New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'needs_service', label: 'Needs Service' }
];

const generateSuggestedToolCode = (existingCount: number, offset: number, type: ToolType = 'power_tool'): string => {
  const nextNum = existingCount + offset + 1;
  const prefix = type === 'hand_tool' ? 'HT-2026-' : 'PT-2026-';
  return `${prefix}${String(nextNum).padStart(3, '0')}`;
};

const createEmptyToolRow = (code = '', type: ToolType = 'power_tool'): ToolSheetRowData => ({
  id: 'tool-row-' + Math.random().toString(36).substring(2, 9),
  code: code,
  name: '',
  type: type,
  category: type === 'hand_tool' ? 'Wrenches & Fastening' : 'Drills & Drivers',
  brand: 'DeWalt',
  model: '',
  serialNumber: '',
  location: 'Tool Crib A - Shelf 1',
  status: 'available',
  condition: 'good',
  assignedTechnicianId: '',
  purchaseCost: 0,
  nextCalibrationDate: ''
});

export const BulkToolSheetModal: React.FC<BulkToolSheetModalProps> = ({ isOpen, onClose }) => {
  const { tools, technicians, bulkCreateTools, addNotification } = useMaintenance();

  const [rows, setRows] = useState<ToolSheetRowData[]>(() => [
    createEmptyToolRow(generateSuggestedToolCode(tools.length, 0, 'power_tool'), 'power_tool'),
    createEmptyToolRow(generateSuggestedToolCode(tools.length, 1, 'power_tool'), 'power_tool'),
    createEmptyToolRow(generateSuggestedToolCode(tools.length, 2, 'hand_tool'), 'hand_tool'),
    createEmptyToolRow(generateSuggestedToolCode(tools.length, 3, 'hand_tool'), 'hand_tool'),
    createEmptyToolRow(generateSuggestedToolCode(tools.length, 4, 'measuring_diagnostic'), 'measuring_diagnostic')
  ]);

  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedRawText, setPastedRawText] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Batch Fill States
  const [batchType, setBatchType] = useState<ToolType>('power_tool');
  const [batchCategory, setBatchCategory] = useState<string>('Drills & Drivers');
  const [batchBrand, setBatchBrand] = useState<string>('DeWalt');
  const [batchLocation, setBatchLocation] = useState<string>('Tool Crib A');
  const [batchStatus, setBatchStatus] = useState<ToolStatus>('available');
  const [batchCondition, setBatchCondition] = useState<ToolCondition>('good');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Validation logic: None of the details are mandatory
  const getRowStatus = (row: ToolSheetRowData) => {
    const hasAnyContent =
      row.code.trim() !== '' ||
      row.name.trim() !== '' ||
      row.brand.trim() !== '' ||
      row.model.trim() !== '' ||
      row.serialNumber.trim() !== '' ||
      row.location.trim() !== '' ||
      row.purchaseCost > 0 ||
      row.assignedTechnicianId !== '';

    if (!hasAnyContent) {
      return { status: 'empty', message: 'Blank row (will be skipped)' };
    }

    return { status: 'valid', message: 'Ready to register (unspecified fields will be auto-defaulted)' };
  };

  const validRows = rows.filter(r => getRowStatus(r).status === 'valid');
  const emptyRows = rows.filter(r => getRowStatus(r).status === 'empty');

  const handleUpdateCell = (id: string, field: keyof ToolSheetRowData, value: any) => {
    setRows(prev =>
      prev.map(row => {
        if (row.id !== id) return row;
        return { ...row, [field]: value };
      })
    );
  };

  const handleAddRow = () => {
    const nextCode = generateSuggestedToolCode(tools.length, rows.length, 'power_tool');
    setRows(prev => [...prev, createEmptyToolRow(nextCode, 'power_tool')]);
  };

  const handleAdd5Rows = () => {
    const newRows: ToolSheetRowData[] = [];
    for (let i = 0; i < 5; i++) {
      const nextCode = generateSuggestedToolCode(tools.length, rows.length + i, 'power_tool');
      newRows.push(createEmptyToolRow(nextCode, 'power_tool'));
    }
    setRows(prev => [...prev, ...newRows]);
  };

  const handleDuplicateRow = (id: string) => {
    const rowToDup = rows.find(r => r.id === id);
    if (!rowToDup) return;
    const nextCode = generateSuggestedToolCode(tools.length, rows.length, rowToDup.type);
    const duplicated: ToolSheetRowData = {
      ...rowToDup,
      id: 'tool-row-' + Math.random().toString(36).substring(2, 9),
      code: nextCode,
      name: rowToDup.name ? `${rowToDup.name} (Copy)` : ''
    };
    setRows(prev => [...prev, duplicated]);
  };

  const handleDeleteRow = (id: string) => {
    setRows(prev => {
      if (prev.length <= 1) {
        return [createEmptyToolRow(generateSuggestedToolCode(tools.length, 0))];
      }
      return prev.filter(r => r.id !== id);
    });
  };

  const handleResetSheet = () => {
    if (confirm('Clear and reset the bulk tool entry spreadsheet?')) {
      setRows([
        createEmptyToolRow(generateSuggestedToolCode(tools.length, 0, 'power_tool'), 'power_tool'),
        createEmptyToolRow(generateSuggestedToolCode(tools.length, 1, 'power_tool'), 'power_tool'),
        createEmptyToolRow(generateSuggestedToolCode(tools.length, 2, 'hand_tool'), 'hand_tool'),
        createEmptyToolRow(generateSuggestedToolCode(tools.length, 3, 'hand_tool'), 'hand_tool'),
        createEmptyToolRow(generateSuggestedToolCode(tools.length, 4, 'measuring_diagnostic'), 'measuring_diagnostic')
      ]);
      setSuccessMessage(null);
    }
  };

  // Batch Fill Handlers
  const handleApplyBatchType = () => {
    setRows(prev => prev.map(r => ({ ...r, type: batchType })));
  };

  const handleApplyBatchCategory = () => {
    setRows(prev => prev.map(r => ({ ...r, category: batchCategory })));
  };

  const handleApplyBatchBrand = () => {
    if (!batchBrand.trim()) return;
    setRows(prev => prev.map(r => ({ ...r, brand: batchBrand.trim() })));
  };

  const handleApplyBatchLocation = () => {
    if (!batchLocation.trim()) return;
    setRows(prev => prev.map(r => ({ ...r, location: batchLocation.trim() })));
  };

  const handleApplyBatchStatus = () => {
    setRows(prev => prev.map(r => ({ ...r, status: batchStatus })));
  };

  const handleApplyBatchCondition = () => {
    setRows(prev => prev.map(r => ({ ...r, condition: batchCondition })));
  };

  // Parse Excel / TSV / CSV paste
  const handleProcessPastedData = () => {
    if (!pastedRawText.trim()) return;

    const lines = pastedRawText.split(/\r?\n/).filter(line => line.trim().length > 0);
    const parsedRows: ToolSheetRowData[] = [];

    lines.forEach((line, index) => {
      const cols = line.includes('\t') ? line.split('\t') : line.split(',');

      // Skip header row if detected
      if (
        index === 0 &&
        (cols[0]?.toLowerCase().includes('code') ||
          cols[0]?.toLowerCase().includes('tag') ||
          cols[1]?.toLowerCase().includes('name') ||
          cols[0]?.toLowerCase().includes('tool'))
      ) {
        return;
      }

      let rawCode = cols[0]?.trim() || generateSuggestedToolCode(tools.length, rows.length + index);
      let rawName = cols[1]?.trim() || '';
      let rawType: ToolType = 'power_tool';
      let rawCat = cols[3]?.trim() || 'Drills & Drivers';
      let rawBrand = cols[4]?.trim() || 'DeWalt';
      let rawModel = cols[5]?.trim() || '';
      let rawSerial = cols[6]?.trim() || '';
      let rawLocation = cols[7]?.trim() || 'Tool Crib A';
      let rawStatus: ToolStatus = 'available';
      let rawCond: ToolCondition = 'good';
      let rawTechId = '';
      let rawCost = 0;
      let rawCalib = '';

      // Type matching
      const tText = cols[2]?.trim().toLowerCase() || '';
      if (tText.includes('hand')) rawType = 'hand_tool';
      else if (tText.includes('meas') || tText.includes('diag') || tText.includes('meter')) rawType = 'measuring_diagnostic';
      else if (tText.includes('safe') || tText.includes('lift') || tText.includes('rig')) rawType = 'safety_rigging';
      else rawType = 'power_tool';

      // Status matching
      const sText = cols[8]?.trim().toLowerCase() || '';
      if (sText.includes('check') || sText.includes('out')) rawStatus = 'checked_out';
      else if (sText.includes('maint') || sText.includes('repair')) rawStatus = 'maintenance';
      else if (sText.includes('calib')) rawStatus = 'calibration_due';
      else if (sText.includes('retir')) rawStatus = 'retired';
      else rawStatus = 'available';

      // Condition matching
      const cText = cols[9]?.trim().toLowerCase() || '';
      if (cText.includes('new')) rawCond = 'new';
      else if (cText.includes('fair')) rawCond = 'fair';
      else if (cText.includes('need') || cText.includes('serv')) rawCond = 'needs_service';
      else rawCond = 'good';

      // Tech matching
      const techText = cols[10]?.trim() || '';
      if (techText) {
        const matchedTech = technicians.find(
          t => t.name.toLowerCase().includes(techText.toLowerCase()) || t.id === techText
        );
        if (matchedTech) {
          rawTechId = matchedTech.id;
          rawStatus = 'checked_out';
        }
      }

      rawCost = parseFloat(cols[11]?.trim() || '0') || 0;
      if (cols[12]?.trim() && cols[12].trim().match(/^\d{4}-\d{2}-\d{2}$/)) {
        rawCalib = cols[12].trim();
      }

      parsedRows.push({
        id: 'tool-row-' + Math.random().toString(36).substring(2, 9),
        code: rawCode,
        name: rawName,
        type: rawType,
        category: rawCat,
        brand: rawBrand,
        model: rawModel,
        serialNumber: rawSerial,
        location: rawLocation,
        status: rawStatus,
        condition: rawCond,
        assignedTechnicianId: rawTechId,
        purchaseCost: rawCost,
        nextCalibrationDate: rawCalib
      });
    });

    if (parsedRows.length > 0) {
      setRows(prev => {
        const withoutEmpty = prev.filter(r => getRowStatus(r).status !== 'empty');
        return [...withoutEmpty, ...parsedRows];
      });
      setPastedRawText('');
      setShowPasteModal(false);
    }
  };

  // Download CSV Template
  const handleDownloadTemplate = () => {
    const headers = [
      'Tool Code / Tag',
      'Tool Name / Description',
      'Type (power_tool/hand_tool/measuring_diagnostic/safety_rigging)',
      'Category',
      'Brand / Manufacturer',
      'Model Number',
      'Serial Number',
      'Crib Location',
      'Status (available/checked_out/maintenance/calibration_due)',
      'Condition (new/good/fair/needs_service)',
      'Assigned Technician Name',
      'Purchase Cost',
      'Next Calibration Due Date (YYYY-MM-DD)'
    ];

    const sampleRows = [
      [
        'PT-2026-001',
        'DeWalt 20V MAX XR 1/2" Cordless Hammer Drill',
        'power_tool',
        'Drills & Drivers',
        'DeWalt',
        'DCD996B',
        'SN-DW-892144',
        'Tool Crib A - Cabinet 1 - Shelf B',
        'available',
        'good',
        '',
        '249.00',
        ''
      ],
      [
        'PT-2026-002',
        'Milwaukee M18 FUEL 1/2" High Torque Impact Wrench',
        'power_tool',
        'Wrenches & Fastening',
        'Milwaukee',
        '2767-20',
        'SN-MW-773120',
        'Tool Crib A - Cabinet 2',
        'checked_out',
        'good',
        technicians[0]?.name || 'Alex Mercer',
        '299.00',
        ''
      ],
      [
        'HT-2026-003',
        'Snap-on 1/2" Drive TechAngle Electronic Torque Wrench',
        'hand_tool',
        'Torque & Measuring',
        'Snap-on',
        'ATECH3FR250B',
        'SN-SO-551029',
        'Tool Crib B - Precision Locker 4',
        'calibration_due',
        'good',
        '',
        '680.00',
        new Date().toISOString().split('T')[0]
      ]
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...sampleRows.map(row => row.map(val => `"${val.replace(/"/g, '""')}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Hand_Power_Tools_Bulk_Template_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const text = event.target?.result as string;
      if (text) {
        setPastedRawText(text);
        setShowPasteModal(true);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubmitAll = () => {
    if (validRows.length === 0) {
      alert('Please enter at least one tool item with any detail to register.');
      return;
    }

    const itemsToCreate: Partial<ToolItem>[] = validRows.map((row, idx) => {
      const code = row.code.trim() || generateSuggestedToolCode(tools.length, idx, row.type);
      const name = row.name.trim() || `Tool Unit ${code}`;
      const assignedTech = row.assignedTechnicianId ? technicians.find(t => t.id === row.assignedTechnicianId) : undefined;
      const finalStatus = row.assignedTechnicianId ? 'checked_out' : row.status;

      return {
        code,
        name,
        type: row.type || 'power_tool',
        category: row.category || 'General Tools',
        brand: row.brand.trim() || 'Standard',
        model: row.model.trim() || 'Standard Model',
        serialNumber: row.serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
        location: row.location.trim() || 'Tool Crib A',
        status: finalStatus,
        condition: row.condition || 'good',
        assignedTechnicianId: row.assignedTechnicianId || undefined,
        assignedTechnicianName: assignedTech?.name || undefined,
        checkedOutDate: row.assignedTechnicianId ? new Date().toISOString().split('T')[0] : undefined,
        purchaseDate: new Date().toISOString().split('T')[0],
        purchaseCost: Number(row.purchaseCost) || 0,
        nextCalibrationDate: row.nextCalibrationDate || undefined,
        requiresCalibration: Boolean(row.nextCalibrationDate)
      };
    });

    const created = bulkCreateTools(itemsToCreate);

    addNotification(
      'Bulk Tools Registered',
      `Successfully registered ${created.length} new tool(s) to Hand & Power Tools inventory.`,
      'info',
      'tools'
    );

    setSuccessMessage(`Successfully registered ${created.length} hand & power tool(s)!`);
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-hidden animate-in fade-in duration-150">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-300 w-full max-w-[98vw] h-[95vh] flex flex-col overflow-hidden">
        {/* ===================== TOP HEADER ===================== */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight">
                  Bulk Hand & Power Tools Entry Spreadsheet
                </h2>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded font-mono font-medium">
                  Excel Mode
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-medium">
                  Non-Mandatory • Fully Editable
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Bulk register cordless drills, torque wrenches, diagnostic meters & shop tools. None of the details are mandatory.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition-colors shadow-xs"
              title="Download CSV / Excel template"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Download Template</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition-colors shadow-xs"
              title="Import CSV File"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Import CSV</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".csv,.txt,.tsv"
              className="hidden"
            />

            <button
              type="button"
              onClick={() => setShowPasteModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
              title="Paste tab-separated rows copied from Excel or Google Sheets"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>Paste from Excel</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors ml-2"
              title="Close Spreadsheet"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Success Alert Banner */}
        {successMessage && (
          <div className="bg-emerald-500 text-white px-5 py-2.5 flex items-center justify-between text-xs font-semibold shrink-0 animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>{successMessage}</span>
            </div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="p-1 hover:bg-emerald-600 rounded text-emerald-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ===================== BATCH FILL & STATS TOOLBAR ===================== */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Batch Fill:
            </span>

            {/* Batch Type */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <select
                value={batchType}
                onChange={e => setBatchType(e.target.value as ToolType)}
                className="px-2 py-1 bg-transparent text-slate-700 text-xs focus:outline-none"
              >
                {TOOL_TYPE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBatchType}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
              >
                Apply Type
              </button>
            </div>

            {/* Batch Category */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <select
                value={batchCategory}
                onChange={e => setBatchCategory(e.target.value)}
                className="px-2 py-1 bg-transparent text-slate-700 text-xs focus:outline-none"
              >
                {CATEGORY_OPTIONS.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBatchCategory}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
              >
                Apply Cat
              </button>
            </div>

            {/* Batch Brand */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <input
                type="text"
                placeholder="Batch brand..."
                value={batchBrand}
                onChange={e => setBatchBrand(e.target.value)}
                className="px-2 py-1 w-24 bg-transparent text-slate-700 text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyBatchBrand}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
              >
                Apply Brand
              </button>
            </div>

            {/* Batch Location */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <input
                type="text"
                placeholder="Batch location..."
                value={batchLocation}
                onChange={e => setBatchLocation(e.target.value)}
                className="px-2 py-1 w-28 bg-transparent text-slate-700 text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyBatchLocation}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
              >
                Apply Loc
              </button>
            </div>

            {/* Batch Status */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <select
                value={batchStatus}
                onChange={e => setBatchStatus(e.target.value as ToolStatus)}
                className="px-2 py-1 bg-transparent text-slate-700 text-xs focus:outline-none"
              >
                {STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBatchStatus}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
              >
                Apply Status
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddRow}
              className="flex items-center gap-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>+ Add Row</span>
            </button>

            <button
              type="button"
              onClick={handleAdd5Rows}
              className="flex items-center gap-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>+ 5 Rows</span>
            </button>

            <button
              type="button"
              onClick={handleResetSheet}
              className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
              title="Reset sheet"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="h-4 w-px bg-slate-300 mx-1"></div>

            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {validRows.length} ready to register
              </span>
              {emptyRows.length > 0 && (
                <span className="text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                  {emptyRows.length} blank
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ===================== THE SPREADSHEET GRID ===================== */}
        <div className="flex-1 overflow-auto bg-slate-200/50">
          <table className="w-full border-collapse bg-white text-xs select-text">
            <colgroup>
              <col style={{ width: '40px' }} /> {/* # */}
              <col style={{ width: '38px' }} /> {/* Status */}
              <col style={{ width: '130px' }} /> {/* Tag/Code */}
              <col style={{ width: '220px' }} /> {/* Tool Name */}
              <col style={{ width: '140px' }} /> {/* Type */}
              <col style={{ width: '150px' }} /> {/* Category */}
              <col style={{ width: '130px' }} /> {/* Brand */}
              <col style={{ width: '120px' }} /> {/* Model */}
              <col style={{ width: '130px' }} /> {/* Serial */}
              <col style={{ width: '160px' }} /> {/* Crib Location */}
              <col style={{ width: '130px' }} /> {/* Status */}
              <col style={{ width: '110px' }} /> {/* Condition */}
              <col style={{ width: '150px' }} /> {/* Checked Out Tech */}
              <col style={{ width: '90px' }} /> {/* Cost */}
              <col style={{ width: '120px' }} /> {/* Next Calibration */}
              <col style={{ width: '80px' }} /> {/* Actions */}
            </colgroup>

            <thead className="sticky top-0 z-20 bg-slate-100 shadow-xs">
              <tr className="bg-slate-200/90 text-slate-500 text-[10px] font-mono border-b border-slate-300">
                <th className="py-0.5 border-r border-slate-300 text-center font-bold"></th>
                <th className="py-0.5 border-r border-slate-300 text-center">A</th>
                <th className="py-0.5 border-r border-slate-300 text-center">B</th>
                <th className="py-0.5 border-r border-slate-300 text-center">C</th>
                <th className="py-0.5 border-r border-slate-300 text-center">D</th>
                <th className="py-0.5 border-r border-slate-300 text-center">E</th>
                <th className="py-0.5 border-r border-slate-300 text-center">F</th>
                <th className="py-0.5 border-r border-slate-300 text-center">G</th>
                <th className="py-0.5 border-r border-slate-300 text-center">H</th>
                <th className="py-0.5 border-r border-slate-300 text-center">I</th>
                <th className="py-0.5 border-r border-slate-300 text-center">J</th>
                <th className="py-0.5 border-r border-slate-300 text-center">K</th>
                <th className="py-0.5 border-r border-slate-300 text-center">L</th>
                <th className="py-0.5 border-r border-slate-300 text-center">M</th>
                <th className="py-0.5 border-r border-slate-300 text-center">N</th>
                <th className="py-0.5 text-center">O</th>
              </tr>

              <tr className="bg-slate-50 text-slate-700 font-bold border-b-2 border-slate-300 text-left">
                <th className="p-2 border-r border-slate-300 text-center bg-slate-200/80 text-slate-600 font-mono text-[11px]">#</th>
                <th className="p-2 border-r border-slate-300 text-center text-slate-500">Status</th>
                <th className="p-2 border-r border-slate-300">Tool Code / Tag</th>
                <th className="p-2 border-r border-slate-300">Tool Name / Description</th>
                <th className="p-2 border-r border-slate-300">Tool Type</th>
                <th className="p-2 border-r border-slate-300">Category</th>
                <th className="p-2 border-r border-slate-300">Brand</th>
                <th className="p-2 border-r border-slate-300">Model</th>
                <th className="p-2 border-r border-slate-300">Serial No</th>
                <th className="p-2 border-r border-slate-300">Crib Location</th>
                <th className="p-2 border-r border-slate-300">Status</th>
                <th className="p-2 border-r border-slate-300">Condition</th>
                <th className="p-2 border-r border-slate-300">Checked Out To</th>
                <th className="p-2 border-r border-slate-300 text-center">Cost</th>
                <th className="p-2 border-r border-slate-300">Next Calib Due</th>
                <th className="p-2 text-center text-slate-500">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {rows.map((row, index) => {
                const status = getRowStatus(row);
                const isValid = status.status === 'valid';

                return (
                  <tr
                    key={row.id}
                    className={`hover:bg-emerald-50/30 transition-colors ${
                      isValid ? 'bg-white' : 'bg-slate-50/60 opacity-80'
                    }`}
                  >
                    <td className="p-1 border-r border-slate-300 text-center bg-slate-100 font-mono text-[11px] text-slate-600 font-bold select-none">
                      {index + 1}
                    </td>

                    <td className="p-1 border-r border-slate-300 text-center">
                      {isValid ? (
                        <div title={status.message} className="flex justify-center">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        </div>
                      ) : (
                        <div title={status.message} className="flex justify-center">
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-300 block" />
                        </div>
                      )}
                    </td>

                    {/* Col A: Code */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.code}
                        onChange={e => handleUpdateCell(row.id, 'code', e.target.value)}
                        placeholder={`PT-2026-${String(tools.length + index + 1).padStart(3, '0')}`}
                        className="w-full h-9 px-2 bg-transparent font-mono text-xs text-slate-900 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col B: Name */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.name}
                        onChange={e => handleUpdateCell(row.id, 'name', e.target.value)}
                        placeholder="e.g. 20V Cordless Hammer Drill..."
                        className="w-full h-9 px-2 bg-transparent text-xs font-semibold text-slate-900 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col C: Type */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.type}
                        onChange={e => handleUpdateCell(row.id, 'type', e.target.value as ToolType)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {TOOL_TYPE_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </td>

                    {/* Col D: Category */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.category}
                        onChange={e => handleUpdateCell(row.id, 'category', e.target.value)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {CATEGORY_OPTIONS.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </td>

                    {/* Col E: Brand */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.brand}
                        onChange={e => handleUpdateCell(row.id, 'brand', e.target.value)}
                        placeholder="e.g. DeWalt, Milwaukee..."
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col F: Model */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.model}
                        onChange={e => handleUpdateCell(row.id, 'model', e.target.value)}
                        placeholder="e.g. DCD996B"
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col G: Serial */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.serialNumber}
                        onChange={e => handleUpdateCell(row.id, 'serialNumber', e.target.value)}
                        placeholder="SN-102934"
                        className="w-full h-9 px-2 bg-transparent font-mono text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col H: Location */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.location}
                        onChange={e => handleUpdateCell(row.id, 'location', e.target.value)}
                        placeholder="Crib A - Shelf 1"
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col I: Status */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.status}
                        onChange={e => handleUpdateCell(row.id, 'status', e.target.value as ToolStatus)}
                        className="w-full h-9 px-2 bg-transparent text-xs font-medium text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {STATUS_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </td>

                    {/* Col J: Condition */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.condition}
                        onChange={e => handleUpdateCell(row.id, 'condition', e.target.value as ToolCondition)}
                        className="w-full h-9 px-2 bg-transparent text-xs font-medium text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {CONDITION_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </td>

                    {/* Col K: Assigned Tech */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.assignedTechnicianId}
                        onChange={e => handleUpdateCell(row.id, 'assignedTechnicianId', e.target.value)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500 truncate"
                      >
                        <option value="">In Tool Crib</option>
                        {technicians.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </td>

                    {/* Col L: Cost */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.purchaseCost}
                        onChange={e => handleUpdateCell(row.id, 'purchaseCost', parseFloat(e.target.value) || 0)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-center font-mono text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col M: Next Calibration */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="date"
                        value={row.nextCalibrationDate}
                        onChange={e => handleUpdateCell(row.id, 'nextCalibrationDate', e.target.value)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Actions */}
                    <td className="p-1 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicateRow(row.id)}
                          className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-100 rounded transition-colors"
                          title="Duplicate row"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="p-1 text-slate-400 hover:text-rose-700 hover:bg-rose-100 rounded transition-colors"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* ===================== BOTTOM FOOTER ===================== */}
        <div className="bg-slate-100 border-t border-slate-300 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
              <strong>{validRows.length}</strong> tool(s) ready for bulk registration
            </span>
            <span>•</span>
            <span className="text-slate-500">
              Omitted details automatically default to standards (e.g. available in crib, good condition, etc.).
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-200 text-xs font-semibold rounded-lg transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={validRows.length === 0}
              onClick={handleSubmitAll}
              className={`flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-lg shadow-sm transition-all ${
                validRows.length > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer hover:shadow'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>Register All ({validRows.length} Tools)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ===================== PASTE MODAL ===================== */}
      {showPasteModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardPaste className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-sm text-white">Paste Tool Rows from Excel / Sheets</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-emerald-900 leading-relaxed">
                <p className="font-semibold mb-1">How to copy & paste from Microsoft Excel or Google Sheets:</p>
                <p className="text-[11px] text-emerald-800">
                  Select your table rows in Excel, press <kbd className="bg-white px-1 py-0.5 rounded border border-emerald-300 font-mono">Ctrl+C</kbd>, click below, and press <kbd className="bg-white px-1 py-0.5 rounded border border-emerald-300 font-mono">Ctrl+V</kbd>.
                </p>
                <div className="mt-2 text-[10px] text-emerald-700 font-mono bg-white/80 p-1.5 rounded border border-emerald-200">
                  Expected Column Order: [1. Code] | 2. Name | 3. Type | 4. Category | 5. Brand | 6. Model | 7. Serial | 8. Location | 9. Status | 10. Condition
                </div>
                <p className="text-[10px] text-emerald-700 mt-1">
                  * Note: None of the details are mandatory. Any column left empty will automatically use default values.
                </p>
              </div>

              <textarea
                rows={9}
                value={pastedRawText}
                onChange={e => setPastedRawText(e.target.value)}
                placeholder="Paste tab-delimited or comma-delimited rows here...&#10;e.g.&#10;PT-2026-001&#tMilwaukee M18 Impact Wrench&#tpower_tool&#tWrenches&#tMilwaukee&#t2767-20&#tSN-88214&#tTool Crib A&#tavailable&#tgood"
                className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 text-slate-900"
              />

              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-500 text-[11px]">
                  {pastedRawText.split(/\r?\n/).filter(l => l.trim().length > 0).length} row(s) detected in paste buffer
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPasteModal(false)}
                    className="px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-md font-semibold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleProcessPastedData}
                    disabled={!pastedRawText.trim()}
                    className={`px-4 py-1.5 font-bold rounded-md text-xs shadow-xs transition-colors ${
                      pastedRawText.trim()
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Load into Spreadsheet
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
