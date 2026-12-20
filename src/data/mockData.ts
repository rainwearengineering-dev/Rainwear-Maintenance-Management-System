import { 
  Equipment, 
  Technician, 
  WorkOrder, 
  PreventiveMaintenance, 
  AMCContract, 
  MaintenanceRequest, 
  SparePart,
  NotificationItem,
  ToolItem
} from '../types';

// Fresh initial state with clean database (no test data)
export const INITIAL_EQUIPMENT: Equipment[] = [];
export const INITIAL_TECHNICIANS: Technician[] = [];
export const INITIAL_WORK_ORDERS: WorkOrder[] = [];
export const INITIAL_PREVENTIVE_MAINTENANCE: PreventiveMaintenance[] = [];
export const INITIAL_AMC_CONTRACTS: AMCContract[] = [];
export const INITIAL_MAINTENANCE_REQUESTS: MaintenanceRequest[] = [];
export const INITIAL_SPARE_PARTS: SparePart[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
export const INITIAL_TOOLS: ToolItem[] = [];
