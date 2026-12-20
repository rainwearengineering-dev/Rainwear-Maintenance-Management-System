import React, { useState, useRef, useMemo } from 'react';
import {
  X,
  Plus,
  Trash2,
  Copy,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Layers,
  Wrench,
  Clock,
  ShieldCheck,
  Check,
  Sparkles,
  ClipboardPaste,
  RotateCcw,
  Building,
  Activity
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { Equipment, EquipmentStatus, EquipmentCriticality } from '../../types';

interface BulkEquipmentSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface EquipmentSheetRowData {
  id: string;
  code: string;
  name: string;
  category: string;
  model: string;
  serialNumber: string;
  location: string;
  department: string;
  status: EquipmentStatus;
  criticality: EquipmentCriticality;
  runningHours: number;
  installDate: string;
  mtbfHours: number;
  mttrHours: number;
  uptimePercentage: number;
  amcContractId: string;
}

const CATEGORY_OPTIONS = [
  'Mechanical',
  'Electrical',
  'HVAC & Climate',
  'Hydraulic & Pneumatic',
  'Robotics & Automation',
  'Packaging',
  'Facilities & Utilities',
  'Quality & Lab',
  'Fabrication',
  'Other'
];

const DEPARTMENT_OPTIONS = [
  'Production',
  'Packaging',
  'Facilities',
  'Utilities & Power',
  'Quality & Lab',
  'Logistics & Warehouse',
  'Assembly'
];

const STATUS_OPTIONS: { value: EquipmentStatus; label: string }[] = [
  { value: 'operational', label: 'Operational' },
  { value: 'standby', label: 'Standby / Ready' },
  { value: 'under_maintenance', label: 'Under Maintenance' },
  { value: 'breakdown', label: 'Breakdown Fault' }
];

const CRITICALITY_OPTIONS: { value: EquipmentCriticality; label: string }[] = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' }
];

const generateSuggestedEquipmentCode = (existingCount: number, offset: number): string => {
  const nextNum = existingCount + offset + 1;
  return `EQ-2026-${String(nextNum).padStart(3, '0')}`;
};

const createEmptyEquipmentRow = (code = ''): EquipmentSheetRowData => ({
  id: 'eq-row-' + Math.random().toString(36).substring(2, 9),
  code: code,
  name: '',
  category: 'Mechanical',
  model: '',
  serialNumber: '',
  location: '',
  department: 'Production',
  status: 'operational',
  criticality: 'medium',
  runningHours: 0,
  installDate: new Date().toISOString().split('T')[0],
  mtbfHours: 720,
  mttrHours: 3.5,
  uptimePercentage: 98.5,
  amcContractId: ''
});

