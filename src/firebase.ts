import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
} from 'firebase/auth';
import { initializeFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
  },
  firebaseConfig.firestoreDatabaseId
); /* CRITICAL: The app will break without this line */

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export const microsoftProvider = new OAuthProvider('microsoft.com');
microsoftProvider.setCustomParameters({
  prompt: 'select_account',
});
microsoftProvider.addScope('openid');
microsoftProvider.addScope('email');
microsoftProvider.addScope('profile');

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

/**
 * Strips all undefined and null properties recursively from objects and arrays,
 * preventing Firestore 'Unsupported field value: undefined' and optional-field rule denials.
 */
export function cleanFirestoreData<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj
      .filter(item => item !== undefined && item !== null)
      .map(item => cleanFirestoreData(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined && value !== null) {
        cleaned[key] = cleanFirestoreData(value);
      }
    }
    return cleaned as T;
  }
  return obj;
}

const COLLECTION_SCHEMA_RULES: Record<
  string,
  {
    allowedKeys: string[];
    stringMax?: Record<string, number>;
    requiredNonEmptyStrings?: Record<string, string>;
    listMax?: Record<string, number>;
    enums?: Record<string, string[]>;
    numbers?: string[];
    nonNegativeNumbers?: string[];
    booleans?: string[];
  }
