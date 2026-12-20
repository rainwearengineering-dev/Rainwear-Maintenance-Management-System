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
  User,
  Clock,
  ShieldCheck,
  Check,
  Sparkles,
  ClipboardPaste,
  RotateCcw
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import {
  PMFrequency,
  PreventiveMaintenance,
  PM_SEGREGATIONS,
  PMSegregationGroup,
  generateNextPMSegregatedCode,
  getPMSegregation,
  parsePMSegregation
} from '../../types';

interface BulkPMSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface SheetRowData {
  id: string;
  segregation: PMSegregationGroup;
  scheduleCode: string;
  title: string;
  equipmentId: string;
  frequency: PMFrequency;
  technicianId: string;
  nextDueDate: string;
  estimatedDurationHours: number;
  amcContractId: string;
  description: string;
  checklistText: string;
}

const FREQUENCY_OPTIONS: { value: PMFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'bi-weekly', label: 'Bi-Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'semi-annual', label: 'Semi-Annual' },
  { value: 'annually', label: 'Annually' },
  { value: 'meter_hours', label: 'Meter Hours' },
];

const normalizeFreq = (raw?: string): PMFrequency => {
  const val = (raw || '').trim().toLowerCase();
  if (val.includes('daily')) return 'daily';
  if (val.includes('bi-week') || val.includes('2-week') || val.includes('biweek') || val.includes('fortnight')) return 'bi-weekly';
  if (val.includes('week')) return 'weekly';
  if (val.includes('quarter') || val.includes('3-month')) return 'quarterly';
  if (val.includes('semi') || val.includes('4-month') || val.includes('6-month')) return 'semi-annual';
  if (val.includes('annual') || val.includes('year')) return 'annually';
  if (val.includes('meter') || val.includes('hour')) return 'meter_hours';
  return 'monthly';
};

const DEFAULT_CHECKLIST = [
  'Safety isolation check',
  'Physical visual examination',
  'Lubrication & filter check',
  'Operational cycle test'
].join('\n');

const createEmptyRow = (
  defaultTechId: string,
  defaultNextDue: string,
  initialCode = '',
  segregation: PMSegregationGroup = 'w01'
): SheetRowData => ({
  id: 'row-' + Math.random().toString(36).substring(2, 9),
  segregation,
  scheduleCode: initialCode,
  title: '',
  equipmentId: '',
  frequency: 'monthly',
  technicianId: defaultTechId,
  nextDueDate: defaultNextDue,
  estimatedDurationHours: 2,
  amcContractId: '',
  description: '',
  checklistText: DEFAULT_CHECKLIST,
});

