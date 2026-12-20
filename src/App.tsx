import React, { useState } from 'react';
import { MaintenanceProvider, useMaintenance } from './context/MaintenanceContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { WorkOrderList } from './components/WorkOrders/WorkOrderList';
import { WorkOrderDetailModal } from './components/WorkOrders/WorkOrderDetailModal';
import { CreateWorkOrderModal } from './components/WorkOrders/CreateWorkOrderModal';
import { PMDashboard } from './components/PreventiveMaintenance/PMDashboard';
import { RequestsWorkflow } from './components/MaintenanceRequests/RequestsWorkflow';
import { EquipmentRegistry } from './components/Equipment/EquipmentRegistry';
import { HandPowerTools } from './components/Tools/HandPowerTools';
import { SparePartsInventory } from './components/Inventory/SparePartsInventory';
import { WorkOrder } from './types';

const MainAppContent: React.FC = () => {
  const { workOrders } = useMaintenance();

  const [activeTab, setActiveTab] = useState<string>('workorders');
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

        {/* Primary Page Canvas */}
        <main className={`flex-1 overflow-y-auto overflow-x-hidden max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 ${isCreateWOOpen ? 'pt-2 pb-3 overflow-hidden flex flex-col' : 'py-6'}`}>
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