export const BulkEquipmentSheetModal: React.FC<BulkEquipmentSheetModalProps> = ({ isOpen, onClose }) => {
  const { equipment, amcContracts, bulkCreateEquipment, addNotification } = useMaintenance();

  const [rows, setRows] = useState<EquipmentSheetRowData[]>(() => [
    createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 0)),
    createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 1)),
    createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 2)),
    createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 3)),
    createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 4))
  ]);

  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedRawText, setPastedRawText] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Batch Fill States
  const [batchCategory, setBatchCategory] = useState<string>('Mechanical');
  const [batchDepartment, setBatchDepartment] = useState<string>('Production');
  const [batchStatus, setBatchStatus] = useState<EquipmentStatus>('operational');
  const [batchCriticality, setBatchCriticality] = useState<EquipmentCriticality>('medium');
  const [batchLocation, setBatchLocation] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Validation logic per row: NONE OF THE DETAILS ARE MANDATORY
  const getRowStatus = (row: EquipmentSheetRowData) => {
    const hasAnyContent =
      row.code.trim() !== '' ||
      row.name.trim() !== '' ||
      row.model.trim() !== '' ||
      row.serialNumber.trim() !== '' ||
      row.location.trim() !== '' ||
      row.runningHours > 0 ||
      row.amcContractId !== '';

    if (!hasAnyContent) {
      return { status: 'empty', message: 'Blank row (will be skipped)' };
    }

    // Since none of the details are mandatory, ANY row with content is valid!
    return { status: 'valid', message: 'Ready to register (unspecified fields will be auto-defaulted)' };
  };

  const validRows = rows.filter(r => getRowStatus(r).status === 'valid');
  const emptyRows = rows.filter(r => getRowStatus(r).status === 'empty');

  // Handle cell edits
  const handleUpdateCell = (id: string, field: keyof EquipmentSheetRowData, value: any) => {
    setRows(prev =>
      prev.map(row => {
        if (row.id !== id) return row;
        return { ...row, [field]: value };
      })
    );
  };

  // Add row
  const handleAddRow = () => {
    const nextCode = generateSuggestedEquipmentCode(equipment.length, rows.length);
    setRows(prev => [...prev, createEmptyEquipmentRow(nextCode)]);
  };

  // Add 5 rows
  const handleAdd5Rows = () => {
    const newRows: EquipmentSheetRowData[] = [];
    for (let i = 0; i < 5; i++) {
      const nextCode = generateSuggestedEquipmentCode(equipment.length, rows.length + i);
      newRows.push(createEmptyEquipmentRow(nextCode));
    }
    setRows(prev => [...prev, ...newRows]);
  };

  // Duplicate row
  const handleDuplicateRow = (id: string) => {
    const rowToDup = rows.find(r => r.id === id);
    if (!rowToDup) return;
    const nextCode = generateSuggestedEquipmentCode(equipment.length, rows.length);
    const duplicated: EquipmentSheetRowData = {
      ...rowToDup,
      id: 'eq-row-' + Math.random().toString(36).substring(2, 9),
      code: nextCode,
      name: rowToDup.name ? `${rowToDup.name} (Copy)` : ''
    };
    setRows(prev => [...prev, duplicated]);
  };

  // Delete row
  const handleDeleteRow = (id: string) => {
    setRows(prev => {
      if (prev.length <= 1) {
        return [createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 0))];
      }
      return prev.filter(r => r.id !== id);
    });
  };

  // Clear single row
  const handleClearRow = (id: string) => {
    setRows(prev =>
      prev.map(r => (r.id === id ? createEmptyEquipmentRow() : r))
    );
  };

  // Reset entire sheet
  const handleResetSheet = () => {
    if (confirm('Are you sure you want to clear and reset the equipment sheet?')) {
      setRows([
        createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 0)),
        createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 1)),
        createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 2)),
        createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 3)),
        createEmptyEquipmentRow(generateSuggestedEquipmentCode(equipment.length, 4))
      ]);
      setSuccessMessage(null);
    }
  };

  // Batch Apply
  const handleApplyBatchCategory = () => {
    setRows(prev => prev.map(r => ({ ...r, category: batchCategory })));
  };

  const handleApplyBatchDepartment = () => {
    setRows(prev => prev.map(r => ({ ...r, department: batchDepartment })));
  };

  const handleApplyBatchStatus = () => {
    setRows(prev => prev.map(r => ({ ...r, status: batchStatus })));
  };

  const handleApplyBatchCriticality = () => {
    setRows(prev => prev.map(r => ({ ...r, criticality: batchCriticality })));
  };

  const handleApplyBatchLocation = () => {
    if (!batchLocation.trim()) return;
    setRows(prev => prev.map(r => ({ ...r, location: batchLocation.trim() })));
  };

  // Parse Excel / TSV / CSV paste
  const handleProcessPastedData = () => {
    if (!pastedRawText.trim()) return;

    const lines = pastedRawText.split(/\r?\n/).filter(line => line.trim().length > 0);
    const parsedRows: EquipmentSheetRowData[] = [];

    lines.forEach((line, index) => {
      // Split by tab (Excel/Google Sheets default) or comma
      const cols = line.includes('\t') ? line.split('\t') : line.split(',');

      // Check if header row
      if (
        index === 0 &&
        (cols[0]?.toLowerCase().includes('code') ||
          cols[0]?.toLowerCase().includes('tag') ||
          cols[1]?.toLowerCase().includes('name') ||
          cols[0]?.toLowerCase().includes('asset'))
      ) {
        return; // skip header
      }

      let rawCode = '';
      let rawName = '';
      let rawCat = 'Mechanical';
      let rawModel = '';
      let rawSerial = '';
      let rawLocation = '';
      let rawDept = 'Production';
      let rawStatus: EquipmentStatus = 'operational';
      let rawCrit: EquipmentCriticality = 'medium';
      let rawHours = 0;
      let rawInstall = new Date().toISOString().split('T')[0];
      let rawMTBF = 720;
      let rawMTTR = 3.5;
      let rawUptime = 98.5;
      let rawAMC = '';

      // Standard Column mapping order:
      // Col 0: Code / Tag
      // Col 1: Name
      // Col 2: Category
      // Col 3: Model
      // Col 4: Serial Number
      // Col 5: Location
      // Col 6: Department
      // Col 7: Status
      // Col 8: Criticality
      // Col 9: Runtime Hours
      // Col 10: Install Date
      // Col 11: MTBF
      // Col 12: MTTR
      // Col 13: Uptime
      // Col 14: AMC Contract

      rawCode = cols[0]?.trim() || generateSuggestedEquipmentCode(equipment.length, rows.length + index);
      rawName = cols[1]?.trim() || '';
      rawCat = cols[2]?.trim() || 'Mechanical';
      rawModel = cols[3]?.trim() || '';
      rawSerial = cols[4]?.trim() || '';
      rawLocation = cols[5]?.trim() || '';
      rawDept = cols[6]?.trim() || 'Production';

      if (cols[7]?.trim()) {
        const s = cols[7].trim().toLowerCase();
        if (s.includes('maint') || s.includes('under')) rawStatus = 'under_maintenance';
        else if (s.includes('break') || s.includes('down') || s.includes('fault')) rawStatus = 'breakdown';
        else if (s.includes('standby') || s.includes('ready')) rawStatus = 'standby';
        else rawStatus = 'operational';
      }

      if (cols[8]?.trim()) {
        const c = cols[8].trim().toLowerCase();
        if (c.includes('crit')) rawCrit = 'critical';
        else if (c.includes('high')) rawCrit = 'high';
        else if (c.includes('low')) rawCrit = 'low';
        else rawCrit = 'medium';
      }

      rawHours = parseFloat(cols[9]?.trim() || '0') || 0;
      if (cols[10]?.trim() && cols[10].trim().match(/^\d{4}-\d{2}-\d{2}$/)) {
        rawInstall = cols[10].trim();
      }
      rawMTBF = parseFloat(cols[11]?.trim() || '720') || 720;
      rawMTTR = parseFloat(cols[12]?.trim() || '3.5') || 3.5;
      rawUptime = parseFloat(cols[13]?.trim() || '98.5') || 98.5;

      // Match AMC contract
      const rawAMCText = cols[14]?.trim() || '';
      if (rawAMCText) {
        const matched = amcContracts.find(
          a =>
            a.contractNumber.toLowerCase() === rawAMCText.toLowerCase() ||
            a.title.toLowerCase().includes(rawAMCText.toLowerCase()) ||
            a.id === rawAMCText
        );
        if (matched) rawAMC = matched.id;
      }

      parsedRows.push({
        id: 'eq-row-' + Math.random().toString(36).substring(2, 9),
        code: rawCode,
        name: rawName,
        category: rawCat,
        model: rawModel,
        serialNumber: rawSerial,
        location: rawLocation,
        department: rawDept,
        status: rawStatus,
        criticality: rawCrit,
        runningHours: rawHours,
        installDate: rawInstall,
        mtbfHours: rawMTBF,
        mttrHours: rawMTTR,
        uptimePercentage: rawUptime,
        amcContractId: rawAMC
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

  // CSV Template download
  const handleDownloadTemplate = () => {
    const headers = [
      'Asset Code / Tag',
      'Equipment Name',
      'Category',
      'Model / Specification',
      'Serial Number',
      'Facility Location',
      'Department',
      'Operational Status (operational/standby/under_maintenance/breakdown)',
      'Criticality (critical/high/medium/low)',
      'Running Hours',
      'Install Date (YYYY-MM-DD)',
      'MTBF (Hours)',
      'MTTR (Hours)',
      'Uptime Percentage (%)',
      'Linked AMC Contract Number'
    ];

    const sampleRows = [
      [
        'EQ-2026-001',
        '5-Axis CNC Milling Center',
        'Mechanical',
        'DMG Mori DMU 50',
        'SN-DMG-2024-991',
        'Bay 3 - Machining Line',
        'Production',
        'operational',
        'critical',
        '1420',
        new Date().toISOString().split('T')[0],
        '850',
        '2.5',
        '99.2',
        amcContracts[0]?.contractNumber || ''
      ],
      [
        'EQ-2026-002',
        'High-Pressure Hydraulic Power Unit',
        'Hydraulic & Pneumatic',
        'Rexroth A4VSO',
        'SN-RX-4821',
        'Pump Room 2',
        'Utilities & Power',
        'operational',
        'high',
        '2840',
        new Date().toISOString().split('T')[0],
        '720',
        '3.5',
        '98.5',
        ''
      ],
      [
        'EQ-2026-003',
        'Main Chilled Water Circulation Pump',
        'HVAC & Climate',
        'Grundfos CR-90',
        'SN-GF-1082',
        'Central HVAC Plant',
        'Facilities',
        'standby',
        'medium',
        '850',
        new Date().toISOString().split('T')[0],
        '950',
        '4.0',
        '99.5',
        ''
      ]
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...sampleRows.map(row => row.map(val => `"${val.replace(/"/g, '""')}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Equipment_Bulk_Registry_Template_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV File Upload Import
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

  // Submit Bulk Equipment
  const handleSubmitAll = () => {
    if (validRows.length === 0) {
      alert('Please enter at least one equipment item with any detail to register.');
      return;
    }

    const itemsToCreate: Partial<Equipment>[] = validRows.map((row, idx) => {
      const code = row.code.trim() || generateSuggestedEquipmentCode(equipment.length, idx);
      const name = row.name.trim() || `Asset ${code}`;
      const location = row.location.trim() || 'Facility Floor';
      const selectedAMC = amcContracts.find(a => a.id === row.amcContractId);

      return {
        code,
        name,
        category: row.category || 'Mechanical',
        model: row.model.trim() || 'Standard',
        serialNumber: row.serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
        location,
        department: row.department || 'Production',
        status: row.status || 'operational',
        criticality: row.criticality || 'medium',
        runningHours: Number(row.runningHours) >= 0 ? Number(row.runningHours) : 0,
        installDate: row.installDate || new Date().toISOString().split('T')[0],
        lastMaintenanceDate: new Date().toISOString().split('T')[0],
        nextMaintenanceDate: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
        mtbfHours: Number(row.mtbfHours) > 0 ? Number(row.mtbfHours) : 720,
        mttrHours: Number(row.mttrHours) > 0 ? Number(row.mttrHours) : 3.5,
        uptimePercentage: Number(row.uptimePercentage) > 0 ? Number(row.uptimePercentage) : 98.5,
        amcContractId: row.amcContractId || undefined,
        amcContractTitle: selectedAMC ? selectedAMC.title : undefined
      };
    });

    const created = bulkCreateEquipment(itemsToCreate);

    addNotification(
      'Bulk Equipment Registered',
      `Successfully registered ${created.length} new equipment asset(s) to the equipment registry.`,
      'info',
      'equipment'
    );

    setSuccessMessage(`Successfully registered ${created.length} equipment asset(s)!`);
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
                  Bulk Equipment Registry Spreadsheet
                </h2>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded font-mono font-medium">
                  Excel Mode
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-medium">
                  Non-Mandatory • Fully Editable
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Register machinery in bulk. None of the details are mandatory — enter as much or as little as you like, and edit any cell freely.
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
          {/* Quick Batch Tools */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Batch Fill:
            </span>

            {/* Batch Category */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <select
                value={batchCategory}
                onChange={e => setBatchCategory(e.target.value)}
                className="px-2 py-1 bg-transparent text-slate-700 text-xs focus:outline-none"
              >
                {CATEGORY_OPTIONS.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBatchCategory}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
                title="Apply this category to all rows"
              >
                Apply Cat
              </button>
            </div>

            {/* Batch Department */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <select
                value={batchDepartment}
                onChange={e => setBatchDepartment(e.target.value)}
                className="px-2 py-1 bg-transparent text-slate-700 text-xs focus:outline-none"
              >
                {DEPARTMENT_OPTIONS.map(dept => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBatchDepartment}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
                title="Apply this department to all rows"
              >
                Apply Dept
              </button>
            </div>

            {/* Batch Status */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <select
                value={batchStatus}
                onChange={e => setBatchStatus(e.target.value as EquipmentStatus)}
                className="px-2 py-1 bg-transparent text-slate-700 text-xs focus:outline-none"
              >
                {STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBatchStatus}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
                title="Apply this operational status to all rows"
              >
                Apply Status
              </button>
            </div>

            {/* Batch Criticality */}
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden shadow-2xs">
              <select
                value={batchCriticality}
                onChange={e => setBatchCriticality(e.target.value as EquipmentCriticality)}
                className="px-2 py-1 bg-transparent text-slate-700 text-xs focus:outline-none"
              >
                {CRITICALITY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBatchCriticality}
                className="bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-slate-600 px-2 py-1 border-l border-slate-300 font-semibold text-[11px]"
                title="Apply this criticality to all rows"
              >
                Apply Crit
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
                title="Apply location text to all rows"
              >
                Apply Loc
              </button>
            </div>
          </div>

          {/* Row Adders & Summary Count */}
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
            {/* Column Grouping */}
            <colgroup>
              <col style={{ width: '40px' }} /> {/* # Row */}
              <col style={{ width: '38px' }} /> {/* Status */}
              <col style={{ width: '130px' }} /> {/* Code */}
              <col style={{ width: '220px' }} /> {/* Name */}
              <col style={{ width: '150px' }} /> {/* Category */}
              <col style={{ width: '160px' }} /> {/* Model */}
              <col style={{ width: '140px' }} /> {/* Serial No */}
              <col style={{ width: '170px' }} /> {/* Location */}
              <col style={{ width: '140px' }} /> {/* Department */}
              <col style={{ width: '130px' }} /> {/* Status */}
              <col style={{ width: '100px' }} /> {/* Criticality */}
              <col style={{ width: '90px' }} /> {/* Running Hours */}
              <col style={{ width: '120px' }} /> {/* Install Date */}
              <col style={{ width: '90px' }} /> {/* MTBF */}
              <col style={{ width: '80px' }} /> {/* MTTR */}
              <col style={{ width: '80px' }} /> {/* Uptime % */}
              <col style={{ width: '160px' }} /> {/* AMC */}
              <col style={{ width: '80px' }} /> {/* Actions */}
            </colgroup>

            {/* Excel Column Letters & Field Headers */}
            <thead className="sticky top-0 z-20 bg-slate-100 shadow-xs">
              {/* Row 1: Excel Column Letters */}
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
                <th className="py-0.5 border-r border-slate-300 text-center">O</th>
                <th className="py-0.5 border-r border-slate-300 text-center">P</th>
                <th className="py-0.5 text-center">Q</th>
              </tr>

              {/* Row 2: Field Headers */}
              <tr className="bg-slate-50 text-slate-700 font-bold border-b-2 border-slate-300 text-left">
                <th className="p-2 border-r border-slate-300 text-center bg-slate-200/80 text-slate-600 font-mono text-[11px]">
                  #
                </th>
                <th className="p-2 border-r border-slate-300 text-center text-slate-500" title="Row Status">
                  Status
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Asset Code / Tag</span>
                  <span className="block text-[10px] text-emerald-700 font-mono font-normal">EQ-2026-001</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Equipment / Machine Name</span>
                  <span className="block text-[10px] text-slate-400 font-normal">Optional</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Category</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Model / Spec</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Serial Number</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Facility Location</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Department</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Operational Status</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Criticality</span>
                </th>
                <th className="p-2 border-r border-slate-300 text-center">
                  <span>Hours</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Install Date</span>
                </th>
                <th className="p-2 border-r border-slate-300 text-center">
                  <span>MTBF (h)</span>
                </th>
                <th className="p-2 border-r border-slate-300 text-center">
                  <span>MTTR (h)</span>
                </th>
                <th className="p-2 border-r border-slate-300 text-center">
                  <span>Uptime %</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span>Linked AMC</span>
                </th>
                <th className="p-2 text-center text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            {/* Excel Rows */}
            <tbody className="divide-y divide-slate-200">
              {rows.map((row, index) => {
                const status = getRowStatus(row);
                const isValid = status.status === 'valid';
                const isEmpty = status.status === 'empty';

                return (
                  <tr
                    key={row.id}
                    className={`hover:bg-emerald-50/30 transition-colors ${
                      isValid ? 'bg-white' : 'bg-slate-50/60 opacity-80'
                    }`}
                  >
                    {/* Row Index */}
                    <td className="p-1 border-r border-slate-300 text-center bg-slate-100 font-mono text-[11px] text-slate-600 font-bold select-none">
                      {index + 1}
                    </td>

                    {/* Status Icon */}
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

                    {/* Col A: Asset Code / Tag */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.code}
                        onChange={e => handleUpdateCell(row.id, 'code', e.target.value)}
                        placeholder={`EQ-2026-${String(equipment.length + index + 1).padStart(3, '0')}`}
                        className="w-full h-9 px-2 bg-transparent font-mono text-xs text-slate-900 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col B: Equipment Name */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.name}
                        onChange={e => handleUpdateCell(row.id, 'name', e.target.value)}
                        placeholder="e.g. 5-Axis CNC Milling Center..."
                        className="w-full h-9 px-2 bg-transparent text-xs font-semibold text-slate-900 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col C: Category */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.category}
                        onChange={e => handleUpdateCell(row.id, 'category', e.target.value)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {CATEGORY_OPTIONS.map(cat => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Col D: Model / Spec */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.model}
                        onChange={e => handleUpdateCell(row.id, 'model', e.target.value)}
                        placeholder="e.g. Haas VF-4SS, DMU 50"
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col E: Serial Number */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.serialNumber}
                        onChange={e => handleUpdateCell(row.id, 'serialNumber', e.target.value)}
                        placeholder="e.g. SN-998241"
                        className="w-full h-9 px-2 bg-transparent font-mono text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col F: Location */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="text"
                        value={row.location}
                        onChange={e => handleUpdateCell(row.id, 'location', e.target.value)}
                        placeholder="e.g. Bay 3 - Machine Shop"
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col G: Department */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.department}
                        onChange={e => handleUpdateCell(row.id, 'department', e.target.value)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {DEPARTMENT_OPTIONS.map(dept => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Col H: Status */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.status}
                        onChange={e => handleUpdateCell(row.id, 'status', e.target.value as EquipmentStatus)}
                        className="w-full h-9 px-2 bg-transparent text-xs font-medium text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {STATUS_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Col I: Criticality */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.criticality}
                        onChange={e => handleUpdateCell(row.id, 'criticality', e.target.value as EquipmentCriticality)}
                        className="w-full h-9 px-2 bg-transparent text-xs font-semibold text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        {CRITICALITY_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Col J: Running Hours */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="number"
                        min="0"
                        value={row.runningHours}
                        onChange={e => handleUpdateCell(row.id, 'runningHours', parseFloat(e.target.value) || 0)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-center font-mono text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col K: Install Date */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="date"
                        value={row.installDate}
                        onChange={e => handleUpdateCell(row.id, 'installDate', e.target.value)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col L: MTBF */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="number"
                        min="0"
                        value={row.mtbfHours}
                        onChange={e => handleUpdateCell(row.id, 'mtbfHours', parseFloat(e.target.value) || 720)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-center font-mono text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col M: MTTR */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={row.mttrHours}
                        onChange={e => handleUpdateCell(row.id, 'mttrHours', parseFloat(e.target.value) || 3.5)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-center font-mono text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col N: Uptime % */}
                    <td className="p-0 border-r border-slate-300">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={row.uptimePercentage}
                        onChange={e => handleUpdateCell(row.id, 'uptimePercentage', parseFloat(e.target.value) || 98.5)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-center font-mono text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Col O: AMC Contract */}
                    <td className="p-0 border-r border-slate-300">
                      <select
                        value={row.amcContractId}
                        onChange={e => handleUpdateCell(row.id, 'amcContractId', e.target.value)}
                        className="w-full h-9 px-2 bg-transparent text-xs text-slate-800 focus:bg-emerald-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500 truncate"
                      >
                        <option value="">None / In-House</option>
                        {amcContracts.map(amc => (
                          <option key={amc.id} value={amc.id}>
                            {amc.contractNumber} - {amc.title}
                          </option>
                        ))}
                      </select>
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
              <strong>{validRows.length}</strong> equipment ready for bulk creation
            </span>
            <span>•</span>
            <span className="text-slate-500">
              Omitted details automatically default to standards (e.g. operational status, default telemetry, etc.).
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
              id="btn-submit-bulk-equipment"
              disabled={validRows.length === 0}
              onClick={handleSubmitAll}
              className={`flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-lg shadow-sm transition-all ${
                validRows.length > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer hover:shadow'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>Register All ({validRows.length} Equipment)</span>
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
                <h3 className="font-bold text-sm text-white">Paste Rows from Excel / Sheets</h3>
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
                  Select your table rows in Excel, press <kbd className="bg-white px-1 py-0.5 rounded border border-emerald-300 font-mono">Ctrl+C</kbd> (or <kbd className="bg-white px-1 py-0.5 rounded border border-emerald-300 font-mono">Cmd+C</kbd>), click below, and press <kbd className="bg-white px-1 py-0.5 rounded border border-emerald-300 font-mono">Ctrl+V</kbd>.
                </p>
                <div className="mt-2 text-[10px] text-emerald-700 font-mono bg-white/80 p-1.5 rounded border border-emerald-200">
                  Expected Column Order: [1. Code] | 2. Name | 3. Category | 4. Model | 5. Serial | 6. Location | 7. Department | 8. Status | 9. Criticality | 10. Running Hours
                </div>
                <p className="text-[10px] text-emerald-700 mt-1">
                  * Note: None of the details are mandatory. Any column left empty will automatically use default values.
                </p>
              </div>

              <textarea
                rows={9}
                value={pastedRawText}
                onChange={e => setPastedRawText(e.target.value)}
                placeholder="Paste tab-delimited or comma-delimited rows here...&#10;e.g.&#10;EQ-2026-001&#t5-Axis CNC Milling Center&#tMechanical&#tHaas VF-4&#tSN-99120&#tBay 3&#tProduction&#toperational&#tcritical&#t1200"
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