> = {
  workOrders: {
    allowedKeys: [
      'id', 'code', 'title', 'description', 'equipmentId', 'equipmentName', 'equipmentLocation',
      'priority', 'type', 'status', 'assignedTechnicianIds', 'assignedTechnicianNames',
      'createdDate', 'scheduledStartDate', 'scheduledDueDate', 'actualStartDate',
      'actualCompletedDate', 'closedDate', 'estimatedHours', 'actualHours', 'hourlyRate',
      'checklist', 'partsUsed', 'laborCost', 'partsCost', 'totalCost', 'failureCause',
      'resolutionNotes', 'signedBy', 'signedAt', 'amcContractId', 'pmScheduleId',
      'requestId', 'offlineCreated', 'dispatchedAt', 'dispatchedMonth',
    ],
    stringMax: {
      id: 128, code: 64, title: 500, description: 4000, equipmentId: 128, equipmentName: 300,
      equipmentLocation: 160, createdDate: 40, scheduledStartDate: 40, scheduledDueDate: 40,
      actualStartDate: 40, actualCompletedDate: 40, closedDate: 40, failureCause: 300,
      resolutionNotes: 2000, signedBy: 160, signedAt: 40, amcContractId: 128,
      pmScheduleId: 128, requestId: 128, dispatchedAt: 40, dispatchedMonth: 10,
    },
    requiredNonEmptyStrings: { code: 'WO-001', title: 'Work Order' },
    listMax: { assignedTechnicianIds: 20, assignedTechnicianNames: 20, checklist: 100, partsUsed: 100 },
    enums: {
      status: ['draft', 'scheduled', 'in_progress', 'on_hold', 'completed', 'closed'],
      priority: ['low', 'medium', 'high', 'critical'],
      type: ['corrective', 'preventive', 'emergency', 'amc_service', 'inspection'],
    },
    numbers: ['estimatedHours', 'actualHours', 'hourlyRate', 'laborCost', 'partsCost', 'totalCost'],
    booleans: ['offlineCreated'],
  },
  equipment: {
    allowedKeys: [
      'id', 'code', 'name', 'category', 'model', 'serialNumber', 'location',
      'department', 'installDate', 'status', 'criticality', 'runningHours',
      'lastMaintenanceDate', 'nextMaintenanceDate', 'amcContractId', 'amcContractTitle',
      'mtbfHours', 'mttrHours', 'uptimePercentage',
    ],
    stringMax: {
      id: 128, code: 64, name: 200, category: 100, model: 120, serialNumber: 120,
      location: 120, department: 120, installDate: 40, lastMaintenanceDate: 40,
      nextMaintenanceDate: 40, amcContractId: 128, amcContractTitle: 200,
    },
    requiredNonEmptyStrings: { code: 'EQ-001', name: 'Equipment Asset' },
    enums: {
      status: ['operational', 'under_maintenance', 'breakdown', 'standby'],
      criticality: ['critical', 'high', 'medium', 'low'],
    },
    numbers: ['runningHours', 'mtbfHours', 'mttrHours', 'uptimePercentage'],
  },
  pmSchedules: {
    allowedKeys: [
      'id', 'code', 'title', 'description', 'equipmentId', 'equipmentName',
      'equipmentIds', 'equipmentNames', 'frequency', 'meterIntervalHours', 'currentMeterReading',
      'lastTriggerDate', 'nextDueDate', 'assignedTechnicianId', 'assignedTechnicianName',
      'estimatedDurationHours', 'checklistTemplate', 'active', 'autoGenerateWorkOrder', 'amcContractId',
      'lastDispatchedMonth', 'lastDispatchedDate', 'activeWorkOrderId',
    ],
    stringMax: {
      id: 128, code: 64, title: 500, description: 2000, equipmentId: 128, equipmentName: 300,
      lastTriggerDate: 40, nextDueDate: 40, assignedTechnicianId: 128,
      assignedTechnicianName: 200, amcContractId: 128,
      lastDispatchedMonth: 10, lastDispatchedDate: 40, activeWorkOrderId: 128,
    },
    requiredNonEmptyStrings: { code: 'PM-001', title: 'PM Schedule' },
    listMax: { equipmentIds: 20, equipmentNames: 20, checklistTemplate: 50 },
    enums: {
      frequency: ['daily', 'weekly', 'bi-weekly', 'monthly', 'quarterly', 'semi-annual', 'annually', 'meter_hours'],
    },
    numbers: ['meterIntervalHours', 'currentMeterReading', 'estimatedDurationHours'],
    booleans: ['active', 'autoGenerateWorkOrder'],
  },
  amcContracts: {
    allowedKeys: [
      'id', 'contractNumber', 'title', 'vendorName', 'contactPerson', 'contactPhone',
      'contactEmail', 'startDate', 'endDate', 'slaResponseHours', 'annualCost', 'status',
      'coveredEquipmentIds', 'coveredEquipmentNames', 'scheduledVisitsPerYear',
      'completedVisits', 'nextVisitDate', 'scopeOfWork',
    ],
    stringMax: {
      id: 128, contractNumber: 64, title: 200, vendorName: 200, contactPerson: 160,
      contactPhone: 60, contactEmail: 200, startDate: 40, endDate: 40, nextVisitDate: 40,
      scopeOfWork: 2000,
    },
    requiredNonEmptyStrings: { contractNumber: 'AMC-001', title: 'AMC Contract', vendorName: 'Vendor' },
    listMax: { coveredEquipmentIds: 50, coveredEquipmentNames: 50 },
    enums: {
      status: ['active', 'expiring_soon', 'expired', 'terminated'],
    },
    numbers: ['slaResponseHours', 'annualCost', 'scheduledVisitsPerYear', 'completedVisits'],
  },
  requests: {
    allowedKeys: [
      'id', 'code', 'title', 'description', 'equipmentId', 'equipmentName',
      'location', 'urgency', 'reportedBy', 'reportedByEmail', 'reportedDate',
      'status', 'convertedWorkOrderId', 'rejectionReason', 'attachmentName',
    ],
    stringMax: {
      id: 128, code: 64, title: 300, description: 2000, equipmentId: 128, equipmentName: 200,
      location: 160, reportedBy: 160, reportedByEmail: 200, reportedDate: 40,
      convertedWorkOrderId: 128, rejectionReason: 1000, attachmentName: 255,
    },
    requiredNonEmptyStrings: { code: 'REQ-001', title: 'Maintenance Request' },
    enums: {
      status: ['pending_approval', 'approved', 'rejected'],
      urgency: ['low', 'medium', 'high', 'critical'],
    },
  },
  spareParts: {
    allowedKeys: [
      'id', 'sku', 'name', 'category', 'quantity', 'minQuantity',
      'unitCost', 'unitOfMeasure', 'locationBin', 'supplier',
      'compatibleEquipmentNames', 'lastRestockedDate',
    ],
    stringMax: {
      id: 128, sku: 64, name: 200, category: 100, unitOfMeasure: 40,
      locationBin: 80, supplier: 160, lastRestockedDate: 40,
    },
    requiredNonEmptyStrings: { sku: 'SKU-001', name: 'Spare Part' },
    listMax: { compatibleEquipmentNames: 50 },
    numbers: ['minQuantity'],
    nonNegativeNumbers: ['quantity', 'unitCost'],
  },
  technicians: {
    allowedKeys: [
      'id', 'name', 'email', 'phone', 'roleTitle', 'skills', 'status',
      'currentWorkOrderCode', 'currentWorkOrderTitle', 'productivityScore',
      'tasksCompletedThisMonth', 'totalHoursLogged', 'location',
    ],
    stringMax: {
      id: 128, name: 160, email: 200, phone: 60, roleTitle: 120,
      currentWorkOrderCode: 64, currentWorkOrderTitle: 200,
    },
    requiredNonEmptyStrings: { name: 'Technician' },
    listMax: { skills: 30 },
    enums: {
      status: ['on_duty', 'in_field', 'on_break', 'offline'],
    },
    numbers: ['productivityScore', 'tasksCompletedThisMonth', 'totalHoursLogged'],
  },
  tools: {
    allowedKeys: [
      'id', 'code', 'name', 'type', 'category', 'brand', 'model',
      'serialNumber', 'status', 'condition', 'location',
      'assignedTechnicianId', 'assignedTechnicianName', 'checkedOutDate',
      'expectedReturnDate', 'purchaseDate', 'purchaseCost',
      'lastCalibrationDate', 'nextCalibrationDate', 'requiresCalibration',
      'notes',
    ],
    stringMax: {
      id: 128, code: 64, name: 200, type: 60, category: 100, brand: 120, model: 120,
      serialNumber: 120, condition: 60, location: 120, assignedTechnicianId: 128,
      assignedTechnicianName: 160, checkedOutDate: 40, expectedReturnDate: 40,
      purchaseDate: 40, lastCalibrationDate: 40, nextCalibrationDate: 40, notes: 1000,
    },
    requiredNonEmptyStrings: { code: 'TL-001', name: 'Tool Asset' },
    enums: {
      status: ['available', 'checked_out', 'maintenance', 'calibration_due', 'retired'],
    },
    numbers: ['purchaseCost'],
    booleans: ['requiresCalibration'],
  },
  notifications: {
    allowedKeys: ['id', 'title', 'message', 'type', 'timestamp', 'read', 'linkTab', 'relatedId'],
    stringMax: { id: 128, title: 200, message: 1000, timestamp: 64, linkTab: 64, relatedId: 128 },
    requiredNonEmptyStrings: { title: 'Notification', message: 'Update', timestamp: '2026-01-01T00:00:00.000Z' },
    enums: {
      type: ['overdue', 'urgent', 'request', 'stock', 'amc', 'info'],
    },
    booleans: ['read'],
  },
};

