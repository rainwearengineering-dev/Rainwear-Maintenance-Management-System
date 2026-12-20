import React, { useState } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Download, 
  DollarSign, 
  Calendar,
  Layers,
  FileSpreadsheet
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  AreaChart, 
  Area 
} from 'recharts';
import { useMaintenance } from '../../context/MaintenanceContext';

export const KPIDashboard: React.FC = () => {
  const { kpis, workOrders, pmSchedules, equipment, amcContracts, spareParts } = useMaintenance();

  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [reportGenerated, setReportGenerated] = useState(false);

  // Data aggregations for charts
  const workOrderTypeData = [
    { name: 'Preventive', count: workOrders.filter(w => w.type === 'preventive').length, fill: '#10b981' },
    { name: 'Corrective', count: workOrders.filter(w => w.type === 'corrective').length, fill: '#3b82f6' },
    { name: 'Emergency', count: workOrders.filter(w => w.type === 'emergency').length, fill: '#ef4444' },
    { name: 'AMC Service', count: workOrders.filter(w => w.type === 'amc_service').length, fill: '#6366f1' },
    { name: 'Inspection', count: workOrders.filter(w => w.type === 'inspection').length, fill: '#f59e0b' }
  ];

  const monthlyUptimeTrend = [
    { month: 'Apr', uptime: 96.2, pmCompliance: 88, correctiveHours: 42, plannedHours: 110 },
    { month: 'May', uptime: 97.4, pmCompliance: 91, correctiveHours: 35, plannedHours: 125 },
    { month: 'Jun', uptime: 96.8, pmCompliance: 89, correctiveHours: 38, plannedHours: 118 },
    { month: 'Jul', uptime: 98.1, pmCompliance: 94, correctiveHours: 26, plannedHours: 130 },
    { month: 'Aug', uptime: 97.9, pmCompliance: 93, correctiveHours: 28, plannedHours: 128 },
    { month: 'Sep', uptime: 98.6, pmCompliance: 95.8, correctiveHours: 18, plannedHours: 142 }
  ];

  const totalPartsCost = workOrders.reduce((sum, wo) => sum + (wo.partsCost || 0), 0);
  const totalLaborCost = workOrders.reduce((sum, wo) => sum + (wo.laborCost || 0), 0);
  const totalAMCCost = amcContracts.reduce((sum, a) => sum + a.annualCost, 0);

  const costBreakdownData = [
    { name: 'Direct Labor', value: totalLaborCost, color: '#10b981' },
    { name: 'Spare Parts Consumed', value: totalPartsCost, color: '#3b82f6' },
    { name: 'AMC Vendor Contracts', value: Math.round(totalAMCCost / 12), color: '#6366f1' }
  ];

  const equipmentReliabilityData = equipment.map(eq => ({
    name: eq.code,
    mtbf: eq.mtbfHours,
    mttr: eq.mttrHours,
    uptime: eq.uptimePercentage
  }));

  const currentDate = new Date();
  const currentQuarterLabel = `Q${Math.floor(currentDate.getMonth() / 3) + 1} ${currentDate.getFullYear()}`;

  // CSV Exporter
  const handleExportCSV = () => {
    const headers = ['Work Order Code', 'Title', 'Equipment', 'Type', 'Priority', 'Status', 'Due Date', 'Labor Cost', 'Parts Cost', 'Total Cost'];
    const rows = workOrders.map(w => [
      w.code,
      `"${w.title.replace(/"/g, '""')}"`,
      `"${w.equipmentName}"`,
      w.type,
      w.priority,
      w.status,
      w.scheduledDueDate,
      w.laborCost,
      w.partsCost,
      w.totalCost
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const todayIso = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `Maintenance_KPI_Report_${todayIso}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setReportGenerated(true);
    setTimeout(() => setReportGenerated(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-emerald-600" />
            Maintenance KPI Analytics & Executive Reporting
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time telemetry on asset availability, MTBF, MTTR, PM compliance, and work order cost trajectories.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Period selector */}
          <div className="bg-white border border-slate-200 rounded-lg p-0.5 flex text-xs font-semibold">
            <button
              onClick={() => setPeriod('month')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                period === 'month' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setPeriod('quarter')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                period === 'quarter' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {currentQuarterLabel}
            </button>
            <button
              onClick={() => setPeriod('year')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                period === 'year' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              YTD
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export KPI Data (.CSV)</span>
          </button>
        </div>
      </div>

      {reportGenerated && (
        <div className="bg-emerald-50 border border-emerald-300 p-3 rounded-lg text-xs text-emerald-900 flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Detailed maintenance performance metrics exported successfully!</span>
        </div>
      )}

      {/* KPI Cards Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* MTTR */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">MTTR (Mean Time to Repair)</span>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 font-bold">
              Target &lt; 3.0h
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">{kpis.mttrHours}</span>
            <span className="text-xs text-slate-500 font-medium">hours</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>-14% repair duration vs prior quarter</span>
          </div>
        </div>

        {/* MTBF */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">MTBF (Mean Time Between Failures)</span>
            <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-bold">
              Target &gt; 500h
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">{kpis.mtbfHours}</span>
            <span className="text-xs text-slate-500 font-medium">operating hours</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>+38 hrs asset runtime between faults</span>
          </div>
        </div>

        {/* PM Compliance */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">PM Compliance Rate</span>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 font-bold">
              Target &gt; 90%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-700">{kpis.firstTimeFixRate}%</span>
            <span className="text-xs text-slate-500 font-medium">first-time fix</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {pmSchedules.length} recurring schedules active
          </div>
        </div>

        {/* Planned Maintenance Percentage */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Planned vs Reactive (PMP)</span>
            <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200 font-bold">
              World Class &gt; 80%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-indigo-900">{kpis.pmpPercent}%</span>
            <span className="text-xs text-slate-500 font-medium">proactive ratio</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Minimizes unexpected line shutdowns
          </div>
        </div>
      </div>

      {/* Primary Chart Row: Uptime Trend & WO Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trend Area Chart */}
        <div className="lg:col-span-8 bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-sm text-slate-900">Plant Overall Asset Availability & PM Compliance</h2>
              <p className="text-xs text-slate-500">6-Month historical reliability performance</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-slate-600">Uptime %</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-indigo-500" />
                <span className="text-slate-600">PM Compliance %</span>
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyUptimeTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorUptime" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="colorPM" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis domain={[80, 100]} stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="uptime" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorUptime)" name="Asset Uptime %" />
                <Area type="monotone" dataKey="pmCompliance" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorPM)" name="PM Compliance %" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Work Order Classification Donut */}
        <div className="lg:col-span-4 bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-sm text-slate-900">Work Orders by Maintenance Type</h2>
            <p className="text-xs text-slate-500">Distribution of logged work volume</p>

            <div className="h-48 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={workOrderTypeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {workOrderTypeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            {workOrderTypeData.map(item => (
              <div key={item.name} className="flex items-center justify-between text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.fill }} />
                  <span>{item.name}</span>
                </span>
                <span className="font-bold text-slate-900">{item.count} Orders</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Row: Equipment Reliability Breakdown & Expenditure */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Equipment MTBF vs MTTR Bar Chart */}
        <div className="lg:col-span-7 bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
          <h2 className="font-bold text-sm text-slate-900 mb-1">Equipment Criticality & MTBF Hours</h2>
          <p className="text-xs text-slate-500 mb-4">Higher MTBF hours denote superior mechanical reliability</p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={equipmentReliabilityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="mtbf" fill="#10b981" name="MTBF (Hours)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expenditure Breakdown */}
        <div className="lg:col-span-5 bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-sm text-slate-900">Maintenance Expenditure Breakdown</h2>
            <p className="text-xs text-slate-500 mb-4">Direct Labor, Warehouse Spare Parts, & AMC Contracts</p>

            <div className="space-y-3">
              {costBreakdownData.map(cost => {
                const total = costBreakdownData.reduce((s, c) => s + c.value, 0);
                const pct = total > 0 ? Math.round((cost.value / total) * 100) : 0;

                return (
                  <div key={cost.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">{cost.name}</span>
                      <span className="font-bold text-slate-900">
                        ${cost.value.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div 
                        className="h-2 rounded-full" 
                        style={{ width: `${pct}%`, backgroundColor: cost.color }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 mt-4 text-xs">
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-700">Combined Maintenance Budget Utilized:</span>
              <span className="text-base font-bold text-emerald-700">
                ${costBreakdownData.reduce((s, c) => s + c.value, 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
