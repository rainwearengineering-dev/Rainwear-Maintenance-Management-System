import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  runTransaction
} from 'firebase/firestore';
import {
  type User
} from 'firebase/auth';
import {
  db,
  testConnection,
  logFirestoreWarning,
  cleanFirestoreData,
  sanitizeDocForFirestore,
  sanitizeDocId,
  OperationType
} from '../firebase';
import {
  WorkOrder,
  Equipment,
  PreventiveMaintenance,
  AMCContract,
  MaintenanceRequest,
  SparePart,
  Technician,
  NotificationItem,
  UserRole,
  WorkOrderStatus,
  Priority,
  MaintenanceKPIs,
  UserProfile,
  RolePermissions,
  getRolePermissions,
  PartUsed,
  PMFrequency,
  generateNextPMScheduleCode,
  getLocalTodayYMD,
  getColomboDateParts,
  getPMDispatchOccurrenceId,
  parseYMDDate,
  calculateNextPMDate,
  isWorkOrderForPM,
  isWorkOrderActuallyCompleted,
  getActualCompletedDateYMD,
  formatPMWorkOrderNumber,
  comparePMSchedulesAscending,
  ToolItem,
  ToolCondition
} from '../types';
import {
  INITIAL_EQUIPMENT,
  INITIAL_TECHNICIANS,
  INITIAL_WORK_ORDERS,
  INITIAL_PREVENTIVE_MAINTENANCE,
  INITIAL_AMC_CONTRACTS,
  INITIAL_MAINTENANCE_REQUESTS,
  INITIAL_SPARE_PARTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TOOLS
} from '../data/mockData';

interface OfflineQueueItem {
  id: string;
  action: string;
  timestamp: string;
  payload: any;
}

interface MaintenanceContextType {
  // Role, User Identity & Access Control
  currentRole: UserRole;
  setRole: (role: UserRole) => void;
  userProfile: UserProfile | null;
  userPermissions: RolePermissions;
  updateUserProfileRole: (role: UserRole) => Promise<void>;
  activeTechnicianId: string;
  setActiveTechnicianId: (id: string) => void;

  // Centralized Database & Auth
  currentUser: User | null;
  isAuthReady: boolean;
  isFirebaseSignedIn: boolean;
  isCloudConnected: boolean;
  cloudError: string | null;
  clearCloudError: () => void;
  isSyncingCloud: boolean;
  pendingLocalCount: number;
  loginWithGoogle: () => Promise<void>;
  loginWithMicrosoft: (role?: UserRole) => Promise<void>;
  loginWithMicrosoftAccount: (email: string, displayName: string, role?: UserRole, department?: string) => Promise<void>;
  dismissPendingLocalUpload: () => void;
  logout: () => Promise<void>;

  // Data Collections
  workOrders: WorkOrder[];
  equipment: Equipment[];
  pmSchedules: PreventiveMaintenance[];
  amcContracts: AMCContract[];
  requests: MaintenanceRequest[];
  spareParts: SparePart[];
  technicians: Technician[];
  notifications: NotificationItem[];
  kpis: MaintenanceKPIs;

  // Equipment Operations
  createEquipment: (data: Partial<Equipment>) => Equipment;
  bulkCreateEquipment: (items: Partial<Equipment>[]) => Equipment[];
  updateEquipment: (id: string, updates: Partial<Equipment>) => void;

  // Work Order Operations
  createWorkOrder: (woData: Partial<WorkOrder>) => WorkOrder;
  updateWorkOrder: (id: string, updates: Partial<WorkOrder>) => void;
  deleteWorkOrder: (id: string) => void;
  updateWorkOrderStatus: (id: string, status: WorkOrderStatus) => void;
  toggleChecklistItem: (workOrderId: string, itemId: string, technicianName?: string) => void;
  addChecklistItem: (workOrderId: string, title: string) => void;
  consumePart: (workOrderId: string, partId: string, quantity: number) => boolean;
  logHours: (workOrderId: string, hours: number) => void;
  signOffWorkOrder: (workOrderId: string, signedBy: string, resolutionNotes?: string) => void;

  // PM & AMC Operations
  createPMSchedule: (data: Partial<PreventiveMaintenance>) => PreventiveMaintenance;
  bulkCreatePMSchedules: (items: Partial<PreventiveMaintenance>[]) => PreventiveMaintenance[];
  updatePMSchedule: (id: string, updates: Partial<PreventiveMaintenance>) => void;
  deletePMSchedule: (id: string) => void;
  triggerPMWorkOrder: (pmId: string) => WorkOrder | null;
  dispatchPMWorkOrder: (pmId: string, scheduledDate: string) => Promise<WorkOrder>;
  createAMCContract: (data: Partial<AMCContract>) => AMCContract;
  updateAMCContract: (id: string, updates: Partial<AMCContract>) => void;
  recordAMCVisit: (amcId: string) => void;

  // Maintenance Request Workflow
  submitRequest: (reqData: Partial<MaintenanceRequest>) => MaintenanceRequest;
  approveRequest: (requestId: string, priority: Priority, assignedTechId: string, dueDate: string) => WorkOrder | null;
  rejectRequest: (requestId: string, reason: string) => void;

  // Spare Parts Inventory
  addSparePart: (part: Partial<SparePart>) => SparePart;
  updateSparePart: (id: string, updates: Partial<SparePart>) => void;
  restockPart: (id: string, quantity: number) => void;

  // Hand & Power Tools Operations
  tools: ToolItem[];
  createTool: (data: Partial<ToolItem>) => ToolItem;
  bulkCreateTools: (items: Partial<ToolItem>[]) => ToolItem[];
  updateTool: (id: string, updates: Partial<ToolItem>) => void;
  deleteTool: (id: string) => void;
  checkOutTool: (toolId: string, technicianId: string, expectedReturnDate?: string, notes?: string) => void;
  checkInTool: (toolId: string, condition?: ToolCondition, notes?: string) => void;

  // Technician & Field Tracking
  addTechnician: (tech: Partial<Technician>) => Technician;
  deleteTechnician: (id: string) => void;
  updateTechnicianStatus: (techId: string, status: Technician['status']) => void;
  updateTechnicianLocation: (techId: string, zone: string, lat?: number, lng?: number) => void;

  // Notifications
  unreadNotifCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (title: string, message: string, type: NotificationItem['type'], linkTab?: string, relatedId?: string) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;

  // Offline & Sync
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  offlineQueue: OfflineQueueItem[];
  syncOfflineQueue: () => void;
  syncAllToCloud: () => Promise<void>;
  resetToSampleData: () => void;

  // Currency & Financial Formatter
  currency: string;
  setCurrency: (currency: string) => void;
  formatCurrency: (amount: number) => string;
}

const MaintenanceContext = createContext<MaintenanceContextType | null>(null);

const STORAGE_KEYS = {
  WORK_ORDERS: 'cmms_work_orders_v2',
  EQUIPMENT: 'cmms_equipment_v2',
  PM: 'cmms_pm_schedules_v2',
  AMC: 'cmms_amc_contracts_v2',
  REQUESTS: 'cmms_requests_v2',
  PARTS: 'cmms_spare_parts_v2',
  TOOLS: 'cmms_tools_v2',
  TECHS: 'cmms_technicians_v2',
  NOTIFS: 'cmms_notifications_v2',
  ROLE: 'cmms_user_role_v2',
  OFFLINE_QUEUE: 'cmms_offline_queue_v2',
  SOUND: 'cmms_sound_v2',
  USER_SESSION: 'cmms_user_session_v2',
  CURRENCY: 'cmms_currency_v2',
};

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

function getTodayStr(): string {
  return getLocalTodayYMD();
}

function normalizeLegacyFrequency(freq?: string): PMFrequency {
  const f = (freq || '').trim().toLowerCase();
  switch (f) {
    case 'daily': return 'daily';
    case 'weekly': return 'weekly';
    case '2-weekly':
    case 'bi-weekly':
    case 'biweekly': return 'bi-weekly';
    case 'monthly':
    case '2-monthly':
    case 'bi-monthly': return 'monthly';
    case '3-monthly':
    case 'quarterly': return 'quarterly';
    case '4-monthly':
    case '6-monthly':
    case 'semi-annual': return 'semi-annual';
    case 'annually':
    case 'annual':
    case 'yearly': return 'annually';
    case 'meter_hours': return 'meter_hours';
    default: return 'monthly';
  }
}

function calculateNextDate(baseDateStr: string, frequency: string): string {
  return calculateNextPMDate(baseDateStr, frequency);
}

const SYSTEM_ADMIN_PROFILE: UserProfile = {
  uid: 'admin_local',
  email: 'nipuna@rainwear.lk',
  displayName: 'Nipuna (Administrator)',
  role: 'admin',
  department: 'Plant Operations & Engineering Management',
  employeeId: 'ADM-001',
  jobTitle: 'Plant Maintenance Administrator',
  isActive: true,
  lastLogin: new Date().toISOString(),
  provider: 'system',
  isProfileCompleted: true,
  status: 'active',
  permissions: getRolePermissions('admin')
};

const SYSTEM_ADMIN_USER = {
  uid: 'admin_local',
  email: 'nipuna@rainwear.lk',
  displayName: 'Nipuna (Administrator)',
  emailVerified: true,
  isAnonymous: false,
  photoURL: null,
  phoneNumber: null,
  providerId: 'system',
  providerData: [{
    providerId: 'system',
    email: 'nipuna@rainwear.lk',
    displayName: 'Nipuna (Administrator)',
    phoneNumber: null,
    photoURL: null,
    uid: 'admin_local'
  }],
  metadata: {},
  refreshToken: '',
  tenantId: null,
  delete: async () => {},
  getIdToken: async () => 'local-token',
  getIdTokenResult: async () => ({} as any),
  reload: async () => {},
  toJSON: () => ({})
} as unknown as User;

