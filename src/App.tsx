import React, { useState } from 'react';
import { MaintenanceProvider, useMaintenance } from './context/MaintenanceContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { WeeklyMaintenanceSchedule } from './components/Dashboard/WeeklyMaintenanceSchedule';
import { WorkOrderList } from './components/WorkOrders/WorkOrderList';
import { WorkOrderDetailModal } from './components/WorkOrders/WorkOrderDetailModal';
import { CreateWorkOrderModal } from './components/WorkOrders/CreateWorkOrderModal';
import { PMDashboard } from './components/PreventiveMaintenance/PMDashboard';
import { RequestsWorkflow } from './components/MaintenanceRequests/RequestsWorkflow';
import { EquipmentRegistry } from './components/Equipment/EquipmentRegistry';
import { HandPowerTools } from './components/Tools/HandPowerTools';
import { SparePartsInventory } from './components/Inventory/SparePartsInventory';
import { AlertTriangle, Loader2, Upload, X } from 'lucide-react';
import { WorkOrder } from './types';

const MainAppContent: React.FC = () => {
  const {
    workOrders,
    cloudError,
    clearCloudError,
    isSyncingCloud,
    pendingLocalCount,
    syncAllToCloud,
    dismissPendingLocalUpload,
  } = useMaintenance();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null);
  const [isCreateWOOpen, setIsCreateWOOpen] = useState<boolean>(false);
  const [editingWO, setEditingWO] = useState<WorkOrder | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const handleSelectWorkOrderById = (id: string) => {
    const found = workOrders.find(w => w.id === id);
    if (found) {
      setSelectedWorkOrder(found);
    }
  };

  const [createSessionKey, setCreateSessionKey] = useState<number>(0);

  const handleOpenCreateModal = () => {
    setEditingWO(null);
    setCreateSessionKey(prev => prev + 1);
    setIsCreateWOOpen(true);
    setActiveTab('workorders');
  };

  const handleOpenEditPlanningModal = (wo: WorkOrder) => {
    setEditingWO(wo);
    setIsCreateWOOpen(true);
    setActiveTab('workorders');
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setIsCreateWOOpen(false);
    setEditingWO(null);
  };

  return (
    <div className="bg-slate-50 text-slate-900 flex font-sans selection:bg-emerald-100 selection:text-emerald-900 h-screen overflow-hidden">
      {/* Sidebar Navigation Pane */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={handleTabChange} 
        openCreateWO={handleOpenCreateModal}
        isMobileOpen={isMobileMenuOpen}
        setIsMobileOpen={setIsMobileMenuOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header */}
        <Header 
          activeTab={activeTab} 
          setActiveTab={handleTabChange} 
          openCreateWO={handleOpenCreateModal}
          onToggleMobileSidebar={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        />

        {/* Cloud Connection / Migration Banners */}
        {pendingLocalCount > 0 && (
          <div className="bg-blue-50 border-b border-blue-200 px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900">
            <div className="flex items-center gap-2 min-w-0">
              <Upload className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="font-medium">
                Firebase database is empty while this browser has <strong>{pendingLocalCount}</strong> local record(s). Upload them so they appear live for everyone.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isSyncingCloud}
                onClick={syncAllToCloud}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isSyncingCloud ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{isSyncingCloud ? 'Uploading...' : 'Upload to Firebase'}</span>
              </button>
              <button
                type="button"
                disabled={isSyncingCloud}
                onClick={dismissPendingLocalUpload}
                className="px-2.5 py-1.5 rounded-lg border border-blue-200 hover:bg-blue-100 text-blue-800 text-xs font-medium cursor-pointer"
              >
                Use Empty Cloud
              </button>
            </div>
          </div>
        )}

        {cloudError && (
          <div className="bg-rose-50 border-b border-rose-200 px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="font-medium break-words">{cloudError}</span>
            </div>
            <button
              type="button"
              onClick={clearCloudError}
              aria-label="Dismiss error"
              className="p-1 rounded hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Primary Page Canvas */}
        <main className={`flex-1 overflow-y-auto overflow-x-hidden ${activeTab === 'dashboard' && !isCreateWOOpen ? 'max-w-full' : 'max-w-7xl'} w-full mx-auto px-4 sm:px-6 lg:px-8 ${isCreateWOOpen ? 'pt-2 pb-3 overflow-hidden flex flex-col' : 'py-6'}`}>
          {isCreateWOOpen ? (
            <CreateWorkOrderModal 
              key={editingWO ? `edit-${editingWO.id}` : `create-wo-${createSessionKey}`}
              isOpen={isCreateWOOpen} 
              onClose={() => {
                setIsCreateWOOpen(false);
                setEditingWO(null);
              }} 
              workOrderToEdit={editingWO}
            />
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <WeeklyMaintenanceSchedule
                  onSelectWorkOrder={(wo) => setSelectedWorkOrder(wo)}
                  onOpenCreateModal={handleOpenCreateModal}
                />
              )}

              {activeTab === 'workorders' && (
                <WorkOrderList 
                  onSelectWorkOrder={(wo) => setSelectedWorkOrder(wo)}
                  onOpenCreateModal={handleOpenCreateModal}
                  onEditWorkOrder={handleOpenEditPlanningModal}
                />
              )}

              {activeTab === 'pm' && (
                <PMDashboard 
                  onSelectWorkOrder={(id) => handleSelectWorkOrderById(id)}
                  onNavigateToWorkOrders={() => setActiveTab('workorders')}
                />
              )}

              {activeTab === 'requests' && (
                <RequestsWorkflow 
                  onNavigateToWorkOrder={(id) => {
                    handleSelectWorkOrderById(id);
                    setActiveTab('workorders');
                  }}
                />
              )}

              {activeTab === 'equipment' && (
                <EquipmentRegistry 
                  onPlanWorkOrderForEquipment={() => handleOpenCreateModal()}
                />
              )}

              {activeTab === 'tools' && (
                <HandPowerTools />
              )}

              {activeTab === 'inventory' && (
                <SparePartsInventory />
              )}
            </>
          )}
        </main>
      </div>

      {/* Detail Modal */}
      <WorkOrderDetailModal 
        workOrder={selectedWorkOrder} 
        onClose={() => setSelectedWorkOrder(null)} 
      />
    </div>
  );
};

export default function App() {
  return (
    <MaintenanceProvider>
      <MainAppContent />
    </MaintenanceProvider>
  );
}