export function sanitizeDocId(id: string): string {
  return String(id || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || `doc_${Date.now()}`;
}

/**
 * Sanitizes a document or partial update against firestore.rules constraints
 * (key whitelist, string/list length caps, enum values, numbers, booleans).
 */
export function sanitizeDocForFirestore(collectionName: string, raw: Record<string, any>): Record<string, any> {
  const cleaned = cleanFirestoreData(raw) as Record<string, any>;
  const spec = COLLECTION_SCHEMA_RULES[collectionName];
  if (!spec) return cleaned;

  const allowedSet = new Set(spec.allowedKeys);
  const out: Record<string, any> = {};

  for (const [key, value] of Object.entries(cleaned)) {
    if (!allowedSet.has(key)) continue;

    if (spec.stringMax?.[key] !== undefined) {
      let strVal = typeof value === 'string' ? value : String(value);
      if (key === 'id') {
        strVal = sanitizeDocId(strVal);
      } else {
        strVal = strVal.slice(0, spec.stringMax[key]);
        if (!strVal.trim() && spec.requiredNonEmptyStrings?.[key]) {
          strVal = spec.requiredNonEmptyStrings[key];
        }
      }
      out[key] = strVal;
      continue;
    }

    if (spec.listMax?.[key] !== undefined) {
      if (Array.isArray(value)) {
        out[key] = value.slice(0, spec.listMax[key]);
      }
      continue;
    }

    if (spec.enums?.[key] !== undefined) {
      const allowedValues = spec.enums[key];
      const strVal = String(value);
      out[key] = allowedValues.includes(strVal) ? strVal : allowedValues[0];
      continue;
    }

    if (spec.nonNegativeNumbers?.includes(key)) {
      const numVal = Number(value);
      out[key] = Number.isFinite(numVal) && numVal >= 0 ? numVal : 0;
      continue;
    }

    if (spec.numbers?.includes(key)) {
      const numVal = Number(value);
      out[key] = Number.isFinite(numVal) ? numVal : 0;
      continue;
    }

    if (spec.booleans?.includes(key)) {
      out[key] = Boolean(value);
      continue;
    }

    if (typeof value === 'number' && !Number.isFinite(value)) {
      out[key] = 0;
      continue;
    }

    out[key] = value;
  }

  return out;
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function logFirestoreWarning(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.warn('Firestore Notice: ', JSON.stringify(errInfo));
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
