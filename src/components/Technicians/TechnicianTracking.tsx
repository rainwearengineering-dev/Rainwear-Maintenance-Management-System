import React, { useState } from 'react';
import { 
  Users, 
  MapPin, 
  Radio, 
  Battery, 
  Award, 
  Clock, 
  CheckCircle2, 
  Wrench, 
  Phone, 
  Mail, 
  Compass, 
  RefreshCw, 
  Layers,
  Plus,
  UserPlus
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { Technician } from '../../types';
import { CreateTechnicianModal } from './CreateTechnicianModal';

export const TechnicianTracking: React.FC = () => {
  const { 
    technicians, 
    updateTechnicianStatus, 
    updateTechnicianLocation,
    addNotification 
  } = useMaintenance();

  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createTechKey, setCreateTechKey] = useState(0);

  const selectedTech = (selectedTechId ? technicians.find(t => t.id === selectedTechId) : null) || technicians[0] || null;

  const facilityZones = [
    { id: 'zone-1', name: 'Mechanical Room B-1', desc: 'Chillers, Pumps, Water Treatment', x: 22, y: 35 },
    { id: 'zone-2', name: 'Precision Production Bay 2', desc: 'CNC Milling Centers, Lathes, Automation', x: 55, y: 28 },
    { id: 'zone-3', name: 'Logistics Terminal C', desc: 'Conveyor Sorter System, Dock Levelers', x: 78, y: 65 },
    { id: 'zone-4', name: 'Substation Yard Power House', desc: 'Standby Generators, Switchgear, ATS', x: 30, y: 75 },
    { id: 'zone-5', name: 'Central Maintenance Workshop', desc: 'Tool Crib, Calibration Bench, Spare Storage', x: 50, y: 55 },
    { id: 'zone-6', name: 'Rooftop Plant Deck - West', desc: 'AHUs, Exhaust Fans, Cooling Towers', x: 80, y: 25 }
  ];

  const handleUpdateZone = (techId: string, zoneName: string) => {
    updateTechnicianLocation(techId, zoneName);
    const tech = technicians.find(t => t.id === techId);
    addNotification(
      'Field Technician Location Check-in',
      `${tech?.name || 'Technician'} checked in at ${zoneName}.`,
      'info',
      'technicians'
    );
  };

  const handleUseBrowserGPS = (techId?: string) => {
    if (!techId) return;
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          updateTechnicianLocation(techId, 'Current GPS Coordinates', pos.coords.latitude, pos.coords.longitude);
          addNotification(
            'GPS Location Synchronized',
            `Accurate satellite fix acquired: Lat ${pos.coords.latitude.toFixed(4)}, Lng ${pos.coords.longitude.toFixed(4)}`,
            'info',
            'technicians'
          );
        },
        () => {
          // Fallback
          handleUpdateZone(techId, 'Precision Production Bay 2');
        }
      );
    } else {
      handleUpdateZone(techId, 'Mechanical Room B-1');
    }
  };

  const statusStyle: Record<Technician['status'], { label: string; badge: string; dot: string }> = {
    in_field: { label: 'In Field / Active Task', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold', dot: 'bg-emerald-500 animate-ping' },
    on_duty: { label: 'On Duty / Available', badge: 'bg-blue-100 text-blue-800 border-blue-300 font-semibold', dot: 'bg-blue-500' },
    on_break: { label: 'On Break', badge: 'bg-amber-100 text-amber-800 border-amber-300', dot: 'bg-amber-500' },
    offline: { label: 'Offline / Shift Ended', badge: 'bg-slate-100 text-slate-700 border-slate-300', dot: 'bg-slate-400' }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-emerald-600" />
            Technician Productivity & Field GPS Tracking
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor real-time technician field telemetry, campus zone presence, productivity KPIs, and active work orders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedTech && (
            <button
              onClick={() => handleUseBrowserGPS(selectedTech.id)}
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ping GPS Satellites</span>
            </button>
          )}

          <button
            id="btn-create-technician"
            onClick={() => {
              setCreateTechKey(k => k + 1);
              setIsCreateModalOpen(true);
            }}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Technician</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Facility Plant Campus Map */}
        <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-emerald-600" />
              <h2 className="font-bold text-sm text-slate-900">Facility Campus Field Map</h2>
            </div>
            <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Beacon Telemetry
            </span>
          </div>

          {/* Map Canvas Graphic */}
          <div className="relative bg-slate-900 p-6 min-h-[360px] flex items-center justify-center overflow-hidden">
            {/* Grid Lines */}
            <div 
              className="absolute inset-0 opacity-15"
              style={{
                backgroundImage: 'radial-gradient(#10b981 1px, transparent 1px)',
                backgroundSize: '24px 24px'
              }}
            />

            {/* Campus Outline Graphic */}
            <div className="relative w-full h-[320px] border border-slate-700/60 rounded-xl bg-slate-950/60 p-4">
              {/* Plant Zones */}
              {facilityZones.map((zone) => {
                const techsInZone = technicians.filter(t => t.location?.zone === zone.name);

                return (
                  <div
                    key={zone.id}
                    onClick={() => {
                      if (selectedTech) {
                        handleUpdateZone(selectedTech.id, zone.name);
                      }
                    }}
                    style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 group ${selectedTech ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    {/* Zone Node Container */}
                    <div className="relative flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                        techsInZone.length > 0 
                          ? 'border-emerald-400 bg-emerald-950 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.5)]' 
                          : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-500'
                      }`}>
                        <MapPin className="w-4 h-4" />
                      </div>

                      {/* Zone Tag */}
                      <div className="mt-1 bg-slate-900/90 border border-slate-700 px-2 py-0.5 rounded text-[10px] text-slate-200 whitespace-nowrap shadow-sm group-hover:border-emerald-500">
                        {zone.name}
                      </div>

                      {/* Technicians Present in Zone Badges */}
                      {techsInZone.length > 0 && (
                        <div className="mt-1 flex flex-col items-center gap-0.5">
                          {techsInZone.map(t => (
                            <span 
                              key={t.id} 
                              className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950 shadow-xs"
                            >
                              {t.name.split(' ')[0]} ({t.location?.batteryLevel || 100}%)
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Zone Dispatch Bar */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-600 font-semibold">
              {selectedTech ? `Check in ${selectedTech.name} to zone:` : 'Zone quick dispatch:'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {facilityZones.slice(0, 4).map(z => (
                <button
                  key={z.id}
                  disabled={!selectedTech}
                  onClick={() => selectedTech && handleUpdateZone(selectedTech.id, z.name)}
                  className="px-2 py-1 bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-200 rounded text-[11px] text-slate-700 font-medium transition-colors"
                >
                  {z.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Technician Productivity Leaderboard & Profile */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-600" />
                Productivity & Efficiency Leaderboard
              </h3>
              <span className="text-[11px] text-slate-400">Current Shift</span>
            </div>

            {technicians.length === 0 ? (
              <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-lg space-y-3">
                <Users className="w-10 h-10 text-slate-300 mx-auto" />
                <div>
                  <h4 className="font-semibold text-xs text-slate-800">No Technicians in Roster</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Register maintenance crew members to assign work orders and track GPS campus locations.
                  </p>
                </div>
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold shadow-xs transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register First Technician</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {technicians.map((tech) => {
                  const isSelected = selectedTech?.id === tech.id;
                  const statusInfo = statusStyle[tech.status] || statusStyle.on_duty;

                  return (
                    <div
                      key={tech.id}
                      onClick={() => setSelectedTechId(tech.id)}
                      className={`p-3 rounded-lg border transition-all cursor-pointer ${
                        isSelected 
                          ? 'border-emerald-500 bg-emerald-50/40 shadow-xs' 
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-xs text-slate-900">{tech.name}</h4>
                            <span className={`text-[10px] px-1.5 py-0.2 rounded-full border ${statusInfo.badge}`}>
                              {tech.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">{tech.roleTitle}</p>
                        </div>

                        {/* Productivity score pill */}
                        <div className="text-right">
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            {tech.productivityScore}% Score
                          </span>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                        <div>
                          <span className="text-slate-400 text-[10px] block">Completed</span>
                          <strong>{tech.tasksCompletedThisMonth} Jobs</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] block">Hours</span>
                          <strong>{tech.totalHoursLogged} hrs</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] block">Zone</span>
                          <strong className="truncate block text-slate-800">
                            {tech.location?.zone ? tech.location.zone.split(' ')[0] : 'Workshop'}
                          </strong>
                        </div>
                      </div>

                      {tech.currentWorkOrderCode && (
                        <div className="mt-2 text-[10px] bg-slate-100 p-1.5 rounded text-slate-700 flex items-center gap-1 truncate">
                          <Wrench className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="font-bold">{tech.currentWorkOrderCode}:</span>
                          <span className="truncate">{tech.currentWorkOrderTitle}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Technician Detail Card */}
          {selectedTech && (
            <div className="bg-slate-900 text-white rounded-lg p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400">Selected Profile</span>
                  <h4 className="font-bold text-base text-white">{selectedTech.name}</h4>
                  <p className="text-xs text-slate-400">{selectedTech.roleTitle}</p>
                </div>

                {/* Status Selector */}
                <select
                  value={selectedTech.status}
                  onChange={(e) => updateTechnicianStatus(selectedTech.id, e.target.value as any)}
                  className="bg-slate-800 text-white text-xs border border-slate-700 rounded px-2 py-1"
                >
                  <option value="in_field">In Field</option>
                  <option value="on_duty">On Duty</option>
                  <option value="on_break">On Break</option>
                  <option value="offline">Offline</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-800/80 p-2 rounded border border-slate-700/80">
                  <span className="text-[10px] text-slate-400 block">Current Location</span>
                  <span className="font-medium text-slate-200">{selectedTech.location?.zone || 'Unassigned'}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Updated: {selectedTech.location?.lastUpdated || 'Just now'}</span>
                </div>

                <div className="bg-slate-800/80 p-2 rounded border border-slate-700/80">
                  <span className="text-[10px] text-slate-400 block">Mobile Field Device</span>
                  <span className="font-medium text-slate-200 flex items-center gap-1">
                    <Battery className="w-3 h-3 text-emerald-400" />
                    {selectedTech.location?.batteryLevel || 100}% Battery
                  </span>
                  <span className="text-[10px] text-emerald-400 block mt-0.5">GPS Linked</span>
                </div>
              </div>

              {/* Skills */}
              {selectedTech.skills && selectedTech.skills.length > 0 && (
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">Certifications & Skills</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedTech.skills.map((skill, i) => (
                      <span key={i} className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <CreateTechnicianModal 
        key={`create-tech-${createTechKey}`}
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
      />
    </div>
  );
};