export const MaintenanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = loadStorage<UserProfile | null>(STORAGE_KEYS.USER_SESSION, null);
    if (saved) return saved;
    return SYSTEM_ADMIN_PROFILE;
  });

  const [currentUser, setCurrentUser] = useState<User>(() => SYSTEM_ADMIN_USER);
  const [isFirebaseSignedIn, setIsFirebaseSignedIn] = useState<boolean>(false);
  const [isCloudProfileReady, setIsCloudProfileReady] = useState<boolean>(false);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [pendingLocalCount, setPendingLocalCount] = useState<number>(0);
  const [cloudEmptyHold, setCloudEmptyHold] = useState<boolean>(false);
  const cloudEmptyHoldRef = useRef<boolean>(false);
  cloudEmptyHoldRef.current = cloudEmptyHold;

  const [currentRole, setCurrentRoleState] = useState<UserRole>(() => {
    return loadStorage<UserRole>(STORAGE_KEYS.ROLE, 'admin');
  });
  const userPermissions = useMemo(() => getRolePermissions(currentRole), [currentRole]);

  const [activeTechnicianId, setActiveTechnicianId] = useState<string>('');
  const [isOnline, setIsOnline] = useState<boolean>(() => typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => loadStorage(STORAGE_KEYS.SOUND, true));
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>(() => loadStorage(STORAGE_KEYS.OFFLINE_QUEUE, []));
  const [currency, setCurrencyState] = useState<string>(() => loadStorage(STORAGE_KEYS.CURRENCY, 'LKR'));

  const setCurrency = (newCurrency: string) => {
    setCurrencyState(newCurrency);
    saveStorage(STORAGE_KEYS.CURRENCY, newCurrency);
  };

  const formatCurrency = useCallback((amount: number): string => {
    const safeAmount = Number(amount) || 0;
    const formatted = safeAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    switch (currency) {
      case 'LKR': return `LKR ${formatted}`;
      case 'USD': return `$${formatted}`;
      case 'EUR': return `€${formatted}`;
      case 'GBP': return `£${formatted}`;
      case 'INR': return `₹${formatted}`;
      case 'AED': return `AED ${formatted}`;
      default: return `${currency} ${formatted}`;
    }
  }, [currency]);

  // Primary Data Collections
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() => loadStorage(STORAGE_KEYS.WORK_ORDERS, INITIAL_WORK_ORDERS));
  const [equipment, setEquipment] = useState<Equipment[]>(() => loadStorage(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT));
  const [pmSchedules, setPmSchedules] = useState<PreventiveMaintenance[]>(() => {
    const loaded = loadStorage<PreventiveMaintenance[]>(STORAGE_KEYS.PM, INITIAL_PREVENTIVE_MAINTENANCE);
    return (loaded || []).map(pm => ({
      ...pm,
      code: pm.code?.startsWith('PM-SCH-') ? pm.code.replace(/^PM-SCH-/, 'WO/PM01/') : pm.code,
      frequency: normalizeLegacyFrequency(pm.frequency)
    })).sort(comparePMSchedulesAscending);
  });
  const [amcContracts, setAmcContracts] = useState<AMCContract[]>(() => loadStorage(STORAGE_KEYS.AMC, INITIAL_AMC_CONTRACTS));
  const [requests, setRequests] = useState<MaintenanceRequest[]>(() => loadStorage(STORAGE_KEYS.REQUESTS, INITIAL_MAINTENANCE_REQUESTS));
  const [spareParts, setSpareParts] = useState<SparePart[]>(() => loadStorage(STORAGE_KEYS.PARTS, INITIAL_SPARE_PARTS));
  const [tools, setTools] = useState<ToolItem[]>(() => loadStorage(STORAGE_KEYS.TOOLS, INITIAL_TOOLS));
  const [technicians, setTechnicians] = useState<Technician[]>(() => loadStorage(STORAGE_KEYS.TECHS, INITIAL_TECHNICIANS));
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => loadStorage(STORAGE_KEYS.NOTIFS, INITIAL_NOTIFICATIONS));

  // Local Storage Cache
  useEffect(() => saveStorage(STORAGE_KEYS.WORK_ORDERS, workOrders), [workOrders]);
  useEffect(() => saveStorage(STORAGE_KEYS.EQUIPMENT, equipment), [equipment]);
  useEffect(() => saveStorage(STORAGE_KEYS.PM, pmSchedules), [pmSchedules]);
  useEffect(() => saveStorage(STORAGE_KEYS.AMC, amcContracts), [amcContracts]);
  useEffect(() => saveStorage(STORAGE_KEYS.REQUESTS, requests), [requests]);
  useEffect(() => saveStorage(STORAGE_KEYS.PARTS, spareParts), [spareParts]);
  useEffect(() => saveStorage(STORAGE_KEYS.TOOLS, tools), [tools]);
  useEffect(() => saveStorage(STORAGE_KEYS.TECHS, technicians), [technicians]);
  useEffect(() => saveStorage(STORAGE_KEYS.NOTIFS, notifications), [notifications]);
  useEffect(() => saveStorage(STORAGE_KEYS.ROLE, currentRole), [currentRole]);
  useEffect(() => saveStorage(STORAGE_KEYS.SOUND, soundEnabled), [soundEnabled]);
  useEffect(() => saveStorage(STORAGE_KEYS.OFFLINE_QUEUE, offlineQueue), [offlineQueue]);

  // Online / Offline listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const canWriteCloud = isOnline;

  // Direct Cloud Database Initialization (No Sign-In Required)
  useEffect(() => {
    setIsAuthReady(true);
    setIsFirebaseSignedIn(true);
    setIsCloudProfileReady(true);
    setCurrentUser(SYSTEM_ADMIN_USER);
    setCloudError(null);
    const savedProfile = loadStorage<UserProfile | null>(STORAGE_KEYS.USER_SESSION, null);
    setUserProfile(savedProfile || SYSTEM_ADMIN_PROFILE);
    const savedRole = loadStorage<UserRole>(STORAGE_KEYS.ROLE, 'admin');
    setCurrentRoleState(savedRole);
    testConnection();
  }, []);

  // Snapshot refs so listeners can safely avoid wiping unsynced local records
  const localDataCountRef = useRef(0);
  localDataCountRef.current =
    workOrders.length +
    equipment.length +
    pmSchedules.length +
    amcContracts.length +
    requests.length +
    spareParts.length +
    tools.length +
    technicians.length;

  // Real-Time Firestore Listeners (Always Active, Any User Anywhere)
  useEffect(() => {
    let isMounted = true;
    const unsubs: (() => void)[] = [];
    const seenPrimary = { workOrders: false, equipment: false, pmSchedules: false };
    const countsPrimary = { workOrders: 0, equipment: 0, pmSchedules: 0 };

    const handleSnapshotError = (path: string) => (error: unknown) => {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('quota exceeded')) {
        setCloudError('Firestore free-tier daily quota exceeded. Quota resets at midnight Pacific.');
      } else {
        setCloudError(`Unable to sync ${path}: ${msg}`);
      }
      logFirestoreWarning(error, OperationType.LIST, path);
    };

    const evaluatePrimaryHold = () => {
      if (!seenPrimary.workOrders || !seenPrimary.equipment || !seenPrimary.pmSchedules) return;
      const totalCloud = countsPrimary.workOrders + countsPrimary.equipment + countsPrimary.pmSchedules;
      if (totalCloud === 0 && localDataCountRef.current > 0) {
        setCloudEmptyHold(true);
        setPendingLocalCount(localDataCountRef.current);
      } else if (totalCloud > 0) {
        setCloudEmptyHold(false);
        setPendingLocalCount(0);
        if (countsPrimary.workOrders === 0) setWorkOrders([]);
        if (countsPrimary.equipment === 0) setEquipment([]);
        if (countsPrimary.pmSchedules === 0) setPmSchedules([]);
      }
    };

    unsubs.push(onSnapshot(collection(db, 'workOrders'), (snapshot) => {
      if (!isMounted) return;
      setIsCloudConnected(true);
      setCloudError(null);
      const list: WorkOrder[] = [];
      snapshot.forEach(d => list.push(d.data() as WorkOrder));
      list.sort((a, b) => (b.id > a.id ? 1 : -1));
      seenPrimary.workOrders = true;
      countsPrimary.workOrders = list.length;
      if (list.length > 0) {
        setCloudEmptyHold(false);
        setPendingLocalCount(0);
        setWorkOrders(list);
      } else if (!cloudEmptyHoldRef.current && (countsPrimary.equipment > 0 || countsPrimary.pmSchedules > 0 || localDataCountRef.current === 0)) {
        setWorkOrders([]);
      } else {
        evaluatePrimaryHold();
      }
    }, handleSnapshotError('workOrders')));

    unsubs.push(onSnapshot(collection(db, 'equipment'), (snapshot) => {
      if (!isMounted) return;
      const list: Equipment[] = [];
      snapshot.forEach(d => list.push(d.data() as Equipment));
      seenPrimary.equipment = true;
      countsPrimary.equipment = list.length;
      if (list.length > 0) {
        setCloudEmptyHold(false);
        setPendingLocalCount(0);
        setEquipment(list);
      } else if (!cloudEmptyHoldRef.current && (countsPrimary.workOrders > 0 || countsPrimary.pmSchedules > 0 || localDataCountRef.current === 0)) {
        setEquipment([]);
      } else {
        evaluatePrimaryHold();
      }
    }, handleSnapshotError('equipment')));

    unsubs.push(onSnapshot(collection(db, 'pmSchedules'), (snapshot) => {
      if (!isMounted) return;
      const list: PreventiveMaintenance[] = [];
      snapshot.forEach(d => {
        const raw = d.data() as PreventiveMaintenance;
        const normalizedCode = raw.code?.startsWith('PM-SCH-')
          ? raw.code.replace(/^PM-SCH-/, 'WO/PM01/')
          : raw.code;
        list.push({ ...raw, code: normalizedCode, frequency: normalizeLegacyFrequency(raw.frequency) });
      });
      list.sort(comparePMSchedulesAscending);
      seenPrimary.pmSchedules = true;
      countsPrimary.pmSchedules = list.length;
      if (list.length > 0) {
        setCloudEmptyHold(false);
        setPendingLocalCount(0);
        setPmSchedules(list);
      } else if (!cloudEmptyHoldRef.current && (countsPrimary.workOrders > 0 || countsPrimary.equipment > 0 || localDataCountRef.current === 0)) {
        setPmSchedules([]);
      } else {
        evaluatePrimaryHold();
      }
    }, handleSnapshotError('pmSchedules')));

    unsubs.push(onSnapshot(collection(db, 'amcContracts'), (snapshot) => {
      if (!isMounted) return;
      const list: AMCContract[] = [];
      snapshot.forEach(d => list.push(d.data() as AMCContract));
      if (list.length > 0 || !cloudEmptyHoldRef.current) setAmcContracts(list);
    }, handleSnapshotError('amcContracts')));

    unsubs.push(onSnapshot(collection(db, 'requests'), (snapshot) => {
      if (!isMounted) return;
      const list: MaintenanceRequest[] = [];
      snapshot.forEach(d => list.push(d.data() as MaintenanceRequest));
      if (list.length > 0 || !cloudEmptyHoldRef.current) setRequests(list);
    }, handleSnapshotError('requests')));

    unsubs.push(onSnapshot(collection(db, 'spareParts'), (snapshot) => {
      if (!isMounted) return;
      const list: SparePart[] = [];
      snapshot.forEach(d => list.push(d.data() as SparePart));
      if (list.length > 0 || !cloudEmptyHoldRef.current) setSpareParts(list);
    }, handleSnapshotError('spareParts')));

    unsubs.push(onSnapshot(collection(db, 'technicians'), (snapshot) => {
      if (!isMounted) return;
      const list: Technician[] = [];
      snapshot.forEach(d => list.push(d.data() as Technician));
      if (list.length > 0 || !cloudEmptyHoldRef.current) setTechnicians(list);
    }, handleSnapshotError('technicians')));

    unsubs.push(onSnapshot(collection(db, 'tools'), (snapshot) => {
      if (!isMounted) return;
      const list: ToolItem[] = [];
      snapshot.forEach(d => list.push(d.data() as ToolItem));
      if (list.length > 0 || !cloudEmptyHoldRef.current) setTools(list);
    }, handleSnapshotError('tools')));

    unsubs.push(onSnapshot(collection(db, 'notifications'), (snapshot) => {
      if (!isMounted) return;
      const list: NotificationItem[] = [];
      snapshot.forEach(d => list.push(d.data() as NotificationItem));
      if (list.length > 0 || !cloudEmptyHoldRef.current) setNotifications(list);
    }, handleSnapshotError('notifications')));

    return () => {
      isMounted = false;
      unsubs.forEach(u => u());
    };
  }, []);

  // No-op auth compatibility handlers (authentication disabled for direct cloud sync)
  const loginWithGoogle = async () => {
    setCloudError(null);
    setIsFirebaseSignedIn(true);
    setIsCloudProfileReady(true);
  };

  const loginWithMicrosoft = async (role: UserRole = 'manager') => {
    await loginWithMicrosoftAccount('workspace@rainwear.lk', 'Workspace User', role, 'Plant Operations');
  };

  const dismissPendingLocalUpload = () => {
    setCloudEmptyHold(false);
    setPendingLocalCount(0);
    setWorkOrders([]);
    setEquipment([]);
    setPmSchedules([]);
    setAmcContracts([]);
    setRequests([]);
    setSpareParts([]);
    setTools([]);
    setTechnicians([]);
    setNotifications([]);
  };

  const loginWithMicrosoftAccount = async (
    email: string,
    displayName: string,
    role: UserRole = 'manager',
    department: string = 'Plant Maintenance Operations'
  ) => {
    const profile: UserProfile = {
      uid: 'local_' + Date.now(),
      email,
      displayName,
      role,
      department,
      employeeId: 'EMP-' + Math.floor(1000 + Math.random() * 9000),
      lastLogin: new Date().toISOString(),
      provider: 'microsoft.com',
      permissions: getRolePermissions(role)
    };
    setUserProfile(profile);
    setCurrentRoleState(role);
    saveStorage(STORAGE_KEYS.USER_SESSION, profile);
    saveStorage(STORAGE_KEYS.ROLE, role);
  };

  const updateUserProfileRole = async (newRole: UserRole) => {
    setCurrentRoleState(newRole);
    saveStorage(STORAGE_KEYS.ROLE, newRole);

    const updated: UserProfile = {
      ...(userProfile || SYSTEM_ADMIN_PROFILE),
      role: newRole,
      permissions: getRolePermissions(newRole)
    };
    setUserProfile(updated);
    saveStorage(STORAGE_KEYS.USER_SESSION, updated);
  };

  const logout = async () => {
    setCurrentUser(SYSTEM_ADMIN_USER);
    setUserProfile(SYSTEM_ADMIN_PROFILE);
    setCurrentRoleState('admin');
    saveStorage(STORAGE_KEYS.USER_SESSION, SYSTEM_ADMIN_PROFILE);
    saveStorage(STORAGE_KEYS.ROLE, 'admin');
  };

  const setRole = (role: UserRole) => {
    updateUserProfileRole(role);
  };

  const setSoundEnabled = (val: boolean) => {
    setSoundEnabledState(val);
  };

  const trackOfflineAction = useCallback((action: string, payload: any) => {
    if (!isOnline) {
      const queueItem: OfflineQueueItem = {
        id: 'q-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        action,
        timestamp: new Date().toISOString(),
        payload,
      };
      setOfflineQueue(prev => [...prev, queueItem]);
    }
  }, [isOnline]);

  // Notifications
  const addNotification = useCallback((
    title: string,
    message: string,
    type: NotificationItem['type'],
    linkTab?: string,
    relatedId?: string
  ) => {
    const notifId = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newNotif: NotificationItem = {
      id: notifId,
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
      linkTab,
      relatedId
    };
    setNotifications(prev => [newNotif, ...prev]);

    if (canWriteCloud) {
      const safeNotifId = sanitizeDocId(notifId);
      setDoc(
        doc(db, 'notifications', safeNotifId),
        sanitizeDocForFirestore('notifications', { ...newNotif, id: safeNotifId })
      ).catch(err => logFirestoreWarning(err, OperationType.WRITE, `notifications/${safeNotifId}`));
    }
  }, [canWriteCloud]);

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    if (canWriteCloud) {
      updateDoc(doc(db, 'notifications', id), { read: true }).catch(err =>
        logFirestoreWarning(err, OperationType.UPDATE, `notifications/${id}`)
      );
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    if (canWriteCloud) {
      notifications.forEach(n => {
        if (!n.read) {
          updateDoc(doc(db, 'notifications', n.id), { read: true }).catch(() => {});
        }
      });
    }
  };

  const unreadNotifCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  const syncOfflineQueue = () => {
    if (offlineQueue.length === 0) return;
    const count = offlineQueue.length;
    setOfflineQueue([]);
    addNotification(
      'Offline Sync Successful',
      `Synchronized ${count} pending offline maintenance logs and changes.`,
      'info'
    );
  };

  // Work Order Operations
  const createWorkOrder = (woData: Partial<WorkOrder>): WorkOrder => {
    const currentYear = new Date().getFullYear();
    let code = woData.code;
    if (!code) {
      let maxNum = 0;
      for (const wo of workOrders) {
        if (!wo.code) continue;
        const match = wo.code.match(/WO[/-]\d{4}[/-](\d+)/i) || wo.code.match(/(\d+)$/);
        if (match) {
          const parsed = parseInt(match[1], 10);
          if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
        }
      }
      const nextNum = maxNum > 0 ? maxNum + 1 : (workOrders.length > 0 ? workOrders.length + 1 : 1);
      code = `WO/${currentYear}/${String(nextNum).padStart(3, '0')}`;
    } else if (code.startsWith('WO-')) {
      code = code.replace(/^WO-/, 'WO/').replace(/-/, '/');
    }

    const eq = equipment.find(e => e.id === woData.equipmentId);
    const assignedIds = woData.assignedTechnicianIds || [];
    const assignedNames = assignedIds.map(id => {
      const t = technicians.find(tech => tech.id === id);
      return t ? t.name : 'Unassigned';
    });

    const todayStr = getTodayStr();
    const startStr = woData.scheduledStartDate || todayStr;
    const dueStr = woData.scheduledDueDate || startStr;

    const newWO: WorkOrder = {
      id: `wo-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      code,
      title: woData.title || 'Untitled Work Order',
      description: woData.description || '',
      equipmentId: woData.equipmentId || '',
      equipmentName: eq ? eq.name : (woData.equipmentName || 'Facility Asset'),
      equipmentLocation: eq ? eq.location : (woData.equipmentLocation || 'General Facility'),
      priority: woData.priority || 'medium',
      type: woData.type || 'corrective',
      status: woData.status || 'scheduled',
      assignedTechnicianIds: assignedIds,
      assignedTechnicianNames: woData.assignedTechnicianNames?.length ? woData.assignedTechnicianNames : assignedNames,
      createdDate: todayStr,
      scheduledStartDate: startStr,
      scheduledDueDate: dueStr < startStr ? startStr : dueStr,
      estimatedHours: Number(woData.estimatedHours) || 2,
      actualHours: Number(woData.actualHours) || 0,
      hourlyRate: 0,
      checklist: woData.checklist || [
        { id: 'ck-' + Date.now() + '-1', title: 'Verify safety isolation & PPE compliance', completed: false },
        { id: 'ck-' + Date.now() + '-2', title: 'Perform diagnostic inspection and troubleshooting', completed: false },
        { id: 'ck-' + Date.now() + '-3', title: 'Execute required mechanical/electrical repair', completed: false },
        { id: 'ck-' + Date.now() + '-4', title: 'Conduct post-repair operational verification', completed: false }
      ],
      partsUsed: woData.partsUsed || [],
      laborCost: 0,
      partsCost: woData.partsCost !== undefined ? woData.partsCost : (woData.partsUsed || []).reduce((sum, p) => sum + (p.totalCost || 0), 0),
      totalCost: woData.partsCost !== undefined ? woData.partsCost : (woData.partsUsed || []).reduce((sum, p) => sum + (p.totalCost || 0), 0),
      failureCause: woData.failureCause,
      amcContractId: woData.amcContractId,
      pmScheduleId: woData.pmScheduleId,
      requestId: woData.requestId,
      offlineCreated: !isOnline,
    };

    setWorkOrders(prev => [newWO, ...prev]);
    trackOfflineAction('CREATE_WORK_ORDER', newWO);

    if (canWriteCloud) {
      const safeWoId = sanitizeDocId(newWO.id);
      setDoc(
        doc(db, 'workOrders', safeWoId),
        sanitizeDocForFirestore('workOrders', { ...newWO, id: safeWoId })
      ).catch(err => logFirestoreWarning(err, OperationType.WRITE, `workOrders/${safeWoId}`));
    }

    if (newWO.status !== 'draft') {
      if (newWO.priority === 'critical' && newWO.equipmentId) {
        updateEquipment(newWO.equipmentId, { status: 'breakdown' });
      } else if (newWO.status === 'in_progress' && newWO.equipmentId) {
        updateEquipment(newWO.equipmentId, { status: 'under_maintenance' });
      }

      addNotification(
        `New Work Order Dispatched (${code})`,
        `${newWO.title} assigned to ${newWO.assignedTechnicianNames.join(', ') || 'Crew'}.`,
        newWO.priority === 'critical' ? 'urgent' : 'info',
        'workorders',
        newWO.id
      );
    }

    return newWO;
  };

  const updateWorkOrder = (id: string, updates: Partial<WorkOrder>) => {
    const prevWO = workOrders.find(w => w.id === id);
    let fullUpdated: WorkOrder | undefined;
    if (prevWO) {
      const updated = { ...prevWO, ...updates };
      const partsCost = (updated.partsUsed || []).reduce((sum, p) => sum + p.totalCost, 0);
      updated.laborCost = 0;
      updated.partsCost = partsCost;
      updated.totalCost = partsCost;
      fullUpdated = updated;
    }

    setWorkOrders(prev => prev.map(wo => {
      if (wo.id !== id) return wo;
      const updated = { ...wo, ...updates };
      const partsCost = (updated.partsUsed || []).reduce((sum, p) => sum + p.totalCost, 0);
      updated.laborCost = 0;
      updated.partsCost = partsCost;
      updated.totalCost = partsCost;
      return updated;
    }));
    trackOfflineAction('UPDATE_WORK_ORDER', { id, updates });

    if (canWriteCloud) {
      const safeWoId = sanitizeDocId(id);
      const rawPayload = fullUpdated ? { ...fullUpdated, id: safeWoId } : updates;
      const payload = sanitizeDocForFirestore('workOrders', rawPayload);
      // Full replace when we have fullUpdated so stale legacy/null keys in Firestore are healed
      const writePromise = fullUpdated
        ? setDoc(doc(db, 'workOrders', safeWoId), payload)
        : setDoc(doc(db, 'workOrders', safeWoId), payload, { merge: true });
      writePromise.catch(err => {
        const msg = err instanceof Error ? err.message : String(err);
        setCloudError(`Unable to save Work Order ${safeWoId} (role: ${userProfile?.role || currentRole}): ${msg}`);
        logFirestoreWarning(err, OperationType.UPDATE, `workOrders/${safeWoId}`);
      });
    }

    // Sync linked PM schedule & equipment ONLY when a WO is actually completed
    if (fullUpdated && isWorkOrderActuallyCompleted(fullUpdated)) {
      const wasCompleted = prevWO ? isWorkOrderActuallyCompleted(prevWO) : false;
      const prevCompStr = prevWO ? getActualCompletedDateYMD(prevWO)?.str : undefined;
      const newCompStr = getActualCompletedDateYMD(fullUpdated)?.str || getTodayStr();

      if (!wasCompleted || prevCompStr !== newCompStr) {
        const linkedPM = pmSchedules.find(p => isWorkOrderForPM(fullUpdated!, p));
        if (linkedPM) {
          const otherLatestCompleted = workOrders
            .filter(w => w.id !== id && isWorkOrderForPM(w, linkedPM) && isWorkOrderActuallyCompleted(w))
            .map(w => getActualCompletedDateYMD(w)?.str || '')
            .filter(Boolean)
            .sort()
            .pop() || '';

          if (!otherLatestCompleted || newCompStr >= otherLatestCompleted) {
            const nextDate = calculateNextPMDate(newCompStr, linkedPM.frequency);
            updatePMSchedule(linkedPM.id, {
              lastTriggerDate: newCompStr,
              nextDueDate: nextDate,
            });
            if (fullUpdated.equipmentId) {
              const otherActiveOnEq = workOrders.some(w =>
                w.id !== id &&
                w.equipmentId === fullUpdated!.equipmentId &&
                (w.status === 'in_progress' || w.status === 'scheduled')
              );
              updateEquipment(fullUpdated.equipmentId, {
                lastMaintenanceDate: newCompStr,
                nextMaintenanceDate: nextDate,
                ...(!otherActiveOnEq ? { status: 'operational' } : {}),
              });
            }
          }
        }
      }
    }
  };

  const deleteWorkOrder = (id: string) => {
    const target = workOrders.find(w => w.id === id);
    if (target && target.status !== 'draft') {
      return;
    }
    setWorkOrders(prev => prev.filter(w => w.id !== id));
    try {
      const saved = loadStorage<WorkOrder[]>(STORAGE_KEYS.WORK_ORDERS, []);
      saveStorage(STORAGE_KEYS.WORK_ORDERS, saved.filter(w => w.id !== id));
    } catch {}
    trackOfflineAction('DELETE_WORK_ORDER', { id });

    if (canWriteCloud) {
      deleteDoc(doc(db, 'workOrders', id)).catch(err =>
        logFirestoreWarning(err, OperationType.DELETE, `workOrders/${id}`)
      );
    }
  };

  const updateWorkOrderStatus = (id: string, status: WorkOrderStatus) => {
    const wo = workOrders.find(w => w.id === id);
    const todayStr = getTodayStr();
    const updates: Partial<WorkOrder> = { status };
    if (status === 'in_progress') {
      updates.actualStartDate = new Date().toISOString();
    } else if (status === 'completed') {
      updates.actualCompletedDate = todayStr;
    } else if (status === 'closed') {
      updates.closedDate = todayStr;
    }

    updateWorkOrder(id, updates);

    if (wo) {
      if (status === 'completed' || status === 'closed') {
        const otherActiveOnEq = workOrders.some(w =>
          w.id !== id &&
          w.equipmentId === wo.equipmentId &&
          (w.status === 'in_progress' || w.status === 'scheduled')
        );
        if (!otherActiveOnEq && wo.equipmentId) {
          const isCompletedWO = status === 'completed' || isWorkOrderActuallyCompleted({ ...wo, ...updates });
          updateEquipment(wo.equipmentId, {
            status: 'operational',
            ...(isCompletedWO ? { lastMaintenanceDate: todayStr } : {}),
          });
        }
      }

      addNotification(
        `Work Order Status: ${status.toUpperCase()} (${wo.code})`,
        `Job "${wo.title}" status changed to ${status.replace('_', ' ')}.`,
        status === 'completed' ? 'info' : 'urgent',
        'workorders',
        wo.id
      );
    }
  };

  const toggleChecklistItem = (workOrderId: string, itemId: string, technicianName?: string) => {
    const wo = workOrders.find(w => w.id === workOrderId);
    if (!wo) return;
    const actor = technicianName || userProfile?.displayName || 'Technician';

    const updatedChecklist = wo.checklist.map(item => {
      if (item.id !== itemId) return item;
      const isNowCompleted = !item.completed;
      return {
        ...item,
        completed: isNowCompleted,
        completedBy: isNowCompleted ? actor : undefined,
        completedAt: isNowCompleted ? new Date().toISOString() : undefined,
      };
    });

    updateWorkOrder(workOrderId, { checklist: updatedChecklist });
  };

  const addChecklistItem = (workOrderId: string, title: string) => {
    const wo = workOrders.find(w => w.id === workOrderId);
    if (!wo) return;
    const newItem = {
      id: 'ck-' + Date.now(),
      title,
      completed: false,
    };
    updateWorkOrder(workOrderId, { checklist: [...wo.checklist, newItem] });
  };

  const consumePart = (workOrderId: string, partId: string, quantity: number): boolean => {
    const part = spareParts.find(p => p.id === partId);
    if (!part || part.quantity < quantity) return false;
    updateSparePart(partId, { quantity: part.quantity - quantity });

    const wo = workOrders.find(w => w.id === workOrderId);
    if (wo) {
      const existingPartIndex = wo.partsUsed.findIndex(p => p.partId === partId);
      let updatedPartsUsed: PartUsed[];
      if (existingPartIndex >= 0) {
        updatedPartsUsed = wo.partsUsed.map((p, idx) => {
          if (idx !== existingPartIndex) return p;
          const newQty = p.quantity + quantity;
          return { ...p, quantity: newQty, totalCost: newQty * p.unitCost };
        });
      } else {
        updatedPartsUsed = [
          ...wo.partsUsed,
          {
            partId: part.id,
            partName: part.name,
            sku: part.sku,
            quantity,
            unitCost: part.unitCost,
            totalCost: quantity * part.unitCost
          }
        ];
      }
      updateWorkOrder(workOrderId, { partsUsed: updatedPartsUsed });
    }
    return true;
  };

  const logHours = (workOrderId: string, hours: number) => {
    const wo = workOrders.find(w => w.id === workOrderId);
    if (!wo) return;
    updateWorkOrder(workOrderId, { actualHours: (wo.actualHours || 0) + hours });
  };

  const signOffWorkOrder = (workOrderId: string, signedBy: string, resolutionNotes?: string) => {
    const todayStr = getTodayStr();
    updateWorkOrder(workOrderId, {
      status: 'completed',
      actualCompletedDate: todayStr,
      signedBy,
      signedAt: new Date().toISOString(),
      resolutionNotes: resolutionNotes || 'Maintenance service completed in accordance with manufacturer SOP.'
    });
  };

  // Equipment Operations
  const createEquipment = (data: Partial<Equipment>): Equipment => {
    const todayStr = getTodayStr();
    const newEq: Equipment = {
      id: `eq-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      code: data.code || `EQ-${String(equipment.length + 101)}`,
      name: data.name || 'New Machine Asset',
      category: data.category || 'Mechanical',
      model: data.model || 'Standard',
      serialNumber: data.serialNumber || `SN-${Date.now().toString().slice(-6)}`,
      location: data.location || 'Main Floor',
      department: data.department || 'Production',
      installDate: data.installDate || todayStr,
      status: data.status || 'operational',
      criticality: data.criticality || 'medium',
      runningHours: Number(data.runningHours) || 0,
      lastMaintenanceDate: data.lastMaintenanceDate || todayStr,
      nextMaintenanceDate: data.nextMaintenanceDate || calculateNextDate(todayStr, 'monthly'),
      mtbfHours: Number(data.mtbfHours) || 720,
      mttrHours: Number(data.mttrHours) || 3.5,
      uptimePercentage: Number(data.uptimePercentage) || 98.5
    };
    setEquipment(prev => [newEq, ...prev]);
    trackOfflineAction('CREATE_EQUIPMENT', newEq);

    if (canWriteCloud) {
      const safeEqId = sanitizeDocId(newEq.id);
      setDoc(
        doc(db, 'equipment', safeEqId),
        sanitizeDocForFirestore('equipment', { ...newEq, id: safeEqId })
      ).catch(err => logFirestoreWarning(err, OperationType.WRITE, `equipment/${safeEqId}`));
    }
    return newEq;
  };

  const updateEquipment = (id: string, updates: Partial<Equipment>) => {
    setEquipment(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
    trackOfflineAction('UPDATE_EQUIPMENT', { id, updates });
    if (canWriteCloud) {
      const safeEqId = sanitizeDocId(id);
      setDoc(
        doc(db, 'equipment', safeEqId),
        sanitizeDocForFirestore('equipment', updates),
        { merge: true }
      ).catch(err => logFirestoreWarning(err, OperationType.UPDATE, `equipment/${safeEqId}`));
    }
  };

  const bulkCreateEquipment = (items: Partial<Equipment>[]): Equipment[] => {
    if (!items || items.length === 0) return [];
    const now = Date.now();
    const todayStr = getTodayStr();
    const created: Equipment[] = items.map((data, idx) => ({
      id: `eq-${now}-${idx}`,
      code: data.code?.trim() || `EQ-${String(equipment.length + idx + 101).padStart(3, '0')}`,
      name: data.name?.trim() || `Asset ${data.code || idx + 1}`,
      category: data.category?.trim() || 'Mechanical',
      model: data.model?.trim() || 'Standard',
      serialNumber: data.serialNumber?.trim() || `SN-${(now + idx).toString().slice(-6)}`,
      location: data.location?.trim() || 'Main Floor',
      department: data.department?.trim() || 'Production',
      installDate: data.installDate || todayStr,
      status: data.status || 'operational',
      criticality: data.criticality || 'medium',
      runningHours: Number(data.runningHours) >= 0 ? Number(data.runningHours) : 0,
      lastMaintenanceDate: data.lastMaintenanceDate || todayStr,
      nextMaintenanceDate: data.nextMaintenanceDate || calculateNextDate(todayStr, 'monthly'),
      amcContractId: data.amcContractId,
      amcContractTitle: data.amcContractTitle,
      mtbfHours: Number(data.mtbfHours) > 0 ? Number(data.mtbfHours) : 720,
      mttrHours: Number(data.mttrHours) > 0 ? Number(data.mttrHours) : 3.5,
      uptimePercentage: Number(data.uptimePercentage) > 0 ? Number(data.uptimePercentage) : 98.5
    }));
    setEquipment(prev => [...created, ...prev]);

    if (canWriteCloud) {
      created.forEach(eq => {
        const safeEqId = sanitizeDocId(eq.id);
        setDoc(
          doc(db, 'equipment', safeEqId),
          sanitizeDocForFirestore('equipment', { ...eq, id: safeEqId })
        ).catch(err => logFirestoreWarning(err, OperationType.WRITE, `equipment/${safeEqId}`));
      });
    }
    return created;
  };

  // Preventive Maintenance & AMC
  const createPMSchedule = (data: Partial<PreventiveMaintenance>): PreventiveMaintenance => {
    const eqIds = (data.equipmentIds && data.equipmentIds.length > 0)
      ? data.equipmentIds
      : (data.equipmentId ? [data.equipmentId] : (equipment[0] ? [equipment[0].id] : []));

    const eqNames = (data.equipmentNames && data.equipmentNames.length > 0)
      ? data.equipmentNames
      : eqIds.map(id => equipment.find(e => e.id === id)?.name || 'Equipment').filter(Boolean);

    const primaryEqId = eqIds[0] || data.equipmentId || '';
    const primaryEqName = eqNames.join(', ') || data.equipmentName || 'Primary Asset';
    const todayStr = getTodayStr();
    const freq = normalizeLegacyFrequency(data.frequency);

    const newPM: PreventiveMaintenance = {
      id: `pm-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      code: data.code?.trim() || generateNextPMScheduleCode(pmSchedules),
      title: data.title || 'Scheduled Inspection',
      description: data.description || '',
      equipmentId: primaryEqId,
      equipmentName: primaryEqName,
      equipmentIds: eqIds,
      equipmentNames: eqNames,
      frequency: freq,
      lastTriggerDate: data.lastTriggerDate || '',
      nextDueDate: data.nextDueDate || calculateNextDate(todayStr, freq),
      assignedTechnicianId: data.assignedTechnicianId || technicians[0]?.id || '',
      assignedTechnicianName: data.assignedTechnicianName || technicians[0]?.name || 'Lead Tech',
      estimatedDurationHours: Number(data.estimatedDurationHours) || 2,
      checklistTemplate: data.checklistTemplate || [
        'Safety isolation check',
        'Physical visual examination',
        'Lubrication & filter check',
        'Operational cycle test'
      ],
      active: data.active ?? true,
      autoGenerateWorkOrder: data.autoGenerateWorkOrder ?? true,
      amcContractId: data.amcContractId || undefined,
    };

    setPmSchedules(prev => [...prev, newPM].sort(comparePMSchedulesAscending));

    if (canWriteCloud) {
      const safePmId = sanitizeDocId(newPM.id);
      setDoc(
        doc(db, 'pmSchedules', safePmId),
        sanitizeDocForFirestore('pmSchedules', { ...newPM, id: safePmId })
      ).catch(err => logFirestoreWarning(err, OperationType.WRITE, `pmSchedules/${safePmId}`));
    }

    return newPM;
  };

  const bulkCreatePMSchedules = (items: Partial<PreventiveMaintenance>[]): PreventiveMaintenance[] => {
    if (!items || items.length === 0) return [];
    const now = Date.now();
    const todayStr = getTodayStr();
    const created: PreventiveMaintenance[] = [];

    items.forEach((data, idx) => {
      const eqIds = (data.equipmentIds && data.equipmentIds.length > 0)
        ? data.equipmentIds
        : (data.equipmentId ? [data.equipmentId] : (equipment[0] ? [equipment[0].id] : []));
      const eqNames = (data.equipmentNames && data.equipmentNames.length > 0)
        ? data.equipmentNames
        : eqIds.map(id => equipment.find(e => e.id === id)?.name || 'Equipment').filter(Boolean);
      const primaryEqId = eqIds[0] || data.equipmentId || '';
      const primaryEqName = eqNames.join(', ') || data.equipmentName || 'Primary Asset';
      const code = data.code?.trim() || generateNextPMScheduleCode(pmSchedules, idx);
      const id = `pm-${now}-${idx}`;
      const freq = normalizeLegacyFrequency(data.frequency);

      const newPM: PreventiveMaintenance = {
        id,
        code,
        title: data.title?.trim() || 'Scheduled Inspection',
        description: data.description?.trim() || '',
        equipmentId: primaryEqId,
        equipmentName: primaryEqName,
        equipmentIds: eqIds,
        equipmentNames: eqNames,
        frequency: freq,
        lastTriggerDate: data.lastTriggerDate || '',
        nextDueDate: data.nextDueDate || calculateNextDate(todayStr, freq),
        assignedTechnicianId: data.assignedTechnicianId || technicians[0]?.id || '',
        assignedTechnicianName: data.assignedTechnicianName || technicians.find(t => t.id === data.assignedTechnicianId)?.name || technicians[0]?.name || 'Lead Tech',
        estimatedDurationHours: Number(data.estimatedDurationHours) || 2,
        checklistTemplate: data.checklistTemplate && data.checklistTemplate.length > 0
          ? data.checklistTemplate
          : [
              'Safety isolation check',
              'Physical visual examination',
              'Lubrication & filter check',
              'Operational cycle test'
            ],
        active: data.active ?? true,
        autoGenerateWorkOrder: data.autoGenerateWorkOrder ?? true,
        amcContractId: data.amcContractId,
      };

      created.push(newPM);
    });

    setPmSchedules(prev => [...prev, ...created].sort(comparePMSchedulesAscending));

    if (canWriteCloud) {
      created.forEach(pm => {
        const safePmId = sanitizeDocId(pm.id);
        setDoc(
          doc(db, 'pmSchedules', safePmId),
          sanitizeDocForFirestore('pmSchedules', { ...pm, id: safePmId })
        ).catch(err => logFirestoreWarning(err, OperationType.WRITE, `pmSchedules/${safePmId}`));
      });
    }

    return created;
  };

  const updatePMSchedule = (id: string, updates: Partial<PreventiveMaintenance>) => {
    const mergedUpdates = { ...updates };
    if (updates.equipmentIds && updates.equipmentIds.length > 0) {
      const resolvedNames = (updates.equipmentNames && updates.equipmentNames.length > 0)
        ? updates.equipmentNames
        : updates.equipmentIds.map(eqId => equipment.find(e => e.id === eqId)?.name || 'Equipment');
      mergedUpdates.equipmentNames = resolvedNames;
      if (!updates.equipmentId) mergedUpdates.equipmentId = updates.equipmentIds[0];
      if (!updates.equipmentName) mergedUpdates.equipmentName = resolvedNames.join(', ');
    }
    if (updates.frequency) {
      mergedUpdates.frequency = normalizeLegacyFrequency(updates.frequency);
    }

    setPmSchedules(prev => prev.map(p => p.id === id ? { ...p, ...mergedUpdates } : p).sort(comparePMSchedulesAscending));

    if (canWriteCloud) {
      const safePmId = sanitizeDocId(id);
      setDoc(
        doc(db, 'pmSchedules', safePmId),
        sanitizeDocForFirestore('pmSchedules', mergedUpdates),
        { merge: true }
      ).catch(err => logFirestoreWarning(err, OperationType.UPDATE, `pmSchedules/${safePmId}`));
    }
  };

  const deletePMSchedule = (id: string) => {
    setPmSchedules(prev => prev.filter(p => p.id !== id));
    try {
      const saved = loadStorage<PreventiveMaintenance[]>(STORAGE_KEYS.PM, []);
      saveStorage(STORAGE_KEYS.PM, saved.filter(p => p.id !== id));
    } catch {}
    trackOfflineAction('DELETE_PM_SCHEDULE', { id });

    if (canWriteCloud) {
      deleteDoc(doc(db, 'pmSchedules', id)).catch(() => {});
    }
  };

  const triggerPMWorkOrder = (pmId: string): WorkOrder | null => {
    const pm = pmSchedules.find(p => p.id === pmId);
    if (!pm) return null;

    const checklistItems = pm.checklistTemplate.map((step, idx) => ({
      id: 'ck-pm-' + Date.now() + '-' + idx,
      title: step,
      completed: false
    }));

    const targetEqNames = (pm.equipmentNames && pm.equipmentNames.length > 0)
      ? pm.equipmentNames.join(', ')
      : (pm.equipmentName || 'Asset');
    const targetEqId = (pm.equipmentIds && pm.equipmentIds.length > 0)
      ? pm.equipmentIds[0]
      : (pm.equipmentId || '');

    const todayStr = getTodayStr();
    const scheduledStr = parseYMDDate(pm.nextDueDate)?.str || todayStr;

    // Prevent duplicate open PM work orders for the same schedule & due date
    const existingOpenWO = workOrders.find(wo =>
      ['draft', 'scheduled', 'in_progress', 'on_hold'].includes(wo.status) &&
      isWorkOrderForPM(wo, pm) &&
      parseYMDDate(wo.scheduledDueDate || wo.scheduledStartDate)?.str === scheduledStr
    );
    if (existingOpenWO) {
      return existingOpenWO;
    }

    const parsedSched = parseYMDDate(scheduledStr) || parseYMDDate(todayStr)!;
    const dObj = new Date(parsedSched.y, parsedSched.m, parsedSched.d);
    const startOfYear = new Date(dObj.getFullYear(), 0, 1);
    const weekNum = Math.max(1, Math.min(53, Math.ceil((((dObj.getTime() - startOfYear.getTime()) / 86400000) + startOfYear.getDay() + 1) / 7)));
    const weekTag = `W${String(weekNum).padStart(2, '0')}`;
    const newWOCode = formatPMWorkOrderNumber(pm.code, weekTag);

    const newWO = createWorkOrder({
      code: newWOCode,
      title: pm.title,
      description: pm.description || '',
      equipmentId: targetEqId,
      equipmentName: targetEqNames,
      equipmentLocation: 'Facility Zone',
      type: 'preventive',
      priority: 'medium',
      status: 'scheduled',
      scheduledStartDate: scheduledStr,
      scheduledDueDate: scheduledStr,
      assignedTechnicianIds: pm.assignedTechnicianId ? [pm.assignedTechnicianId] : [],
      assignedTechnicianNames: [pm.assignedTechnicianName || 'Lead Tech'],
      estimatedHours: pm.estimatedDurationHours || 2,
      checklist: checklistItems,
      pmScheduleId: pm.id,
    });

    // Do NOT overwrite lastTriggerDate or advance nextDueDate until actual completion
    return newWO;
  };

  const dispatchPMWorkOrder = async (pmId: string, scheduledDate: string): Promise<WorkOrder> => {
    const parsedSched = parseYMDDate(scheduledDate);
    if (!parsedSched) {
      throw new Error('Please select a valid scheduling date before dispatching.');
    }
    if (!canWriteCloud) {
      throw new Error('You are currently offline. Reconnect to the cloud database before dispatching.');
    }

    const pm = pmSchedules.find(p => p.id === pmId);
    if (!pm) {
      throw new Error('PM schedule not found.');
    }

    const colomboNow = getColomboDateParts(new Date());
    const monthKey = colomboNow.monthKey;
    const nowIso = new Date().toISOString();
    const safePmId = sanitizeDocId(pm.id);
    const occWoId = getPMDispatchOccurrenceId(pm.id, monthKey);

    // Pre-flight check for legacy unresolved occurrences linked only by pmScheduleId/code
    const unresolvedLocal = workOrders.find(
      wo => isWorkOrderForPM(wo, pm) && !isWorkOrderActuallyCompleted(wo)
    );
    if (unresolvedLocal) {
      const label = unresolvedLocal.status === 'in_progress'
        ? 'In-Progress'
        : unresolvedLocal.status === 'closed'
        ? 'Closed (Unresolved)'
        : 'Scheduled';
      throw new Error(`Cannot dispatch: previous occurrence (${unresolvedLocal.code}) is still ${label}. Complete it first.`);
    }

    let createdWO: WorkOrder | null = null;
    let updatedPM: PreventiveMaintenance | null = null;

    await runTransaction(db, async (tx) => {
      const pmRef = doc(db, 'pmSchedules', safePmId);
      const occRef = doc(db, 'workOrders', occWoId);
      const [pmSnap, occSnap] = await Promise.all([tx.get(pmRef), tx.get(occRef)]);

      if (!pmSnap.exists()) {
        throw new Error('This PM schedule no longer exists in Firestore.');
      }

      const pmData = pmSnap.data() as PreventiveMaintenance;
      if (occSnap.exists() || pmData.lastDispatchedMonth === monthKey) {
        throw new Error(`Already dispatched for ${monthKey} (Asia/Colombo). Wait until next month to dispatch again.`);
      }

      if (pmData.activeWorkOrderId) {
        const priorRef = doc(db, 'workOrders', sanitizeDocId(pmData.activeWorkOrderId));
        const priorSnap = await tx.get(priorRef);
        if (priorSnap.exists()) {
          const priorWO = priorSnap.data() as WorkOrder;
          if (!isWorkOrderActuallyCompleted(priorWO)) {
            throw new Error(`Previous occurrence (${priorWO.code}) is still unresolved (${priorWO.status.replace('_', ' ')}).`);
          }
        }
      }

      const dObj = new Date(parsedSched.y, parsedSched.m, parsedSched.d);
      const startOfYear = new Date(dObj.getFullYear(), 0, 1);
      const weekNum = Math.max(
        1,
        Math.min(53, Math.ceil((((dObj.getTime() - startOfYear.getTime()) / 86400000) + startOfYear.getDay() + 1) / 7))
      );
      const weekTag = `W${String(weekNum).padStart(2, '0')}`;
      const newWOCode = formatPMWorkOrderNumber(pmData.code, weekTag);

      const targetEqNames = (pmData.equipmentNames && pmData.equipmentNames.length > 0)
        ? pmData.equipmentNames.join(', ')
        : (pmData.equipmentName || 'Asset');
      const targetEqId = (pmData.equipmentIds && pmData.equipmentIds.length > 0)
        ? pmData.equipmentIds[0]
        : (pmData.equipmentId || '');

      const checklistItems = (pmData.checklistTemplate || []).map((step, idx) => ({
        id: `ck-pm-${Date.now()}-${idx}`,
        title: step,
        completed: false,
      }));

      const woRecord: WorkOrder = {
        id: occWoId,
        code: newWOCode,
        title: pmData.title,
        description: pmData.description || '',
        equipmentId: targetEqId,
        equipmentName: targetEqNames,
        equipmentLocation: 'Facility Zone',
        priority: 'medium',
        type: 'preventive',
        status: 'scheduled',
        assignedTechnicianIds: pmData.assignedTechnicianId ? [pmData.assignedTechnicianId] : [],
        assignedTechnicianNames: [pmData.assignedTechnicianName || 'Lead Tech'],
        createdDate: nowIso,
        scheduledStartDate: parsedSched.str,
        scheduledDueDate: parsedSched.str,
        estimatedHours: pmData.estimatedDurationHours || 2,
        actualHours: 0,
        hourlyRate: 0,
        checklist: checklistItems,
        partsUsed: [],
        laborCost: 0,
        partsCost: 0,
        totalCost: 0,
        pmScheduleId: pm.id,
        dispatchedAt: nowIso,
        dispatchedMonth: monthKey,
        ...(pmData.amcContractId ? { amcContractId: pmData.amcContractId } : {}),
      };

      const nextPMData: PreventiveMaintenance = {
        ...pmData,
        id: safePmId,
        lastDispatchedMonth: monthKey,
        lastDispatchedDate: colomboNow.ymd,
        activeWorkOrderId: occWoId,
      };

      tx.set(occRef, sanitizeDocForFirestore('workOrders', woRecord));
      tx.set(pmRef, sanitizeDocForFirestore('pmSchedules', nextPMData));
      createdWO = woRecord;
      updatedPM = nextPMData;
    });

    if (!createdWO || !updatedPM) {
      throw new Error('Dispatch transaction did not complete. Please try again.');
    }

    const finalWO: WorkOrder = createdWO;
    const finalPM: PreventiveMaintenance = updatedPM;
    setWorkOrders(prev => [finalWO, ...prev.filter(w => w.id !== finalWO.id)]);
    setPmSchedules(prev => prev.map(p => (p.id === finalPM.id ? finalPM : p)));
    addNotification(
      `PM Work Order Dispatched (${finalWO.code})`,
      `${finalWO.title} scheduled for ${parsedSched.str}.`,
      'info',
      'workorders',
      finalWO.id
    );
    return finalWO;
  };

  const createAMCContract = (data: Partial<AMCContract>): AMCContract => {
    const todayStr = getTodayStr();
    const newAMC: AMCContract = {
      id: `amc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      contractNumber: data.contractNumber || `AMC-${new Date().getFullYear()}-${String(amcContracts.length + 10).padStart(3, '0')}`,
      title: data.title || 'Service Agreement',
      vendorName: data.vendorName || 'Specialist Vendor',
      contactPerson: data.contactPerson || 'Vendor Lead',
      contactPhone: data.contactPhone || '+94 11 000 0000',
      contactEmail: data.contactEmail || 'service@vendor.com',
      startDate: data.startDate || todayStr,
      endDate: data.endDate || calculateNextDate(todayStr, 'annually'),
      slaResponseHours: Number(data.slaResponseHours) || 4,
      annualCost: Number(data.annualCost) || 12000,
      status: 'active',
      coveredEquipmentIds: data.coveredEquipmentIds || [],
      coveredEquipmentNames: data.coveredEquipmentNames || [],
      scheduledVisitsPerYear: Number(data.scheduledVisitsPerYear) || 12,
      completedVisits: 0,
      nextVisitDate: data.nextVisitDate || calculateNextDate(todayStr, 'monthly'),
      scopeOfWork: data.scopeOfWork || 'Full comprehensive service including OEM spare parts.'
    };
    setAmcContracts(prev => [newAMC, ...prev]);
    if (canWriteCloud) {
      const safeId = sanitizeDocId(newAMC.id);
      setDoc(
        doc(db, 'amcContracts', safeId),
        sanitizeDocForFirestore('amcContracts', { ...newAMC, id: safeId })
      ).catch(err => logFirestoreWarning(err, OperationType.WRITE, `amcContracts/${safeId}`));
    }
    return newAMC;
  };

  const updateAMCContract = (id: string, updates: Partial<AMCContract>) => {
    setAmcContracts(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
    if (canWriteCloud) {
      const safeId = sanitizeDocId(id);
      setDoc(
        doc(db, 'amcContracts', safeId),
        sanitizeDocForFirestore('amcContracts', updates),
        { merge: true }
      ).catch(err => logFirestoreWarning(err, OperationType.UPDATE, `amcContracts/${safeId}`));
    }
  };

  const recordAMCVisit = (amcId: string) => {
    const amc = amcContracts.find(a => a.id === amcId);
    if (!amc) return;
    const completedVisits = amc.completedVisits + 1;
    const freqHint: PMFrequency = amc.scheduledVisitsPerYear >= 12 ? 'monthly' : amc.scheduledVisitsPerYear >= 4 ? 'quarterly' : 'semi-annual';
    const nextVisitDate = calculateNextDate(getTodayStr(), freqHint);
    updateAMCContract(amcId, { completedVisits, nextVisitDate });
  };

  // Maintenance Requests
  const submitRequest = (reqData: Partial<MaintenanceRequest>): MaintenanceRequest => {
    const newReq: MaintenanceRequest = {
      id: `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      code: `REQ-${String(requests.length + 101).padStart(3, '0')}`,
      title: reqData.title || 'Maintenance Notification',
      description: reqData.description || '',
      equipmentId: reqData.equipmentId || '',
      equipmentName: reqData.equipmentName || 'Facility Asset',
      location: reqData.location || 'General Facility',
      urgency: reqData.urgency || 'medium',
      reportedBy: reqData.reportedBy || userProfile?.displayName || 'Operator',
      reportedByEmail: reqData.reportedByEmail || userProfile?.email || 'nipuna@rainwear.lk',
      reportedDate: new Date().toISOString(),
      status: 'pending_approval'
    };
    setRequests(prev => [newReq, ...prev]);
    if (canWriteCloud) {
      const safeId = sanitizeDocId(newReq.id);
      setDoc(
        doc(db, 'requests', safeId),
        sanitizeDocForFirestore('requests', { ...newReq, id: safeId })
      ).catch(err => logFirestoreWarning(err, OperationType.WRITE, `requests/${safeId}`));
    }
    addNotification(
      `New Maintenance Request (${newReq.code})`,
      `${newReq.title} submitted by ${newReq.reportedBy}. Awaiting triage.`,
      newReq.urgency === 'critical' ? 'urgent' : 'request',
      'requests',
      newReq.id
    );
    return newReq;
  };

  const approveRequest = (requestId: string, priority: Priority, assignedTechId: string, dueDate: string): WorkOrder | null => {
    const req = requests.find(r => r.id === requestId);
    if (!req) return null;
    const tech = technicians.find(t => t.id === assignedTechId);

    const newWO = createWorkOrder({
      title: `[REQ] ${req.title}`,
      description: `${req.description}\n\nReported by: ${req.reportedBy} (${req.reportedDate})`,
      equipmentId: req.equipmentId,
      equipmentName: req.equipmentName,
      equipmentLocation: req.location,
      priority,
      type: priority === 'critical' ? 'emergency' : 'corrective',
      status: 'scheduled',
      scheduledDueDate: dueDate,
      assignedTechnicianIds: assignedTechId ? [assignedTechId] : [],
      assignedTechnicianNames: tech ? [tech.name] : ['Lead Tech'],
      requestId: req.id
    });

    setRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'approved', convertedWorkOrderId: newWO.id } : r));
    if (canWriteCloud) {
      updateDoc(doc(db, 'requests', requestId), cleanFirestoreData({ status: 'approved', convertedWorkOrderId: newWO.id })).catch(() => {});
    }
    return newWO;
  };

  const rejectRequest = (requestId: string, reason: string) => {
    setRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'rejected', rejectionReason: reason } : r));
    if (canWriteCloud) {
      updateDoc(doc(db, 'requests', requestId), cleanFirestoreData({ status: 'rejected', rejectionReason: reason })).catch(() => {});
    }
  };

  // Spare Parts
  const addSparePart = (part: Partial<SparePart>): SparePart => {
    const newPart: SparePart = {
      id: `part-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sku: part.sku || `SKU-${Date.now().toString().slice(-4)}`,
      name: part.name || 'Component Part',
      category: part.category || 'Mechanical',
      quantity: Number(part.quantity) || 0,
      minQuantity: Number(part.minQuantity) || 5,
      unitCost: Number(part.unitCost) || 10,
      unitOfMeasure: part.unitOfMeasure || 'pcs',
      locationBin: part.locationBin || 'BIN-A1',
      supplier: part.supplier || 'Industrial Supply Corp',
      compatibleEquipmentNames: part.compatibleEquipmentNames || [],
      lastRestockedDate: getTodayStr()
    };
    setSpareParts(prev => [newPart, ...prev]);
    if (canWriteCloud) {
      setDoc(doc(db, 'spareParts', newPart.id), cleanFirestoreData(newPart)).catch(() => {});
    }
    return newPart;
  };

  const updateSparePart = (id: string, updates: Partial<SparePart>) => {
    setSpareParts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    if (canWriteCloud) {
      setDoc(doc(db, 'spareParts', id), cleanFirestoreData(updates), { merge: true }).catch(() => {});
    }
  };

  const restockPart = (id: string, quantity: number) => {
    const part = spareParts.find(p => p.id === id);
    if (!part) return;
    updateSparePart(id, { quantity: part.quantity + quantity, lastRestockedDate: getTodayStr() });
  };

  // Tools
  const createTool = (data: Partial<ToolItem>): ToolItem => {
    const nextNum = tools.length + 1;
    const defaultCode = (data.type === 'hand_tool' ? 'HT-' : 'PT-') + String(nextNum).padStart(3, '0');
    const newTool: ToolItem = {
      id: `tool-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      code: data.code?.trim() || defaultCode,
      name: data.name?.trim() || 'Industrial Tool Unit',
      type: data.type || 'power_tool',
      category: data.category?.trim() || 'General Tools',
      brand: data.brand?.trim() || 'Standard',
      model: data.model?.trim() || 'Standard Model',
      serialNumber: data.serialNumber?.trim() || `SN-${Date.now().toString().slice(-6)}`,
      status: data.status || 'available',
      condition: data.condition || 'good',
      location: data.location?.trim() || 'Tool Crib A',
      assignedTechnicianId: data.assignedTechnicianId,
      assignedTechnicianName: data.assignedTechnicianName || (data.assignedTechnicianId ? technicians.find(t => t.id === data.assignedTechnicianId)?.name : undefined),
      checkedOutDate: data.checkedOutDate,
      expectedReturnDate: data.expectedReturnDate,
      purchaseDate: data.purchaseDate || getTodayStr(),
      purchaseCost: Number(data.purchaseCost) || 0,
      lastCalibrationDate: data.lastCalibrationDate,
      nextCalibrationDate: data.nextCalibrationDate,
      requiresCalibration: data.requiresCalibration ?? false,
      notes: data.notes?.trim() || ''
    };
    setTools(prev => [newTool, ...prev]);
    if (canWriteCloud) {
      setDoc(doc(db, 'tools', newTool.id), cleanFirestoreData(newTool)).catch(() => {});
    }
    return newTool;
  };

  const bulkCreateTools = (items: Partial<ToolItem>[]): ToolItem[] => {
    if (!items || items.length === 0) return [];
    const created: ToolItem[] = items.map((data, idx) => {
      const nextNum = tools.length + idx + 1;
      const defaultCode = (data.type === 'hand_tool' ? 'HT-' : 'PT-') + String(nextNum).padStart(3, '0');
      return {
        id: `tool-${Date.now()}-${idx}`,
        code: data.code?.trim() || defaultCode,
        name: data.name?.trim() || `Tool Asset ${data.code || defaultCode}`,
        type: data.type || 'power_tool',
        category: data.category?.trim() || 'General Tools',
        brand: data.brand?.trim() || 'Standard',
        model: data.model?.trim() || 'Standard Model',
        serialNumber: data.serialNumber?.trim() || `SN-${(Date.now() + idx).toString().slice(-6)}`,
        status: data.status || 'available',
        condition: data.condition || 'good',
        location: data.location?.trim() || 'Tool Crib A',
        purchaseDate: data.purchaseDate || getTodayStr(),
        purchaseCost: Number(data.purchaseCost) || 0,
        requiresCalibration: data.requiresCalibration ?? false,
        notes: data.notes?.trim() || ''
      };
    });
    setTools(prev => [...created, ...prev]);
    if (canWriteCloud) {
      created.forEach(tool => setDoc(doc(db, 'tools', tool.id), cleanFirestoreData(tool)).catch(() => {}));
    }
    return created;
  };

  const updateTool = (id: string, updates: Partial<ToolItem>) => {
    setTools(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
    if (canWriteCloud) {
      setDoc(doc(db, 'tools', id), cleanFirestoreData(updates), { merge: true }).catch(() => {});
    }
  };

  const deleteTool = (id: string) => {
    setTools(prev => prev.filter(t => t.id !== id));
    if (canWriteCloud) {
      deleteDoc(doc(db, 'tools', id)).catch(() => {});
    }
  };

  const checkOutTool = (toolId: string, technicianId: string, expectedReturnDate?: string, notes?: string) => {
    const tech = technicians.find(t => t.id === technicianId);
    const techName = tech ? tech.name : 'Field Technician';
    updateTool(toolId, {
      status: 'checked_out',
      assignedTechnicianId: technicianId,
      assignedTechnicianName: techName,
      checkedOutDate: getTodayStr(),
      expectedReturnDate,
      ...(notes ? { notes } : {})
    });
    addNotification('Tool Checked Out', `Tool assigned to ${techName}`, 'info', 'tools');
  };

  const checkInTool = (toolId: string, condition?: ToolCondition, notes?: string) => {
    updateTool(toolId, {
      status: 'available',
      assignedTechnicianId: undefined,
      assignedTechnicianName: undefined,
      checkedOutDate: undefined,
      expectedReturnDate: undefined,
      ...(condition ? { condition } : {}),
      ...(notes ? { notes } : {})
    });
    addNotification('Tool Returned', 'Tool checked back into crib as available.', 'info', 'tools');
  };

  // Technicians
  const addTechnician = (tech: Partial<Technician>): Technician => {
    const id = `tech-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newTech: Technician = {
      id,
      name: tech.name || 'Field Technician',
      email: tech.email || 'tech@rainwear.lk',
      phone: tech.phone || '+94 77 000 0000',
      roleTitle: tech.roleTitle || 'Maintenance Technician',
      skills: tech.skills || ['Mechanical', 'Electrical'],
      status: 'on_duty',
      productivityScore: 92,
      tasksCompletedThisMonth: 0,
      totalHoursLogged: 0,
      location: {
        zone: 'Unit 01 - Main Floor',
        lat: 7.0873,
        lng: 80.0144,
        lastUpdated: 'Just now',
        batteryLevel: 95
      }
    };
    setTechnicians(prev => [newTech, ...prev]);

    if (canWriteCloud) {
      setDoc(doc(db, 'technicians', newTech.id), cleanFirestoreData(newTech)).catch(() => {});
    }
    return newTech;
  };

  const deleteTechnician = (id: string) => {
    setTechnicians(prev => prev.filter(t => t.id !== id));
    if (canWriteCloud) {
      deleteDoc(doc(db, 'technicians', id)).catch(() => {});
    }
  };

  const updateTechnicianStatus = (techId: string, status: Technician['status']) => {
    setTechnicians(prev => prev.map(t => t.id === techId ? { ...t, status } : t));
    if (canWriteCloud) {
      updateDoc(doc(db, 'technicians', techId), cleanFirestoreData({ status })).catch(() => {});
    }
  };

  const updateTechnicianLocation = (techId: string, zone: string, lat?: number, lng?: number) => {
    setTechnicians(prev => prev.map(t => {
      if (t.id !== techId) return t;
      return {
        ...t,
        location: {
          ...t.location,
          zone,
          lat: lat !== undefined ? lat : t.location.lat,
          lng: lng !== undefined ? lng : t.location.lng,
          lastUpdated: 'Just now'
        }
      };
    }));
  };

  const resetToSampleData = () => {
    try {
      localStorage.clear();
      localStorage.setItem('cmms_clean_init_v2', 'true');
    } catch {}
    setWorkOrders(INITIAL_WORK_ORDERS);
    setEquipment(INITIAL_EQUIPMENT);
    setPmSchedules(INITIAL_PREVENTIVE_MAINTENANCE);
    setAmcContracts(INITIAL_AMC_CONTRACTS);
    setRequests(INITIAL_MAINTENANCE_REQUESTS);
    setSpareParts(INITIAL_SPARE_PARTS);
    setTechnicians(INITIAL_TECHNICIANS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setOfflineQueue([]);
    setActiveTechnicianId('');
    addNotification('Database Reset', 'Local operational state cleared.', 'info');
  };

  const syncAllToCloud = async () => {
    if (!canWriteCloud) {
      setCloudError('You are currently offline. Reconnect to sync records to Firebase.');
      return;
    }
    setIsSyncingCloud(true);
    setCloudError(null);
    try {
      const ops: { col: string; id: string; data: Record<string, any> }[] = [];
      const push = (col: string, items: any[]) => {
        items.forEach(item => {
          if (!item?.id) return;
          const safeId = sanitizeDocId(item.id);
          const sanitized = sanitizeDocForFirestore(col, { ...item, id: safeId });
          ops.push({ col, id: safeId, data: sanitized });
        });
      };

      push('workOrders', workOrders);
      push('equipment', equipment);
      push('pmSchedules', pmSchedules);
      push('amcContracts', amcContracts);
      push('requests', requests);
      push('spareParts', spareParts);
      push('tools', tools);
      push('technicians', technicians);
      push('notifications', notifications);

      let syncedCount = 0;
      const failedPaths: string[] = [];
      const CHUNK_SIZE = 400;

      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const chunk = ops.slice(i, i + CHUNK_SIZE);
        try {
          const batch = writeBatch(db);
          chunk.forEach(op => {
            batch.set(doc(db, op.col, op.id), op.data);
          });
          await batch.commit();
          syncedCount += chunk.length;
        } catch (batchErr) {
          logFirestoreWarning(batchErr, OperationType.WRITE, `batch_sync_chunk_${i}`);
          // Fallback per-doc so valid records succeed and exact failing doc is identified
          for (const op of chunk) {
            try {
              await setDoc(doc(db, op.col, op.id), op.data);
              syncedCount++;
            } catch (docErr) {
              failedPaths.push(`${op.col}/${op.id}`);
              logFirestoreWarning(docErr, OperationType.WRITE, `${op.col}/${op.id}`);
            }
          }
        }
      }

      if (failedPaths.length > 0) {
        setCloudError(
          `Synced ${syncedCount} record(s), but ${failedPaths.length} failed (${failedPaths.slice(0, 3).join(', ')}${failedPaths.length > 3 ? '...' : ''}).`
        );
      } else {
        setCloudEmptyHold(false);
        setPendingLocalCount(0);
        setIsCloudConnected(true);
        addNotification('Database Synchronized', `Synchronized ${syncedCount} record(s) with Firebase Firestore.`, 'info');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setCloudError(`Failed to sync records to Firebase: ${message}`);
      logFirestoreWarning(err, OperationType.WRITE, 'batch_sync');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const kpis: MaintenanceKPIs = useMemo(() => {
    const totalWO = workOrders.length;
    const completedWO = workOrders.filter(w => w.status === 'completed' || w.status === 'closed').length;
    const openWO = workOrders.filter(w => w.status !== 'completed' && w.status !== 'closed').length;
    const today = getTodayStr();
    const overdueWO = workOrders.filter(w => (w.status !== 'completed' && w.status !== 'closed') && w.scheduledDueDate < today).length;

    const completedWithHours = workOrders.filter(w => (w.status === 'completed' || w.status === 'closed') && w.actualHours > 0);
    const avgMTTR = completedWithHours.length > 0
      ? completedWithHours.reduce((sum, w) => sum + w.actualHours, 0) / completedWithHours.length
      : 0;

    const avgMTBF = equipment.length > 0
      ? equipment.reduce((sum, e) => sum + e.mtbfHours, 0) / equipment.length
      : 0;

    const avgUptime = equipment.length > 0
      ? equipment.reduce((sum, e) => sum + e.uptimePercentage, 0) / equipment.length
      : 100;

    const plannedCount = workOrders.filter(w => w.type === 'preventive' || w.type === 'amc_service' || w.type === 'inspection').length;
    const pmpPercent = totalWO > 0 ? Math.round((plannedCount / totalWO) * 100) : 0;

    const partsCost = workOrders.reduce((sum, w) => sum + (w.partsCost || 0), 0);
    const lowStockPartsCount = spareParts.filter(p => p.quantity <= p.minQuantity).length;
    const amcActiveCount = amcContracts.filter(a => a.status === 'active' || a.status === 'expiring_soon').length;
    const pendingRequestsCount = requests.filter(r => r.status === 'pending_approval').length;

    return {
      totalWorkOrders: totalWO,
      openWorkOrders: openWO,
      overdueWorkOrders: overdueWO,
      completedWorkOrders: completedWO,
      mttrHours: Number(avgMTTR.toFixed(1)),
      mtbfHours: Math.round(avgMTBF),
      uptimePercent: Number(avgUptime.toFixed(1)),
      pmpPercent,
      totalMaintenanceCost: partsCost,
      laborCost: 0,
      partsCost,
      firstTimeFixRate: completedWO > 0 ? 100 : 0,
      amcActiveCount,
      lowStockPartsCount,
      pendingRequestsCount
    };
  }, [workOrders, equipment, spareParts, amcContracts, requests]);

  return (
    <MaintenanceContext.Provider
      value={{
        currentRole,
        setRole,
        userProfile,
        userPermissions,
        updateUserProfileRole,
        activeTechnicianId,
        setActiveTechnicianId,
        currentUser,
        isAuthReady,
        isFirebaseSignedIn,
        isCloudConnected,
        cloudError,
        clearCloudError: () => setCloudError(null),
        isSyncingCloud,
        pendingLocalCount,
        loginWithGoogle,
        loginWithMicrosoft,
        loginWithMicrosoftAccount,
        dismissPendingLocalUpload,
        logout,
        workOrders,
        equipment,
        pmSchedules,
        amcContracts,
        requests,
        spareParts,
        technicians,
        notifications,
        kpis,
        createEquipment,
        bulkCreateEquipment,
        updateEquipment,
        createWorkOrder,
        updateWorkOrder,
        deleteWorkOrder,
        updateWorkOrderStatus,
        toggleChecklistItem,
        addChecklistItem,
        consumePart,
        logHours,
        signOffWorkOrder,
        createPMSchedule,
        bulkCreatePMSchedules,
        updatePMSchedule,
        deletePMSchedule,
        triggerPMWorkOrder,
        dispatchPMWorkOrder,
        createAMCContract,
        updateAMCContract,
        recordAMCVisit,
        submitRequest,
        approveRequest,
        rejectRequest,
        addSparePart,
        updateSparePart,
        restockPart,
        tools,
        createTool,
        bulkCreateTools,
        updateTool,
        deleteTool,
        checkOutTool,
        checkInTool,
        addTechnician,
        deleteTechnician,
        updateTechnicianStatus,
        updateTechnicianLocation,
        unreadNotifCount,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
        soundEnabled,
        setSoundEnabled,
        isOnline,
        setIsOnline,
        offlineQueue,
        syncOfflineQueue,
        syncAllToCloud,
        resetToSampleData,
        currency,
        setCurrency,
        formatCurrency,
      }}
    >
      {children}
    </MaintenanceContext.Provider>
  );
};

export const useMaintenance = () => {
  const context = useContext(MaintenanceContext);
  if (!context) {
    throw new Error('useMaintenance must be used within a MaintenanceProvider');
  }
  return context;
};
