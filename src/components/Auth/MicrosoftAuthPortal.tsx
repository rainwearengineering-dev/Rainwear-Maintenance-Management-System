import React, { useState } from 'react';
import { 
  Cloud, 
  ShieldCheck, 
  Lock, 
  User, 
  Mail, 
  Building, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Loader2,
  Users,
  Wrench,
  Inbox,
  Boxes,
  BarChart3,
  Check,
  Sparkles
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';
import { UserRole } from '../../types';
import { MicrosoftLogo } from './MicrosoftLoginModal';

export const MicrosoftAuthPortal: React.FC = () => {
  const { loginWithMicrosoft, loginWithMicrosoftAccount } = useMaintenance();

  const [authMode, setAuthMode] = useState<'sso' | 'direct'>('sso');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('manager');
  const [department, setDepartment] = useState('Plant Maintenance Operations');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const roleMeta: Record<UserRole, { title: string; badge: string; desc: string; icon: React.ElementType }> = {
    admin: { 
      title: 'System Administrator', 
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold', 
      desc: 'Master administrative access: root authority, user access control & system configuration.',
      icon: ShieldCheck 
    },
    manager: { 
      title: 'Maintenance Manager', 
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-300', 
      desc: 'Full administrative access: create/edit/delete work orders, approve requests, dispatch crew & view KPIs.',
      icon: Wrench 
    },
    technician: { 
      title: 'Field Technician', 
      badge: 'bg-blue-100 text-blue-800 border-blue-300', 
      desc: 'Execution access: execute assigned work orders, checklist progress, record labor & request spare parts.',
      icon: Users 
    },
    operator: { 
      title: 'Facility Operator', 
      badge: 'bg-amber-100 text-amber-800 border-amber-300', 
      desc: 'Notification access: submit machinery breakdown reports, maintenance requests & track repair status.',
      icon: Inbox 
    },
    storekeeper: { 
      title: 'Inventory Storekeeper', 
      badge: 'bg-purple-100 text-purple-800 border-purple-300', 
      desc: 'Logistics access: manage spare parts inventory, bin storage locations, unit costs & stock restocks.',
      icon: Boxes 
    },
    auditor: { 
      title: 'Management Auditor', 
      badge: 'bg-slate-100 text-slate-800 border-slate-300', 
      desc: 'Compliance access: read-only visibility into historical logs, maintenance audits & uptime KPI reports.',
      icon: BarChart3 
    }
  };

  const predefinedPersonas = [
    {
      name: 'Marcus Vance',
      email: 'm.vance@plantops.microsoft.com',
      role: 'manager' as UserRole,
      title: 'Maintenance Manager',
      dept: 'Maintenance Operations',
      summary: 'Full administrative authority, approvals & technician dispatch'
    },
    {
      name: 'Elena Rostova',
      email: 'e.rostova@plantops.microsoft.com',
      role: 'technician' as UserRole,
      title: 'Lead Field Technician',
      dept: 'Mechanical Maintenance',
      summary: 'Field execution, interactive checklists & labor logging'
    },
    {
      name: 'Carlos Diaz',
      email: 'c.diaz@plantops.microsoft.com',
      role: 'operator' as UserRole,
      title: 'Facility Operator',
      dept: 'Packaging Line 1',
      summary: 'Equipment breakdown reporting & request tracking'
    },
    {
      name: 'Mei Lin',
      email: 'm.lin@plantops.microsoft.com',
      role: 'storekeeper' as UserRole,
      title: 'Inventory Storekeeper',
      dept: 'Central Spare Parts Crib',
      summary: 'Parts inventory, replenishment & bin allocation'
    },
    {
      name: 'David Miller',
      email: 'd.miller@plantops.microsoft.com',
      role: 'auditor' as UserRole,
      title: 'Compliance Auditor',
      dept: 'Quality & Reliability Assurance',
      summary: 'Read-only compliance verification & KPI audits'
    }
  ];

  const handleSSOLogin = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await loginWithMicrosoft(selectedRole);
    } catch (err: any) {
      console.warn('Microsoft SSO popup failed:', err);
      const errCode = err?.code || '';
      if (errCode === 'auth/operation-not-allowed' || errCode === 'auth/configuration-not-found') {
        setErrorMessage(
          'Firebase Microsoft OAuth Provider is not yet registered in Azure AD. Use the Direct Microsoft Sign-In below or 1-Click Personas to log in instantly!'
        );
        setAuthMode('direct');
      } else if (errCode === 'auth/popup-closed-by-user') {
        setErrorMessage('Sign-in popup was cancelled. Please try again or select a Microsoft profile below.');
      } else {
        setErrorMessage(err?.message || 'Failed to authenticate with Microsoft.');
        setAuthMode('direct');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMessage('Please enter your Microsoft account email address.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await loginWithMicrosoftAccount(
        email.trim(),
        displayName.trim() || email.split('@')[0],
        selectedRole,
        department.trim() || 'Plant Maintenance Operations'
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to authenticate. Please check connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (p: typeof predefinedPersonas[0]) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await loginWithMicrosoftAccount(p.email, p.name, p.role, p.dept);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to sign in.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-md">
            <MicrosoftLogo className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight leading-tight">
              Maintenance Management System
            </h1>
            <p className="text-[11px] text-slate-400">
              Enterprise Plant Operations & CMMS
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs bg-emerald-950/70 border border-emerald-800 text-emerald-300 px-3 py-1.5 rounded-full">
          <Cloud className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Centralized Database: Live Multi-User Sync</span>
        </div>
      </header>

      {/* Main Login Canvas */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 flex flex-col lg:flex-row items-center justify-center gap-10">
        {/* Left Side: System Description & RBAC Overview */}
        <div className="flex-1 max-w-lg space-y-6 text-left">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-800/80 text-blue-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>Microsoft Authentication & Role-Based Access Control</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
              Sign In to Authenticate Your Identity & Access Level
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              Every user accesses the <strong className="text-white">same centralized database</strong>. Signing in defines who you are, assigns your operational role, and enforces your permissions across work orders, requests, equipment, and inventory.
            </p>
          </div>

          {/* Role Access Matrix Cards */}
          <div className="space-y-2 pt-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Configured Access Roles:
            </span>
            <div className="grid grid-cols-1 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-bold text-white">Maintenance Manager</span>
                  <span className="text-[11px] text-slate-400">Full administrative, approval & dispatch authority</span>
                </div>
                <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded font-mono">
                  ALL ACCESS
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="font-bold text-white">Field Technician</span>
                  <span className="text-[11px] text-slate-400">Job execution, interactive checklists & hours logged</span>
                </div>
                <span className="text-[10px] bg-blue-950 text-blue-400 border border-blue-800 px-2 py-0.5 rounded font-mono">
                  EXECUTION
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="font-bold text-white">Facility Operator</span>
                  <span className="text-[11px] text-slate-400">Submit breakdown reports & track triage status</span>
                </div>
                <span className="text-[10px] bg-amber-950 text-amber-400 border border-amber-800 px-2 py-0.5 rounded font-mono">
                  REQUESTS
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-purple-500" />
                  <span className="font-bold text-white">Inventory Storekeeper</span>
                  <span className="text-[11px] text-slate-400">Manage spare parts stock, replenishment & bin logs</span>
                </div>
                <span className="text-[10px] bg-purple-950 text-purple-400 border border-purple-800 px-2 py-0.5 rounded font-mono">
                  INVENTORY
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Sign-In Box */}
        <div className="w-full max-w-md bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
          {/* Card Top Banner */}
          <div className="bg-slate-900 p-6 text-white border-b border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-md">
                  <MicrosoftLogo className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Microsoft Sign-In</h3>
                  <p className="text-xs text-slate-300">Identity & Access Management</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-950/80 border border-emerald-800/80 px-2.5 py-1 rounded-full">
                <Cloud className="w-3 h-3" />
                <span>Centralized DB</span>
              </div>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-semibold">
            <button
              type="button"
              onClick={() => { setAuthMode('sso'); setErrorMessage(null); }}
              className={`flex-1 py-3 px-4 text-center border-b-2 transition-colors cursor-pointer ${
                authMode === 'sso'
                  ? 'border-blue-600 text-blue-700 bg-white font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Microsoft SSO
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('direct'); setErrorMessage(null); }}
              className={`flex-1 py-3 px-4 text-center border-b-2 transition-colors cursor-pointer ${
                authMode === 'direct'
                  ? 'border-blue-600 text-blue-700 bg-white font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Work / School Account
            </button>
          </div>

          <div className="p-6 space-y-4">
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{errorMessage}</div>
              </div>
            )}

            {authMode === 'sso' ? (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sign in with your organization's Microsoft 365, Azure Active Directory, or Outlook credentials.
                </p>

                {/* Pre-select intended role */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select Your Operational Role:
                  </label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="manager">Maintenance Manager (Full Access)</option>
                    <option value="technician">Field Technician (Execution Access)</option>
                    <option value="operator">Facility Operator (Request Reporting)</option>
                    <option value="storekeeper">Inventory Storekeeper (Spare Parts)</option>
                    <option value="auditor">Management Auditor (Read-Only Compliance)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSSOLogin}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-slate-900 hover:bg-black text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all border border-slate-700 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin text-white" />
                  ) : (
                    <>
                      <MicrosoftLogo className="w-5 h-5" />
                      <span>Sign In with Microsoft</span>
                    </>
                  )}
                </button>

                <div className="text-center pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setAuthMode('direct')}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium hover:underline cursor-pointer"
                  >
                    Enter Microsoft email & details directly →
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDirectLogin} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Microsoft Account Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. j.doe@company.onmicrosoft.com"
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Role
                    </label>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                      className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white font-medium focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="manager">Manager</option>
                      <option value="technician">Technician</option>
                      <option value="operator">Operator</option>
                      <option value="storekeeper">Storekeeper</option>
                      <option value="auditor">Auditor</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Operations"
                      className="w-full p-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50 mt-2"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <>
                      <MicrosoftLogo className="w-4 h-4" />
                      <span>Authenticate & Enter System</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* 1-Click Predefined Personas for Instant Testing */}
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Or Quick Sign-In as Microsoft Persona:
                </span>
                <span className="text-[10px] text-blue-600 font-semibold">1-Click Access</span>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {predefinedPersonas.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleQuickLogin(p)}
                    className="w-full text-left p-2 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all flex items-center justify-between gap-2 cursor-pointer group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-900 group-hover:text-blue-700 truncate">
                          {p.name}
                        </span>
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold border ${roleMeta[p.role].badge}`}>
                          {roleMeta[p.role].title}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">{p.email}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 px-6 py-4 text-center text-xs text-slate-500">
        Maintenance Management System • Centralized Firestore Database • Microsoft Identity & Access Management
      </footer>
    </div>
  );
};
