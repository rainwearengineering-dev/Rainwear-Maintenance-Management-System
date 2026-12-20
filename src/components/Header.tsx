import React, { useState } from 'react';
import { 
  Menu,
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
  Boxes, 
  CalendarClock, 
  X,
  ChevronDown,
  Layers,
  Inbox,
  Hammer,
  Database,
  LogIn,
  LogOut
} from 'lucide-react';
import { useMaintenance } from '../context/MaintenanceContext';
import { UserProfileModal } from './Auth/UserProfileModal';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  openCreateWO: () => void;
  onToggleMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  openCreateWO,
  onToggleMobileSidebar
}) => {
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
    resetToSampleData,
    currentUser,
    userProfile,
    isFirebaseSignedIn,
    isCloudConnected
  } = useMaintenance();

  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const tabTitles: Record<string, { label: string; icon: React.ElementType; desc: string }> = {
    workorders: { label: 'Work Order Management', icon: Wrench, desc: 'Track maintenance tasks, scheduled work & real-time technician progress' },
    pm: { label: 'Preventive & AMC Schedules', icon: CalendarClock, desc: 'Routine preventative checklists, annual contracts & interval triggers' },
    requests: { label: 'Maintenance Requests', icon: Inbox, desc: 'Operator notifications, breakdown reports & triage workflows' },
    equipment: { label: 'Equipment & Machinery', icon: Layers, desc: 'Asset registry, specs, runtime telemetry & maintenance history' },
    tools: { label: 'Hand & Power Tools', icon: Hammer, desc: 'Tool crib registry, check-out / check-in tracking, calibration schedules & specs' },
    inventory: { label: 'Spare Parts & Inventory', icon: Boxes, desc: 'Stock levels, bin locations, replenishment alerts & costs' }
  };

  const currentTabMeta = tabTitles[activeTab] || { label: 'Dashboard', icon: Wrench, desc: 'CMMS Maintenance Management' };



  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-2xs">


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

      {/* Main App Bar */}
      <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
        {/* Left Side: Mobile Hamburger & Active View Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleMobileSidebar}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title="Toggle Sidebar Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
                {currentTabMeta.label}
              </h1>
            </div>
          </div>
        </div>

        {/* Right Side: Quick Action & Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Offline Simulation Toggle */}
          <button
            id="btn-toggle-online-mode"
            onClick={() => setIsOnline(!isOnline)}
            title={isOnline ? "Click to simulate Offline Field Mode" : "Click to reconnect to Online Network"}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              isOnline 
                ? 'bg-slate-50 text-emerald-700 border-slate-200 hover:bg-slate-100' 
                : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
            <span className="hidden md:inline">{isOnline ? 'Online' : 'Offline'}</span>
          </button>

          {/* Sound Toggle */}
          <button
            id="btn-toggle-alert-sound"
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? "Audible alerts enabled" : "Muted"}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-slate-700" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          {/* Notification Bell */}
          <div className="relative">
            <button
              id="btn-open-notifications"
              onClick={() => setShowNotifMenu(!showNotifMenu)}
              className="relative p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Maintenance Alerts"
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {/* Notification Popover Drawer */}
            {showNotifMenu && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-900 rounded-lg shadow-xl border border-slate-200 z-50 overflow-hidden">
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


          {/* Cloud / Role Badge */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold shadow-xs border ${
            isFirebaseSignedIn && isCloudConnected
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-amber-50 border-amber-300 text-amber-800'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isFirebaseSignedIn && isCloudConnected ? 'bg-emerald-600' : 'bg-amber-500'}`} />
            <span>{isFirebaseSignedIn && isCloudConnected ? 'Cloud Live' : 'Local Mode'}</span>
            <span className={`hidden sm:inline text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase ${
              isFirebaseSignedIn && isCloudConnected
                ? 'text-emerald-700 bg-emerald-100'
                : 'text-amber-700 bg-amber-100'
            }`}>
              {currentRole}
            </span>
          </div>

          {/* Account Profile Button */}
          <button
            onClick={() => setShowProfileModal(true)}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium shadow-xs transition-colors cursor-pointer"
            title={isFirebaseSignedIn ? 'Connected Firebase Account & Sync' : 'Sign in to link Firebase Database'}
          >
            <div className="w-6 h-6 rounded bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shadow-xs">
              {(userProfile?.displayName || currentUser?.displayName || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="hidden md:flex flex-col text-left leading-none">
              <span className="font-bold text-white text-[11px] max-w-[120px] truncate">
                {isFirebaseSignedIn ? (userProfile?.displayName || currentUser?.displayName || 'Connected') : 'Sign In'}
              </span>
              <span className="text-[10px] text-slate-300 max-w-[140px] truncate">
                {isFirebaseSignedIn ? (userProfile?.email || currentUser?.email || '') : 'Link Firebase DB'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Admin Profile & Privileges Modal */}
      <UserProfileModal 
        isOpen={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
      />
    </header>
  );
};
