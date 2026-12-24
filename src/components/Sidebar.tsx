import React, { useState } from 'react';
import { 
  LayoutDashboard,
  Wrench, 
  CalendarClock, 
  Inbox, 
  Layers, 
  Boxes, 
  Hammer,
  Plus,
  UserCheck,
  ChevronDown,
  X,
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  RefreshCw,
  Bell,
  Cloud,
  ShieldCheck,
  Database
} from 'lucide-react';
import { useMaintenance } from '../context/MaintenanceContext';
import { UserRole } from '../types';
import { UserProfileModal } from './Auth/UserProfileModal';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  openCreateWO: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  openCreateWO,
  isMobileOpen,
  setIsMobileOpen
}) => {
  const {
    currentRole,
    setRole,
    isOnline,
    setIsOnline,
    soundEnabled,
    setSoundEnabled,
    unreadNotifCount,
    offlineQueue,
    syncOfflineQueue,
    requests,
    workOrders,
    kpis,
    resetToSampleData,
    currentUser,
    userProfile,
    isFirebaseSignedIn,
    isCloudConnected
  } = useMaintenance();

  const navSections: NavSection[] = [
    {
      title: 'Overview',
      items: [
        { 
          id: 'dashboard', 
          label: 'Dashboard', 
          icon: LayoutDashboard 
        },
      ]
    },
    {
      title: 'Operations',
      items: [
        { 
          id: 'workorders', 
          label: 'Work Orders', 
          icon: Wrench 
        },
        { 
          id: 'pm', 
          label: 'Preventive & AMC', 
          icon: CalendarClock 
        },
        { 
          id: 'requests', 
          label: 'Requests', 
          icon: Inbox 
        },
      ]
    },
    {
      title: 'Asset & Inventory',
      items: [
        { 
          id: 'equipment', 
          label: 'Equipment Registry', 
          icon: Layers 
        },
        { 
          id: 'tools', 
          label: 'Hand & Power Tools', 
          icon: Hammer 
        },
        { 
          id: 'inventory', 
          label: 'Spare Parts', 
          icon: Boxes 
        },
      ]
    }
  ];

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    if (isMobileOpen) {
      setIsMobileOpen(false);
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Navigation Pane */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-slate-900 border-r border-slate-800 text-slate-100 flex flex-col justify-between shrink-0 transition-transform duration-200 ease-in-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Header & Branding */}
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="min-w-0 flex-1">
              <span className="font-bold text-base text-white tracking-tight leading-snug block">
                Maintenance Management System
              </span>
            </div>

            {/* Close Button for Mobile */}
            <button
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Close Navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links Pane */}
          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5 scrollbar-thin scrollbar-thumb-slate-800">
            {navSections.map((section) => (
              <div key={section.title} className="space-y-1">
                <p className="px-2.5 text-[10px] uppercase font-bold tracking-wider text-slate-500">
                  {section.title}
                </p>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        id={`nav-tab-${item.id}`}
                        onClick={() => handleTabClick(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all group ${
                          isActive
                            ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/80'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'
                        }`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Sidebar User & Status Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-900/90 space-y-2">
          {/* Offline Sync Indicator if items pending */}
          {offlineQueue.length > 0 && (
            <div className="bg-amber-950/80 border border-amber-800/80 text-amber-300 p-2 rounded-lg text-[11px] flex items-center justify-between">
              <span className="truncate">{offlineQueue.length} queued action(s)</span>
              <button
                onClick={syncOfflineQueue}
                className="text-amber-200 hover:text-white underline font-semibold text-[10px] flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Sync
              </button>
            </div>
          )}

          {/* Quick System Controls Row */}
          <div className="flex items-center justify-end pt-1 text-slate-400 text-xs">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Mute audio alerts" : "Enable audio alerts"}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-slate-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
