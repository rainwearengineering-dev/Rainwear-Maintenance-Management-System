import React, { useState, useEffect } from 'react';
import { X, UserPlus, Shield, Wrench, MapPin, Phone, Mail } from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';

interface CreateTechnicianModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateTechnicianModal: React.FC<CreateTechnicianModalProps> = ({ isOpen, onClose }) => {
  const { addTechnician } = useMaintenance();

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Senior Mechanical Specialist');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [primaryZone, setPrimaryZone] = useState('Mechanical Room B-1');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([
    'Mechanical Troubleshooting',
    'Hydraulics & Pneumatics'
  ]);
  const [newSkillText, setNewSkillText] = useState('');

  // Open fresh every time modal opens
  useEffect(() => {
    if (isOpen) {
      setName('');
      setRoleTitle('Senior Mechanical Specialist');
      setEmail('');
      setPhone('');
      setPrimaryZone('Mechanical Room B-1');
      setSelectedSkills([
        'Mechanical Troubleshooting',
        'Hydraulics & Pneumatics'
      ]);
      setNewSkillText('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const facilityZones = [
    'Mechanical Room B-1',
    'Precision Production Bay 2',
    'Logistics Terminal C',
    'Substation Yard Power House',
    'Central Maintenance Workshop',
    'Rooftop Plant Deck - West'
  ];

  const commonSkills = [
    'Mechanical Troubleshooting',
    'Hydraulics & Pneumatics',
    'High-Voltage Electrical',
    'PLC & Automation',
    'HVAC & Refrigeration',
    'Vibration Analysis',
    'Centrifugal Pumps & Seals',
    'Precision Alignment'
  ];

  const toggleSkill = (skill: string) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter(s => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const handleAddCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillText.trim()) return;
    if (!selectedSkills.includes(newSkillText.trim())) {
      setSelectedSkills([...selectedSkills, newSkillText.trim()]);
    }
    setNewSkillText('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addTechnician({
      name: name.trim(),
      roleTitle: roleTitle.trim() || 'Maintenance Specialist',
      email: email.trim() || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@facilitymaint.io`,
      phone: phone.trim() || '+1 (555) 019-2831',
      skills: selectedSkills.length > 0 ? selectedSkills : ['General Facility Maintenance'],
      status: 'on_duty',
      productivityScore: 100,
      tasksCompletedThisMonth: 0,
      totalHoursLogged: 0,
      location: {
        zone: primaryZone,
        lat: 37.7749,
        lng: -122.4194,
        lastUpdated: 'Just now',
        batteryLevel: 100,
      }
    });

    onClose();
    setName('');
    setEmail('');
    setPhone('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Register New Technician</h2>
              <p className="text-xs text-slate-400">Add maintenance engineer to team roster and GPS dispatch grid</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto text-xs space-y-4 flex-1">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Technician Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Alex Rivera, Marcus Vance, Elena Rostova"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Role / Title
              </label>
              <select
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Senior Mechanical Specialist">Senior Mechanical Specialist</option>
                <option value="Lead HVAC & Chiller Specialist">Lead HVAC & Chiller Specialist</option>
                <option value="Automation & Robotics Tech">Automation & Robotics Tech</option>
                <option value="Electrical Systems Engineer">Electrical Systems Engineer</option>
                <option value="Predictive Reliability Specialist">Predictive Reliability Specialist</option>
                <option value="General Plant Maintenance Tech">General Plant Maintenance Tech</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Primary Facility Zone
              </label>
              <select
                value={primaryZone}
                onChange={(e) => setPrimaryZone(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {facilityZones.map(zone => (
                  <option key={zone} value={zone}>{zone}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                <input
                  type="email"
                  placeholder="tech@facilitymaint.io"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Phone / Radio Channel
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                <input
                  type="text"
                  placeholder="+1 (555) 019-2831"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Skills Checklist */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Certifications & Specialized Skills
            </label>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
              {commonSkills.map(skill => {
                const checked = selectedSkills.includes(skill);
                return (
                  <button
                    type="button"
                    key={skill}
                    onClick={() => toggleSkill(skill)}
                    className={`text-left px-2 py-1.5 rounded border transition-colors flex items-center gap-1.5 text-[11px] ${
                      checked 
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-semibold' 
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[10px] ${
                      checked ? 'bg-emerald-600 text-white' : 'border border-slate-300'
                    }`}>
                      {checked && '✓'}
                    </span>
                    <span className="truncate">{skill}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Technician</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