export const BulkPMSheetModal: React.FC<BulkPMSheetModalProps> = ({ isOpen, onClose }) => {
  const {
    pmSchedules,
    equipment,
    technicians,
    amcContracts,
    bulkCreatePMSchedules,
  } = useMaintenance();

  const defaultTechId = technicians[0]?.id || '';
  const defaultDueDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  }, []);

  const [rows, setRows] = useState<SheetRowData[]>(() => [
    createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, 'w01', 0), 'w01'),
    createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, 'w01', 1), 'w01'),
    createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, 'w01', 2), 'w01'),
    createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, 'w01', 3), 'w01'),
    createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, 'w01', 4), 'w01')
  ]);

  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedRawText, setPastedRawText] = useState('');
  const [activeChecklistRowId, setActiveChecklistRowId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [batchSegregation, setBatchSegregation] = useState<PMSegregationGroup>('w01');
  const [batchFreq, setBatchFreq] = useState<PMFrequency>('monthly');
  const [batchTech, setBatchTech] = useState<string>(defaultTechId);
  const [batchDate, setBatchDate] = useState<string>(defaultDueDate);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Validation logic per row
  const getRowStatus = (row: SheetRowData) => {
    const hasAnyContent =
      row.title.trim() !== '' ||
      row.equipmentId !== '' ||
      row.description.trim() !== '';

    if (!hasAnyContent) {
      return { status: 'empty', message: 'Blank row (will be ignored)' };
    }

    if (!row.scheduleCode.trim()) {
      return { status: 'invalid', message: 'Schedule Number (e.g. PM/A01, PM/W01/001, PM/W02/001) is required' };
    }

    if (!row.title.trim()) {
      return { status: 'invalid', message: 'Routine title is required' };
    }

    if (!row.equipmentId) {
      return { status: 'invalid', message: 'Equipment / Machine selection is required' };
    }

    if (!row.nextDueDate) {
      return { status: 'invalid', message: 'Next due date is required' };
    }

    return { status: 'valid', message: 'Ready to create' };
  };

  const validRows = rows.filter(r => getRowStatus(r).status === 'valid');
  const invalidRows = rows.filter(r => getRowStatus(r).status === 'invalid');
  const emptyRows = rows.filter(r => getRowStatus(r).status === 'empty');

  // Row update handlers
  const updateRow = <K extends keyof SheetRowData>(id: string, field: K, value: SheetRowData[K]) => {
    setRows(prev => prev.map(row => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const handleSegregationChange = (id: string, newSeg: PMSegregationGroup) => {
    setRows(prev => {
      const others = prev.filter(r => r.id !== id).map(r => ({ code: r.scheduleCode }));
      const nextCode = generateNextPMSegregatedCode([...pmSchedules, ...others], newSeg);
      return prev.map(row =>
        row.id === id ? { ...row, segregation: newSeg, scheduleCode: nextCode } : row
      );
    });
  };

  const addRows = (count: number) => {
    setRows(prev => {
      const existingPool: { code?: string }[] = [...pmSchedules, ...prev.map(r => ({ code: r.scheduleCode }))];
      const newItems = Array.from({ length: count }, (_, i) => {
        const nextCode = generateNextPMSegregatedCode(existingPool, batchSegregation, i);
        return createEmptyRow(defaultTechId, defaultDueDate, nextCode, batchSegregation);
      });
      return [...prev, ...newItems];
    });
  };

  const duplicateRow = (id: string) => {
    const target = rows.find(r => r.id === id);
    if (!target) return;
    const duplicated: SheetRowData = {
      ...target,
      id: 'row-' + Math.random().toString(36).substring(2, 9),
      scheduleCode: generateNextPMSegregatedCode(
        [...pmSchedules, ...rows.map(r => ({ code: r.scheduleCode }))],
        target.segregation
      ),
      title: target.title ? `${target.title} (Copy)` : ''
    };
    const index = rows.findIndex(r => r.id === id);
    const updated = [...rows];
    updated.splice(index + 1, 0, duplicated);
    setRows(updated);
  };

  const clearRow = (id: string) => {
    setRows(prev => {
      const others = prev.filter(r => r.id !== id).map(r => ({ code: r.scheduleCode }));
      const code = generateNextPMSegregatedCode([...pmSchedules, ...others], batchSegregation);
      return prev.map(r =>
        r.id === id ? createEmptyRow(defaultTechId, defaultDueDate, code, batchSegregation) : r
      );
    });
  };

  const deleteRow = (id: string) => {
    if (rows.length <= 1) {
      clearRow(id);
      return;
    }
    setRows(prev => prev.filter(r => r.id !== id));
  };

  const clearEmptyRows = () => {
    const filtered = rows.filter(r => getRowStatus(r).status !== 'empty');
    if (filtered.length === 0) {
      setRows([createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, batchSegregation, 0), batchSegregation)]);
    } else {
      setRows(filtered);
    }
  };

  const resetAllRows = () => {
    if (window.confirm('Are you sure you want to clear all spreadsheet rows?')) {
      setRows([
        createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, batchSegregation, 0), batchSegregation),
        createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, batchSegregation, 1), batchSegregation),
        createEmptyRow(defaultTechId, defaultDueDate, generateNextPMSegregatedCode(pmSchedules, batchSegregation, 2), batchSegregation)
      ]);
    }
  };

  // Batch apply helpers
  const applyBatchSegregation = () => {
    setRows(prev => {
      const filledIds = new Set(prev.filter(r => getRowStatus(r).status !== 'empty').map(r => r.id));
      const targetIds = filledIds.size > 0 ? filledIds : new Set(prev.map(r => r.id));
      const keptCodes = prev.filter(r => !targetIds.has(r.id)).map(r => ({ code: r.scheduleCode }));
      let offset = 0;
      return prev.map(r => {
        if (!targetIds.has(r.id)) return r;
        const nextCode = generateNextPMSegregatedCode([...pmSchedules, ...keptCodes], batchSegregation, offset++);
        return { ...r, segregation: batchSegregation, scheduleCode: nextCode };
      });
    });
  };

  const applyBatchFrequency = () => {
    setRows(prev =>
      prev.map(r => (getRowStatus(r).status !== 'empty' ? { ...r, frequency: batchFreq } : r))
    );
  };

  const applyBatchTech = () => {
    setRows(prev =>
      prev.map(r => (getRowStatus(r).status !== 'empty' ? { ...r, technicianId: batchTech } : r))
    );
  };

  const applyBatchDate = () => {
    setRows(prev =>
      prev.map(r => (getRowStatus(r).status !== 'empty' ? { ...r, nextDueDate: batchDate } : r))
    );
  };

  // Paste parsing (tab-separated or comma-separated from Excel)
  const handleApplyPaste = () => {
    if (!pastedRawText.trim()) {
      setShowPasteModal(false);
      return;
    }

    const lines = pastedRawText.split(/\r?\n/).filter(line => line.trim().length > 0);
    const parsedRows: SheetRowData[] = [];
    const runningCodePool: { code?: string }[] = [
      ...pmSchedules,
      ...rows.filter(r => getRowStatus(r).status !== 'empty').map(r => ({ code: r.scheduleCode }))
    ];

    lines.forEach((line, index) => {
      // Ignore header row if it contains 'Title' or 'Routine' or 'Segregation'
      const lowerLine = line.toLowerCase();
      if (index === 0 && (lowerLine.includes('title') || lowerLine.includes('routine') || lowerLine.includes('segregation'))) {
        return;
      }

      // Check if tab-separated (from Excel) or comma-separated
      let cols = line.split('\t');
      if (cols.length === 1 && line.includes(',')) {
        cols = line.split(',');
      }

      let rawSeg = '';
      let rawCode = '';
      let rawTitle = '';
      let rawMachine = '';
      let rawFreq = 'monthly';
      let rawTech = '';
      let rawDueDate = defaultDueDate;
      let rawHours = 2;
      let rawAMC = '';
      let rawDesc = '';

      const firstCell = (cols[0] || '').trim();
      const secondCell = (cols[1] || '').trim();
      const parsedFirstSeg = parsePMSegregation(firstCell);
      const firstIsExactCode = /^PM\/(?:A\d+|W\d+\/\d+)|^WO[\/-]/i.test(firstCell);

      if (parsedFirstSeg && !firstIsExactCode) {
        // Format: Segregation | [Schedule Number] | Title | Machine | ...
        rawSeg = firstCell;
        const secondLooksLikeCode = /^PM\/(?:A\d+|W\d+\/\d+)|^WO[\/-]/i.test(secondCell) || (cols.length >= 10 && secondCell.includes('/'));
        if (secondLooksLikeCode || secondCell === '') {
          rawCode = secondCell;
          rawTitle = cols[2]?.trim() || '';
          rawMachine = cols[3]?.trim() || '';
          rawFreq = cols[4]?.trim().toLowerCase() || 'monthly';
          rawTech = cols[5]?.trim() || '';
          rawDueDate = cols[6]?.trim() || defaultDueDate;
          rawHours = parseFloat(cols[7]?.trim() || '2') || 2;
          rawAMC = cols[8]?.trim() || '';
          rawDesc = cols[9]?.trim() || '';
        } else {
          rawCode = '';
          rawTitle = secondCell;
          rawMachine = cols[2]?.trim() || '';
          rawFreq = cols[3]?.trim().toLowerCase() || 'monthly';
          rawTech = cols[4]?.trim() || '';
          rawDueDate = cols[5]?.trim() || defaultDueDate;
          rawHours = parseFloat(cols[6]?.trim() || '2') || 2;
          rawAMC = cols[7]?.trim() || '';
          rawDesc = cols[8]?.trim() || '';
        }
      } else if (firstIsExactCode || (cols.length >= 9 && firstCell.includes('/'))) {
        // Format: Schedule Number | Title | Machine | ...
        rawCode = firstCell;
        rawTitle = cols[1]?.trim() || '';
        rawMachine = cols[2]?.trim() || '';
        rawFreq = cols[3]?.trim().toLowerCase() || 'monthly';
        rawTech = cols[4]?.trim() || '';
        rawDueDate = cols[5]?.trim() || defaultDueDate;
        rawHours = parseFloat(cols[6]?.trim() || '2') || 2;
        rawAMC = cols[7]?.trim() || '';
        rawDesc = cols[8]?.trim() || '';
      } else {
        // Format: Title | Machine | ...
        rawCode = '';
        rawTitle = cols[0]?.trim() || '';
        rawMachine = cols[1]?.trim() || '';
        rawFreq = cols[2]?.trim().toLowerCase() || 'monthly';
        rawTech = cols[3]?.trim() || '';
        rawDueDate = cols[4]?.trim() || defaultDueDate;
        rawHours = parseFloat(cols[5]?.trim() || '2') || 2;
        rawAMC = cols[6]?.trim() || '';
        rawDesc = cols[7]?.trim() || '';
      }

      // Match equipment by machine number (code) or name
      let matchedEq = equipment.find(
        e => e.code.toLowerCase() === rawMachine.toLowerCase() ||
             e.name.toLowerCase() === rawMachine.toLowerCase() ||
             e.id === rawMachine
      );
      if (!matchedEq && rawMachine) {
        matchedEq = equipment.find(
          e => e.code.toLowerCase().includes(rawMachine.toLowerCase()) ||
               e.name.toLowerCase().includes(rawMachine.toLowerCase())
        );
      }

      // Match frequency
      const freq: PMFrequency = normalizeFreq(rawFreq);

      // Match technician
      const matchedTech = technicians.find(
        t => t.name.toLowerCase().includes(rawTech.toLowerCase()) || t.id === rawTech
      );

      // Match AMC contract
      const matchedAMC = amcContracts.find(
        a => a.contractNumber.toLowerCase() === rawAMC.toLowerCase() ||
             a.title.toLowerCase().includes(rawAMC.toLowerCase())
      );

      // Resolve segregation from explicit column -> code prefix -> AMC contract -> batchSegregation
      const derivedFromCode = getPMSegregation(rawCode, matchedAMC?.id);
      const resolvedSeg: PMSegregationGroup =
        parsePMSegregation(rawSeg) ||
        (derivedFromCode !== 'other' ? derivedFromCode : batchSegregation);

      const finalCode = rawCode || generateNextPMSegregatedCode(runningCodePool, resolvedSeg);
      runningCodePool.push({ code: finalCode });

      if (rawTitle || rawMachine) {
        parsedRows.push({
          id: 'row-' + Math.random().toString(36).substring(2, 9),
          segregation: resolvedSeg,
          scheduleCode: finalCode,
          title: rawTitle,
          equipmentId: matchedEq ? matchedEq.id : '',
          frequency: freq,
          technicianId: matchedTech ? matchedTech.id : defaultTechId,
          nextDueDate: rawDueDate && rawDueDate.match(/^\d{4}-\d{2}-\d{2}$/) ? rawDueDate : defaultDueDate,
          estimatedDurationHours: rawHours,
          amcContractId: matchedAMC ? matchedAMC.id : '',
          description: rawDesc,
          checklistText: DEFAULT_CHECKLIST,
        });
      }
    });

    if (parsedRows.length > 0) {
      setRows(prev => {
        const withoutEmpty = prev.filter(r => getRowStatus(r).status !== 'empty');
        return [...withoutEmpty, ...parsedRows];
      });
      setPastedRawText('');
      setShowPasteModal(false);
    } else {
      alert('Could not find valid rows to paste. Make sure each row has at least a Title or Machine Number.');
    }
  };

  // CSV Template Download
  const handleDownloadTemplate = () => {
    const sampleEqCode = equipment[0]?.code || 'EQ-PMP-001';
    const sampleTech = technicians[0]?.name || 'Alex Mercer';
    const headers = [
      'Segregation',
      'Schedule Number',
      'Title',
      'Machine Number',
      'Frequency',
      'Technician',
      'Next Due Date',
      'Hours',
      'AMC Contract',
      'Description'
    ];
    const sampleRows = [
      [
        'PM/A##',
        generateNextPMSegregatedCode(pmSchedules, 'amc', 0),
        'AMC Covered Preventive Service',
        sampleEqCode,
        'quarterly',
        sampleTech,
        defaultDueDate,
        '2',
        '',
        'Vendor AMC preventive service'
      ],
      [
        'PM/W01/',
        generateNextPMSegregatedCode(pmSchedules, 'w01', 0),
        'Laboratory Machine Calibration & Check',
        sampleEqCode,
        'monthly',
        sampleTech,
        defaultDueDate,
        '1.5',
        '',
        'Laboratory machines routine check'
      ],
      [
        'PM/W02/',
        generateNextPMSegregatedCode(pmSchedules, 'w02', 0),
        'Stores Machine Inspection & Lubrication',
        sampleEqCode,
        'monthly',
        sampleTech,
        defaultDueDate,
        '2',
        '',
        'Stores machine routine check'
      ]
    ];
    const csvContent = [headers.join(','), ...sampleRows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'PM_Schedules_Bulk_Template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // CSV / Text File Upload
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

  // Submit and create all schedules
  const handleCreateAll = () => {
    if (validRows.length === 0) {
      alert('Please fill in at least one valid PM schedule row (Routine Title and Machine selection are required).');
      return;
    }

    const codePool: { code?: string }[] = [...pmSchedules];
    const payload: Partial<PreventiveMaintenance>[] = validRows.map((row) => {
      const selectedEq = equipment.find(e => e.id === row.equipmentId);
      const selectedTech = technicians.find(t => t.id === row.technicianId);

      const parsedChecklist = row.checklistText
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      const finalCode = row.scheduleCode.trim() || generateNextPMSegregatedCode(codePool, row.segregation);
      codePool.push({ code: finalCode });

      return {
        code: finalCode,
        title: row.title.trim(),
        description: row.description.trim(),
        equipmentId: row.equipmentId,
        equipmentName: selectedEq?.name || 'Equipment Asset',
        equipmentIds: [row.equipmentId],
        equipmentNames: [selectedEq?.name || 'Equipment Asset'],
        frequency: row.frequency,
        assignedTechnicianId: row.technicianId || (technicians[0]?.id || ''),
        assignedTechnicianName: selectedTech?.name || technicians[0]?.name || 'Lead Tech',
        nextDueDate: row.nextDueDate,
        estimatedDurationHours: Number(row.estimatedDurationHours) || 2,
        amcContractId: row.amcContractId || undefined,
        checklistTemplate: parsedChecklist.length > 0 ? parsedChecklist : [
          'Safety isolation check',
          'Physical visual examination',
          'Lubrication & filter check',
          'Operational cycle test'
        ]
      };
    });

    const created = bulkCreatePMSchedules(payload);

    setSuccessMessage(`Successfully created ${created.length} Preventive Maintenance schedule(s)!`);
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-hidden">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-[98vw] 2xl:max-w-[1600px] h-[92vh] flex flex-col border border-slate-300 overflow-hidden font-sans">
        
        {/* ===================== EXCEL SPREADSHEET HEADER ===================== */}
        <div className="bg-emerald-800 text-white px-5 py-3 flex items-center justify-between border-b border-emerald-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-700/80 rounded-lg text-white shadow-inner flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-white flex items-center gap-2">
                  Excel Sheet — Bulk Preventive Maintenance Scheduling
                </h2>
                <span className="text-[10px] font-semibold uppercase bg-emerald-600/90 text-emerald-100 px-2 py-0.5 rounded tracking-wider border border-emerald-500/50">
                  Spreadsheet Entry Mode
                </span>
              </div>
              <p className="text-xs text-emerald-100/90 mt-0.5">
                Input multiple PM routines in a spreadsheet format with field headers, or paste directly from Microsoft Excel / Google Sheets.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-1.5 text-emerald-100 hover:text-white hover:bg-emerald-700/60 rounded-lg transition-colors"
              title="Close sheet"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ===================== EXCEL TOOLBAR & CONTROLS ===================== */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          {/* Row Management Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => addRows(1)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-emerald-600 hover:text-emerald-700 rounded-md font-semibold text-slate-700 shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>Add Row</span>
            </button>
            <button
              onClick={() => addRows(5)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-emerald-600 hover:text-emerald-700 rounded-md font-semibold text-slate-700 shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>Add 5 Rows</span>
            </button>

            <div className="h-5 w-px bg-slate-300 mx-1" />

            <button
              onClick={() => setShowPasteModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 rounded-md font-semibold shadow-2xs transition-colors"
              title="Paste tab-separated rows copied from Excel"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-emerald-700" />
              <span>Paste from Excel / CSV</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-slate-400 rounded-md font-medium text-slate-700 shadow-2xs transition-colors"
              title="Upload a CSV or text file"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>Upload CSV</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".csv,.txt"
              className="hidden"
            />

            <button
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-slate-400 rounded-md font-medium text-slate-700 shadow-2xs transition-colors"
              title="Download CSV template for bulk PM import"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Download CSV Template</span>
            </button>

            <div className="h-5 w-px bg-slate-300 mx-1" />

            <button
              onClick={clearEmptyRows}
              className="flex items-center gap-1 px-2.5 py-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-200 transition-colors font-medium"
              title="Remove rows that have no data"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Clean Blanks ({emptyRows.length})</span>
            </button>

            <button
              onClick={resetAllRows}
              className="flex items-center gap-1 px-2 py-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors"
              title="Clear all rows"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Batch Autofill Toolbar */}
          <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-md border border-slate-200 flex-wrap">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Quick Fill All:</span>

            <div className="flex items-center gap-1">
              <select
                value={batchSegregation}
                onChange={e => setBatchSegregation(e.target.value as PMSegregationGroup)}
                className="text-xs bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 focus:outline-none focus:border-emerald-600"
              >
                {PM_SEGREGATIONS.map(seg => (
                  <option key={seg.key} value={seg.key}>{seg.shortLabel}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={applyBatchSegregation}
                className="text-[11px] px-1.5 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-300 rounded font-semibold transition-colors"
                title="Apply segregation prefix and renumber filled rows (or all rows if empty)"
              >
                Apply Seg.
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200" />
            
            <div className="flex items-center gap-1">
              <select
                value={batchFreq}
                onChange={e => setBatchFreq(e.target.value as PMFrequency)}
                className="text-xs bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 focus:outline-none focus:border-emerald-600"
              >
                {FREQUENCY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={applyBatchFrequency}
                className="text-[11px] px-1.5 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-300 rounded font-semibold transition-colors"
                title="Apply frequency to all filled rows"
              >
                Apply Freq
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200" />

            <div className="flex items-center gap-1">
              <input
                type="date"
                value={batchDate}
                onChange={e => setBatchDate(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 focus:outline-none focus:border-emerald-600"
              />
              <button
                type="button"
                onClick={applyBatchDate}
                className="text-[11px] px-1.5 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-300 rounded font-semibold transition-colors"
                title="Apply due date to all filled rows"
              >
                Apply Date
              </button>
            </div>
          </div>
        </div>

        {/* ===================== FORMULA / STATUS BAR ===================== */}
        <div className="bg-slate-100/90 px-4 py-1.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
              fx: Bulk PM Entry Grid
            </span>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {validRows.length} ready to create
              </span>
              {invalidRows.length > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  {invalidRows.length} incomplete
                </span>
              )}
              <span className="text-slate-400">
                Total Rows: {rows.length} ({emptyRows.length} blank)
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 hidden md:block">
            Tip: Press <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px]">Tab</kbd> to move across cells. Machine number is required for each routine.
          </div>
        </div>

        {/* ===================== THE SPREADSHEET GRID ===================== */}
        <div className="flex-1 overflow-auto bg-slate-200/50">
          <table className="w-full border-collapse bg-white text-xs select-text">
            {/* Column Grouping */}
            <colgroup>
              <col style={{ width: '44px' }} /> {/* # Row */}
              <col style={{ width: '38px' }} /> {/* Status Icon */}
              <col style={{ width: '215px' }} /> {/* Segregation */}
              <col style={{ width: '150px' }} /> {/* Schedule Number */}
              <col style={{ width: '280px' }} /> {/* Routine Title */}
              <col style={{ width: '220px' }} /> {/* Machine Number */}
              <col style={{ width: '130px' }} /> {/* Frequency */}
              <col style={{ width: '150px' }} /> {/* Lead Tech */}
              <col style={{ width: '130px' }} /> {/* Next Due Date */}
              <col style={{ width: '80px' }} /> {/* Est Hours */}
              <col style={{ width: '160px' }} /> {/* AMC Contract */}
              <col style={{ width: '220px' }} /> {/* Description */}
              <col style={{ width: '100px' }} /> {/* Checklist */}
              <col style={{ width: '84px' }} /> {/* Actions */}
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
                <th className="py-0.5 text-center">M</th>
              </tr>

              {/* Row 2: Field Headers */}
              <tr className="bg-slate-50 text-slate-700 font-bold border-b-2 border-slate-300 text-left">
                <th className="p-2 border-r border-slate-300 text-center bg-slate-200/80 text-slate-600 font-mono text-[11px]">
                  #
                </th>
                <th className="p-2 border-r border-slate-300 text-center text-slate-500" title="Validation status">
                  Status
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span className="flex items-center gap-1">
                    Segregation <span className="text-rose-500">*</span>
                  </span>
                  <span className="block text-[10px] text-slate-500 font-mono font-normal">PM/A## · PM/W01/ · PM/W02/</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span className="flex items-center gap-1">
                    Schedule Number <span className="text-rose-500">*</span>
                  </span>
                  <span className="block text-[10px] text-emerald-700 font-mono font-normal">PM/A01 · PM/W01/001 · PM/W02/001</span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span className="flex items-center gap-1">
                    Routine Title <span className="text-rose-500">*</span>
                  </span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span className="flex items-center gap-1">
                    Machine Number <span className="text-rose-500">*</span>
                  </span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span className="flex items-center gap-1">
                    Frequency <span className="text-rose-500">*</span>
                  </span>
                </th>
                <th className="p-2 border-r border-slate-300">
                  Lead Technician
                </th>
                <th className="p-2 border-r border-slate-300">
                  <span className="flex items-center gap-1">
                    Next Due Date <span className="text-rose-500">*</span>
                  </span>
                </th>
                <th className="p-2 border-r border-slate-300 text-center">
                  Est. Hrs
                </th>
                <th className="p-2 border-r border-slate-300">
                  AMC Contract
                </th>
                <th className="p-2 border-r border-slate-300">
                  Scope / Description
                </th>
                <th className="p-2 border-r border-slate-300 text-center">
                  Checklist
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
                const isInvalid = status.status === 'invalid';
                const isEmpty = status.status === 'empty';

                const checklistStepsCount = row.checklistText
                  .split('\n')
                  .filter(s => s.trim().length > 0).length;

                return (
                  <tr
                    key={row.id}
                    className={`hover:bg-emerald-50/20 transition-colors ${
                      isValid ? 'bg-white' : isInvalid ? 'bg-amber-50/30' : 'bg-slate-50/40 text-slate-400'
                    }`}
                  >
                    {/* Row Index */}
                    <td className="p-1 border-r border-slate-200 text-center font-mono text-[11px] bg-slate-100 text-slate-500 select-none">
                      {index + 1}
                    </td>

                    {/* Status Indicator */}
                    <td className="p-1 border-r border-slate-200 text-center" title={status.message}>
                      {isValid ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                      ) : isInvalid ? (
                        <AlertCircle className="w-4 h-4 text-amber-500 inline" />
                      ) : (
                        <span className="inline-block w-2 h-2 rounded-full bg-slate-300" />
                      )}
                    </td>

                    {/* Segregation */}
                    <td className="p-1 border-r border-slate-200">
                      <select
                        value={row.segregation}
                        onChange={e => handleSegregationChange(row.id, e.target.value as PMSegregationGroup)}
                        className="w-full px-2 py-1.5 text-xs bg-transparent rounded border border-transparent hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-900 font-semibold"
                      >
                        {PM_SEGREGATIONS.map(seg => (
                          <option key={seg.key} value={seg.key}>
                            {seg.shortLabel}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Schedule Number (Editable, e.g. PM/A01, PM/W01/001, PM/W02/001) */}
                    <td className="p-1 border-r border-slate-200">
                      <input
                        type="text"
                        value={row.scheduleCode}
                        onChange={e => updateRow(row.id, 'scheduleCode', e.target.value)}
                        placeholder={PM_SEGREGATIONS.find(s => s.key === row.segregation)?.example || 'PM/W01/001'}
                        className={`w-full px-2 py-1.5 text-xs bg-transparent rounded border font-mono font-bold transition-colors focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 ${
                          isInvalid && !row.scheduleCode.trim()
                            ? 'border-amber-400 bg-amber-50/50 text-slate-900 placeholder:text-amber-400'
                            : 'border-transparent hover:border-slate-300 text-slate-900'
                        }`}
                      />
                    </td>

                    {/* Routine Title */}
                    <td className="p-1 border-r border-slate-200">
                      <input
                        type="text"
                        value={row.title}
                        onChange={e => updateRow(row.id, 'title', e.target.value)}
                        placeholder="e.g. Monthly Hydraulic Motor Inspection"
                        className={`w-full px-2 py-1.5 text-xs bg-transparent rounded border transition-colors focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 font-medium ${
                          isInvalid && !row.title.trim()
                            ? 'border-amber-400 bg-amber-50/50 text-slate-900 placeholder:text-amber-400'
                            : 'border-transparent hover:border-slate-300 text-slate-900'
                        }`}
                      />
                    </td>

                    {/* Machine Number / Equipment Dropdown */}
                    <td className="p-1 border-r border-slate-200">
                      <select
                        value={row.equipmentId}
                        onChange={e => updateRow(row.id, 'equipmentId', e.target.value)}
                        className={`w-full px-2 py-1.5 text-xs bg-transparent rounded border transition-colors focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 font-medium ${
                          isInvalid && !row.equipmentId
                            ? 'border-amber-400 bg-amber-50/50 text-slate-900'
                            : 'border-transparent hover:border-slate-300 text-slate-900'
                        }`}
                      >
                        <option value="">-- Select Machine No. --</option>
                        {equipment.map(eq => (
                          <option key={eq.id} value={eq.id}>
                            {eq.code} ({eq.name})
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Frequency */}
                    <td className="p-1 border-r border-slate-200">
                      <select
                        value={normalizeFreq(row.frequency)}
                        onChange={e => updateRow(row.id, 'frequency', e.target.value as PMFrequency)}
                        className="w-full px-2 py-1.5 text-xs bg-transparent rounded border border-transparent hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-900 font-semibold"
                      >
                        {FREQUENCY_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Lead Technician */}
                    <td className="p-1 border-r border-slate-200">
                      <select
                        value={row.technicianId}
                        onChange={e => updateRow(row.id, 'technicianId', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-transparent rounded border border-transparent hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-900"
                      >
                        {technicians.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.roleTitle})
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Next Due Date */}
                    <td className="p-1 border-r border-slate-200">
                      <input
                        type="date"
                        value={row.nextDueDate}
                        onChange={e => updateRow(row.id, 'nextDueDate', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-transparent rounded border border-transparent hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-900 font-mono"
                      />
                    </td>

                    {/* Estimated Hours */}
                    <td className="p-1 border-r border-slate-200">
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        max="100"
                        value={row.estimatedDurationHours}
                        onChange={e =>
                          updateRow(row.id, 'estimatedDurationHours', parseFloat(e.target.value) || 1)
                        }
                        className="w-full px-1.5 py-1.5 text-xs text-center bg-transparent rounded border border-transparent hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-900 font-mono"
                      />
                    </td>

                    {/* AMC Contract */}
                    <td className="p-1 border-r border-slate-200">
                      <select
                        value={row.amcContractId}
                        onChange={e => updateRow(row.id, 'amcContractId', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-transparent rounded border border-transparent hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-900"
                      >
                        <option value="">None (Internal)</option>
                        {amcContracts.map(amc => (
                          <option key={amc.id} value={amc.id}>
                            {amc.contractNumber} - {amc.vendorName}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Scope / Description */}
                    <td className="p-1 border-r border-slate-200">
                      <input
                        type="text"
                        value={row.description}
                        onChange={e => updateRow(row.id, 'description', e.target.value)}
                        placeholder="Safety notes, wear tolerances..."
                        className="w-full px-2 py-1.5 text-xs bg-transparent rounded border border-transparent hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-700"
                      />
                    </td>

                    {/* Checklist Steps */}
                    <td className="p-1 border-r border-slate-200 text-center">
                      <button
                        type="button"
                        onClick={() => setActiveChecklistRowId(row.id)}
                        className="px-2 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 rounded text-[11px] font-semibold text-slate-600 border border-slate-200 transition-colors inline-flex items-center gap-1"
                        title="Click to view or edit checklist steps"
                      >
                        <span>{checklistStepsCount} steps</span>
                      </button>
                    </td>

                    {/* Row Actions */}
                    <td className="p-1 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => duplicateRow(row.id)}
                          className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                          title="Duplicate row"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRow(row.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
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

        {/* ===================== BOTTOM FOOTER & SUBMIT BAR ===================== */}
        <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            {successMessage ? (
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs bg-emerald-100/80 px-3 py-1.5 rounded-lg border border-emerald-300 animate-fadeIn">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{successMessage}</span>
              </div>
            ) : (
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span className="font-semibold text-slate-700">
                  {validRows.length} valid schedule{validRows.length === 1 ? '' : 's'}
                </span>
                <span>•</span>
                <span>
                  {emptyRows.length} empty row{emptyRows.length === 1 ? '' : 's'} will be discarded automatically
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleCreateAll}
              disabled={validRows.length === 0}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold shadow-sm transition-all ${
                validRows.length > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Create All Schedules ({validRows.length})</span>
            </button>
          </div>
        </div>

        {/* ===================== MODAL: PASTE DATA FROM EXCEL ===================== */}
        {showPasteModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 backdrop-blur-2xs p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-5 border border-slate-200 animate-scaleIn">
              <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <ClipboardPaste className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Paste Rows from Microsoft Excel or Google Sheets
                  </h3>
                </div>
                <button
                  onClick={() => setShowPasteModal(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500 mb-3">
                In Excel, select your cells and press <kbd className="px-1 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[10px]">Ctrl+C</kbd>, then paste below. Expected columns:
                <br />
                <span className="font-semibold text-slate-700">
                  [Segregation (PM/A## / PM/W01/ / PM/W02/)] &nbsp;|&nbsp; [Schedule Number] &nbsp;|&nbsp; 1. Title &nbsp;|&nbsp; 2. Machine Number &nbsp;|&nbsp; 3. Frequency &nbsp;|&nbsp; 4. Technician &nbsp;|&nbsp; 5. Next Due Date &nbsp;|&nbsp; 6. Hours &nbsp;|&nbsp; 7. AMC Contract &nbsp;|&nbsp; 8. Description
                </span>
                <span className="block text-[11px] text-emerald-700 mt-1">
                  * If Schedule Number is omitted, it is generated automatically based on the Segregation (PM/A01, PM/W01/001, PM/W02/001).
                </span>
              </p>

              <textarea
                value={pastedRawText}
                onChange={e => setPastedRawText(e.target.value)}
                rows={8}
                placeholder="Paste tab-delimited or comma-delimited Excel rows here...&#10;e.g.&#10;PM/A##&#tPM/A01&#tAMC Pump Service&#tEQ-PMP-001&#tquarterly&#tAlex Mercer&#t2026-11-20&#t2&#10;PM/W01/&#t&#tLab Centrifuge Calibration&#tEQ-LAB-001&#tmonthly&#tAlex Mercer&#t2026-11-20&#t1.5&#10;PM/W02/&#t&#tStores Forklift Inspection&#tEQ-STR-001&#tmonthly&#tAlex Mercer&#t2026-11-20&#t2"
                className="w-full text-xs font-mono p-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 mb-4 bg-slate-50"
              />

              <div className="flex items-center justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowPasteModal(false)}
                  className="px-3.5 py-1.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyPaste}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Parse & Populate Rows</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================== MODAL: EDIT CHECKLIST STEPS ===================== */}
        {activeChecklistRowId && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 backdrop-blur-2xs p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-5 border border-slate-200">
              <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Edit Inspection Checklist Steps
                </h3>
                <button
                  onClick={() => setActiveChecklistRowId(null)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500 mb-2">
                Enter each inspection step on a new line. These steps will become the digital checklist for work orders dispatched from this schedule:
              </p>

              <textarea
                value={rows.find(r => r.id === activeChecklistRowId)?.checklistText || ''}
                onChange={e => updateRow(activeChecklistRowId, 'checklistText', e.target.value)}
                rows={6}
                className="w-full text-xs font-sans p-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 mb-4"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveChecklistRowId(null)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
