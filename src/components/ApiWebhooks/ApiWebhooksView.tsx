import React, { useState } from 'react';
import { 
  Code2, 
  Send, 
  CheckCircle2, 
  Copy, 
  Key, 
  Bell, 
  Cpu, 
  ExternalLink,
  ShieldAlert,
  Zap
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';

export const ApiWebhooksView: React.FC = () => {
  const { addNotification, createWorkOrder, equipment, pmSchedules } = useMaintenance();

  const [copiedKey, setCopiedKey] = useState(false);
  const [testPayloadStatus, setTestPayloadStatus] = useState<string | null>(null);
  const [selectedSensorEvent, setSelectedSensorEvent] = useState('high_vibration');

  const apiKey = 'cmms_live_sec_9948a7b182c04ef882';

  const handleCopy = () => {
    navigator.clipboard.writeText(apiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2500);
  };

  const handleSimulateIoTTrigger = () => {
    setTestPayloadStatus('Processing IoT Sensor Telemetry...');

    setTimeout(() => {
      // Simulate incoming vibration / thermal anomaly on equipment
      const eq = equipment[0] || { 
        id: 'eq-iot-auto', 
        name: 'Facility Production Machinery', 
        code: 'EQ-IOT-101', 
        location: 'Plant Floor' 
      };
      addNotification(
        'IoT Telemetry Alert: Anomaly Detected',
        `Critical vibration spike (9.4 mm/s RMS) detected on ${eq.name}. Automated emergency work order drafted.`,
        'urgent',
        'workorders'
      );

      createWorkOrder({
        title: `Automated SCADA Alarm: Spindle Bearing High Vibration on ${eq.code}`,
        description: 'Automated breakdown work order initiated via IoT Telemetry webhook sensor #VIB-CNC-04. Vibration amplitude exceeded safety threshold.',
        equipmentId: eq.id,
        equipmentName: eq.name,
        equipmentLocation: eq.location,
        priority: 'critical',
        type: 'emergency',
        status: 'scheduled',
        assignedTechnicianIds: [],
        assignedTechnicianNames: ['Automated Dispatch'],
        scheduledStartDate: new Date().toISOString().split('T')[0],
        scheduledDueDate: new Date().toISOString().split('T')[0],
        estimatedHours: 2,
        hourlyRate: 75,
        checklist: [
          { id: 'ck-iot-1', title: 'Verify accelerometer telemetry stream', completed: true },
          { id: 'ck-iot-2', title: 'Conduct strobe analysis on spindle coupling', completed: false },
          { id: 'ck-iot-3', title: 'Replace damaged bearings if acoustic emission confirms spalling', completed: false }
        ]
      });

      setTestPayloadStatus('Success (201 Created): Emergency Work Order Generated and Pushed to Field Technicians!');
      setTimeout(() => setTestPayloadStatus(null), 5000);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Code2 className="w-6 h-6 text-emerald-600" />
          API, SCADA Telemetry & Webhook Integrations
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ingest vibration, temperature, and runtime hour telemetry from industrial IoT gateways to auto-trigger maintenance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Webhook Simulator & Key */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-600" />
              REST API Authentication Credentials
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Production Bearer API Key</label>
              <div className="flex gap-2">
                <input
                  type="password"
                  readOnly
                  value={apiKey}
                  className="w-full font-mono text-xs p-2 bg-slate-50 border border-slate-300 rounded text-slate-800"
                />
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold flex items-center gap-1 shrink-0"
                >
                  {copiedKey ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 text-xs space-y-1 text-slate-600">
              <p><strong>Endpoint:</strong> <code className="font-mono text-slate-900">POST /api/v1/telemetry/alarms</code></p>
              <p><strong>Rate Limit:</strong> 500 requests / minute per plant gateway</p>
            </div>
          </div>

          {/* Interactive Trigger Simulator */}
          <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                Simulate Inbound IoT Machine Alarm
              </h2>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                Webhook Active
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Trigger a real-time event that dispatches notifications to technicians and auto-creates an emergency work order.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Trigger Event Type</label>
              <select
                value={selectedSensorEvent}
                onChange={(e) => setSelectedSensorEvent(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded text-xs bg-white text-slate-800"
              >
                <option value="high_vibration">Vibration Exceedance (ISO 10816 Class IV Warning)</option>
                <option value="overheating">Thermal Overheat Alarm (Motor winding &gt; 95°C)</option>
                <option value="pressure_drop">Filter Differential Pressure Drop (&gt; 25 PSI)</option>
              </select>
            </div>

            <button
              onClick={handleSimulateIoTTrigger}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold text-xs shadow-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-3.5 h-3.5" /> Dispatch Test Sensor Alarm Event
            </button>

            {testPayloadStatus && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded text-xs text-emerald-900 font-medium animate-in fade-in">
                {testPayloadStatus}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Code Snippet */}
        <div className="lg:col-span-6 bg-slate-950 text-slate-200 rounded-lg p-5 border border-slate-800 font-mono text-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-emerald-400 font-bold">Webhook JSON Ingestion Schema</span>
            <span className="text-[11px] text-slate-400">cURL Example</span>
          </div>

          <pre className="text-slate-300 overflow-x-auto text-[11px] leading-relaxed p-2 bg-slate-900 rounded">
{`curl -X POST https://cmms.facilitymaint.io/api/v1/telemetry/alarms \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "equipment_code": "CNC-HAAS-VF4",
    "timestamp": "${new Date().toISOString()}",
    "sensor_type": "accelerometer",
    "reading_value": 9.4,
    "unit": "mm/s RMS",
    "threshold_limit": 4.5,
    "auto_dispatch_work_order": true,
    "priority": "critical"
  }'`}
          </pre>

          <div className="space-y-1.5 text-[11px] text-slate-400 pt-2 border-t border-slate-800">
            <p><strong>Response (HTTP 201 Created):</strong></p>
            <pre className="bg-slate-900 p-2 rounded text-emerald-400">
{`{
  "status": "success",
  "work_order_code": "WO-2026-004",
  "dispatched_crew": ["Marcus Vance"],
  "notification_broadcast": true
}`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
