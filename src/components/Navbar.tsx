import React, { useState } from 'react';
import { 
  Wrench, 
  Bell, 
  Wifi, 
  WifiOff, 
  Volume2, 
  VolumeX, 
  RefreshCw, 
  UserCheck, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  FileText, 
  Layers, 
  CalendarClock, 
  Inbox, 
  Boxes, 
  Users, 
  Smartphone, 
  BarChart3, 
  Code2,
  X,
  ChevronDown
} from 'lucide-react';
import { useMaintenance } from '../context/MaintenanceContext';
import { UserRole } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  openCreateWO: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, openCreateWO }) => {
  const {
    currentRole,
    setRole,
    isOnline,
    setIsOnline,
    soundEnabled,
    setSoundEnabled,
    notifications,
    unreadNotifCount,
    markNotificationRead,
    markAllNotificationsRead,
    offlineQueue,
    syncOfflineQueue,
    requests,
    workOrders,
    kpis,
    resetToSampleData
  } = useMaintenance();

  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const pendingRequestsCount = requests.filter(r => r.status === 'pending_approval').length;
  const overdueCount = kpis.overdueWorkOrders;

  const roleLabels: Record<UserRole, { label: string; badge: string; desc: string }> = {
    admin: { label: 'Administrator', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold', desc: 'Full administrative rights: all access & system authority' },
    manager: { label: 'Maintenance Manager', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300', desc: 'Full permissions: plan, dispatch, approve & view KPIs' },
    technician: { label: 'Field Technician', badge: 'bg-blue-100 text-blue-800 border-blue-300', desc: 'Execute jobs, checklist progress, parts log & GPS location' },
    operator: { label: 'Facility Operator', badge: 'bg-amber-100 text-amber-800 border-amber-300', desc: 'Submit maintenance notifications & track status' },
    storekeeper: { label: 'Inventory Storekeeper', badge: 'bg-purple-100 text-purple-800 border-purple-300', desc: 'Manage parts stock, bins, costs & restock items' },
    auditor: { label: 'Management Auditor', badge: 'bg-slate-100 text-slate-800 border-slate-300', desc: 'Read-only access to compliance logs & KPI reports' }
  };

  const navTabs = [
    { id: 'workorders', label: 'Work Orders', icon: Wrench, count: workOrders.filter(w => w.status !== 'completed' && w.status !== 'closed').length },
    { id: 'pm', label: 'Preventive & AMC', icon: CalendarClock },
    { id: 'requests', label: 'Requests', icon: Inbox, count: pendingRequestsCount, highlight: pendingRequestsCount > 0 },
    { id: 'equipment', label: 'Equipment', icon: Layers },
    { id: 'inventory', label: 'Spare Parts', icon: Boxes, alert: kpis.lowStockPartsCount > 0 },
    { id: 'technicians', label: 'Techs & GPS', icon: Users },
    { id: 'field', label: 'Field Mode', icon: Smartphone, highlight: currentRole === 'technician' },
    { id: 'kpis', label: 'KPIs & Reports', icon: BarChart3 },
    { id: 'api', label: 'API & Webhooks', icon: Code2 }
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-slate-100 shadow-md">
      {/* Top Banner for Critical Alerts or Offline Status */}
      {(!isOnline || offlineQueue.length > 0) && (
        <div className="bg-amber-600 text-white px-4 py-1.5 text-xs flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>
              {!isOnline 
                ? 'OFFLINE MODE ACTIVE: Operating in isolated offline environment. Changes are safely cached locally in your device.' 
                : `Network restored. ${offlineQueue.length} offline operation(s) queued for synchronization.`}
            </span>
          </div>
          <button 
            onClick={syncOfflineQueue}
            className="bg-amber-800 hover:bg-amber-900 text-white px-2.5 py-0.5 rounded text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <RefreshCw className="w-3 h-3" /> Sync Queue Now
          </button>
        </div>
      )}

      {/* Main Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-inner font-bold tracking-wider">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-white tracking-tight">MaintenIQ CMMS</span>
                <span className="text-[10px] uppercase font-semibold tracking-wider bg-slate-800 text-emerald-400 px-1.5 py-0.5 rounded border border-slate-700">
                  Enterprise
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Plant Maintenance, PM & AMC Scheduling System
              </p>
            </div>
          </div>

          {/* Center / Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Action: New Work Order */}
            {currentRole !== 'operator' && (
              <button
                id="btn-quick-new-wo"
                onClick={openCreateWO}
                className="hidden md:inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-md text-xs font-medium shadow-sm transition-all"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>+ Plan Work Order</span>
              </button>
            )}

            {/* Offline Simulation Toggle */}
            <button
              id="btn-toggle-online-mode"
              onClick={() => setIsOnline(!isOnline)}
              title={isOnline ? "Click to simulate Offline Field Mode" : "Click to reconnect to Online Network"}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                isOnline 
                  ? 'bg-slate-800 text-emerald-400 border-slate-700 hover:bg-slate-700' 
                  : 'bg-amber-950 text-amber-300 border-amber-800 hover:bg-amber-900'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-400" /> : <WifiOff className="w-3.5 h-3.5 text-amber-400" />}
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
            </button>

            {/* Sound Toggle */}
            <button
              id="btn-toggle-alert-sound"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Audible alerts enabled" : "Muted"}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-slate-300" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                id="btn-open-notifications"
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                className="relative p-2 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                title="Maintenance Alerts"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Drawer */}
              {showNotifMenu && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-900 rounded-lg shadow-2xl border border-slate-200 z-50 overflow-hidden">
                  <div className="p-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-emerald-400" />
                      <span className="font-semibold text-sm">System Alerts & Triggers</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadNotifCount > 0 && (
                        <button 
                          onClick={markAllNotificationsRead} 
                          className="text-[11px] text-emerald-400 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                      <button onClick={() => setShowNotifMenu(false)} className="text-slate-400 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No active notifications. Systems operational.
                      </div>
                    ) : (
                      notifications.map(notif => (
                        <div 
                          key={notif.id} 
                          onClick={() => {
                            markNotificationRead(notif.id);
                            if (notif.linkTab) setActiveTab(notif.linkTab);
                            setShowNotifMenu(false);
                          }}
                          className={`p-3 text-xs cursor-pointer transition-colors hover:bg-slate-50 ${notif.read ? 'opacity-70 bg-white' : 'bg-blue-50/50'}`}
                        >
                          <div className="flex items-start gap-2.5">
                            {notif.type === 'urgent' && <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />}
                            {notif.type === 'overdue' && <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />}
                            {notif.type === 'request' && <FileText className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />}
                            {notif.type === 'stock' && <Boxes className="w-4 h-4 text-purple-600 mt-0.5 shrink-0" />}
                            {notif.type === 'amc' && <CalendarClock className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />}
                            {notif.type === 'info' && <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />}

                            <div className="flex-1 min-w-0">
                              <p className={`font-semibold ${notif.read ? 'text-slate-800' : 'text-slate-900'}`}>
                                {notif.title}
                              </p>
                              <p className="text-slate-600 line-clamp-2 mt-0.5">{notif.message}</p>
                              <span className="text-[10px] text-slate-400 mt-1 inline-block">{notif.timestamp}</span>
                            </div>
                            {!notif.read && (
                              <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Role Switcher */}
            <div className="relative">
              <button
                id="btn-role-switcher"
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-750 px-2.5 py-1.5 rounded-md border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">{roleLabels[currentRole].label}</span>
                <span className="sm:hidden">{roleLabels[currentRole].label.split(' ')[0]}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-white text-slate-900 rounded-lg shadow-xl border border-slate-200 p-2 z-50">
                  <div className="px-2 py-1.5 text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                    Simulate Role (RBAC)
                  </div>
                  {(Object.keys(roleLabels) as UserRole[]).map((role) => (
                    <button
                      key={role}
                      onClick={() => {
                        setRole(role);
                        setShowRoleMenu(false);
                      }}
                      className={`w-full text-left p-2 rounded-md text-xs transition-colors flex flex-col gap-0.5 ${
                        currentRole === role ? 'bg-slate-100 font-semibold' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-slate-900">{roleLabels[role].label}</span>
                        {currentRole === role && (
                          <span className="text-[10px] text-emerald-600 font-bold">Active</span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 font-normal">{roleLabels[role].desc}</span>
                    </button>
                  ))}
                  <div className="border-t border-slate-100 mt-2 pt-2">
                    <button
                      onClick={() => {
                        resetToSampleData();
                        setShowRoleMenu(false);
                      }}
                      className="w-full text-left px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 rounded"
                    >
                      Reset Demo Sample Data
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex space-x-1 overflow-x-auto py-2 scrollbar-none border-t border-slate-800">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    tab.highlight 
                      ? 'bg-amber-500 text-slate-950' 
                      : isActive 
                        ? 'bg-emerald-800 text-emerald-100' 
                        : 'bg-slate-700 text-slate-300'
                  }`}>
                    {tab.count}
                  </span>
                )}
                {tab.alert && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse ml-0.5" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
