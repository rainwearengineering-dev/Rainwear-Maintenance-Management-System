import React, { useState } from 'react';
import { 
  X, 
  Building, 
  ShieldCheck, 
  Check, 
  Cloud, 
  KeyRound,
  IdCard,
  Crown,
  LogOut,
  LogIn,
  Upload,
  Loader2
} from 'lucide-react';
import { useMaintenance } from '../../context/MaintenanceContext';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ isOpen, onClose }) => {
  const { 
    currentUser,
    currentRole,
    isFirebaseSignedIn,
    isCloudConnected,
    isSyncingCloud,
    userProfile, 
    userPermissions,
    loginWithGoogle,
    syncAllToCloud,
    logout
  } = useMaintenance();

  const [authBusy, setAuthBusy] = useState(false);

  if (!isOpen) return null;

  const displayEmail = userProfile?.email || currentUser?.email || 'Not signed in';
  const displayName = userProfile?.displayName || currentUser?.displayName || 'Local Mode';
  const displayRole = (userProfile?.role || currentRole || 'admin').toUpperCase();

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      await loginWithGoogle();
    } catch {
      // Handled via cloudError banner
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await logout();
      onClose();
    } finally {
      setAuthBusy(false);
    }
  };

  const permissionsList = [
    { key: 'canCreateWorkOrders', label: 'Create Planned & Breakdown Work Orders', allowed: userPermissions.canCreateWorkOrders },
    { key: 'canEditWorkOrders', label: 'Edit & Update Work Orders & Checklists', allowed: userPermissions.canEditWorkOrders },
    { key: 'canDeleteWorkOrders', label: 'Delete Work Orders & Archive Jobs', allowed: userPermissions.canDeleteWorkOrders },
    { key: 'canApproveRequests', label: 'Approve & Triage Maintenance Requests', allowed: userPermissions.canApproveRequests },
    { key: 'canDispatchTechnicians', label: 'Dispatch Technicians & Schedule Crew', allowed: userPermissions.canDispatchTechnicians },
    { key: 'canManageEquipment', label: 'Full Equipment Registry & Asset Management', allowed: userPermissions.canManageEquipment },
    { key: 'canAdjustInventory', label: 'Spare Parts Inventory & Stock Restock', allowed: userPermissions.canAdjustInventory },
    { key: 'canConfigurePM', label: 'Configure PM Calendars & AMC Contracts', allowed: userPermissions.canConfigurePM },
    { key: 'canViewKPIs', label: 'Full Executive KPI Metrics & Analytics', allowed: userPermissions.canViewKPIs },
    { key: 'canManageUsers', label: 'Manage Users & Access Control', allowed: userPermissions.canManageUsers },
  ];

  const allowedCount = permissionsList.filter(p => p.allowed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 p-5 text-white relative flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold text-xl shadow-md shrink-0">
              <Crown className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight truncate">
                  {displayName}
                </h2>
                <div className="flex items-center gap-1 text-[10px] bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-800 shrink-0 font-semibold uppercase">
                  {displayRole}
                </div>
              </div>
              <p className="text-xs text-slate-300 truncate">{displayEmail}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Identity & RBAC Specs */}
          <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2 text-slate-600">
              <IdCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Staff ID:</span>
              <span className="font-semibold text-slate-900 font-mono">
                {userProfile?.employeeId || 'ADM-001'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Department:</span>
              <span className="font-semibold text-slate-900 truncate">
                {userProfile?.department || 'Plant Operations'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <KeyRound className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Role:</span>
              <span className="font-semibold text-emerald-700 truncate">{displayRole}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Cloud className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span>Cloud Sync:</span>
              <span className="font-semibold text-slate-900">
                {isCloudConnected ? 'Connected' : 'Local Mode'}
              </span>
            </div>
          </div>

          {/* Permissions Matrix */}
          <div>
            <h3 className="font-bold text-slate-800 text-xs mb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Role Privileges Active ({allowedCount} of {permissionsList.length})</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
              {permissionsList.map((p) => (
                <div 
                  key={p.key} 
                  className={`flex items-center gap-2 p-1.5 rounded-lg text-[11px] border ${
                    p.allowed ? 'text-slate-800 bg-white border-slate-100' : 'text-slate-400 bg-slate-50 border-slate-100 opacity-70'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                    p.allowed ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-400'
                  }`}>
                    <Check className="w-2.5 h-2.5 stroke-3" />
                  </span>
                  <span className="font-medium truncate">
                    {p.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {isFirebaseSignedIn ? (
              <>
                <button
                  type="button"
                  disabled={authBusy || isSyncingCloud}
                  onClick={syncAllToCloud}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSyncingCloud ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{isSyncingCloud ? 'Syncing...' : 'Sync to Firebase'}</span>
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSignOut}
                  className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="px-3 py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {authBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5 text-emerald-400" />}
                <span>{authBusy ? 'Connecting...' : 'Sign In with Google'}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
