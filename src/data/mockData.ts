/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  User, 
  UserRole,
  Vehicle, 
  MeasurementRecord, 
  Party, 
  ActivityLog, 
  SystemSettings, 
  SystemNotification,
  SystemState
} from '../types';

// Helper to generate custom styled SVG-based QR Code representation in-client for a given vehicle ID
export function generateSVGQRCode(text: string): string {
  // Generate a distinct pattern of dark modules based on string hash for deterministic beauty
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const size = 120;
  const squareSize = 10;
  const padding = 10;
  const gridCells = (size - padding * 2) / squareSize; // 10 columns
  
  let squares = '';
  // Deterministic matrix generator
  for (let r = 0; r < gridCells; r++) {
    for (let c = 0; c < gridCells; c++) {
      // Keep outer borders and corners for alignment targets (QR pattern)
      const isCorner = 
        (r < 3 && c < 3) || 
        (r < 3 && c >= gridCells - 3) || 
        (r >= gridCells - 3 && c < 3);
        
      const fillProbability = isCorner ? 0.95 : Math.abs(Math.sin(hash + r * 13 + c * 37)) > 0.45;
      
      if (fillProbability) {
        const x = padding + c * squareSize;
        const y = padding + r * squareSize;
        const color = isCorner ? '#1e3a8a' : '#0f172a'; // dark-blue and slate colors
        squares += `<rect x="${x}" y="${y}" width="${squareSize - 1}" height="${squareSize - 1}" rx="1.5" fill="${color}" />`;
      }
    }
  }

  // Draw a corporate-looking center circle with 'AP' matching Anna Purna
  const center = size / 2;
  const centerLogo = `
    <circle cx="${center}" cy="${center}" r="15" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
    <text x="${center}" y="${center + 4}" fill="#ffffff" font-family="'Inter', sans-serif" font-weight="bold" font-size="9" text-anchor="middle">AP</text>
  `;

  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="%23f8fafc" rx="8" />
    ${squares}
    ${centerLogo}
  </svg>`.replace(/#/g, '%23');
}

export const INITIAL_USERS: User[] = [
  { id: 'usr-1', username: 'superadmin', fullName: 'Shri Ram Sharma (Super Admin)', role: 'Super Admin', active: true, createdAt: '2026-01-15' },
  { id: 'usr-2', username: 'admin', fullName: 'Vipin Kumar (Manager)', role: 'Admin', active: true, createdAt: '2026-02-01' },
  { id: 'usr-3', username: 'operator', fullName: 'Ramesh Singh', role: 'Operator', active: true, createdAt: '2026-02-10' },
  { id: 'usr-4', username: 'staff1', fullName: 'Satish Kumar (Yard Scaler)', role: 'Measurement Staff', active: true, createdAt: '2026-02-15' },
  { id: 'usr-5', username: 'accountant', fullName: 'Deepak Gupta', role: 'Viewer/Accountant', active: true, createdAt: '2026-03-01' },
  { id: 'usr-6', username: 'inactive_op', fullName: 'Sunil Dutt', role: 'Operator', active: false, createdAt: '2026-02-28' },
];

export const INITIAL_PARTIES: Party[] = [
  {
    id: 'pty-1',
    name: 'Agrawal Timber Merchants',
    contact: '+91 94161-00100',
    subParties: ['Site A - Woodlands', 'Site B - Forest Range'],
    balance: 35000,
    notes: 'Elite category contracting vendor representing Yamunanagar woodland timber bids.',
    createdAt: '2026-05-10T08:00:00Z'
  },
  {
    id: 'pty-2',
    name: 'Maa Durga Wood Industries',
    contact: '+91 98120-22334',
    subParties: ['Direct Harvest', 'Anand Yard Group'],
    balance: -15000,
    notes: 'Supplier of prime 6Futta and 4Futta Eucalyptus wood logs.',
    createdAt: '2026-05-12T09:30:00Z'
  }
];

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'WCV-2026-0001',
    date: '2026-05-30',
    vehicleNumber: 'HR-58A-1234',
    partyName: 'Agrawal Timber Merchants',
    subPartyName: 'Site A - Woodlands',
    driverName: 'Satnam Singh',
    driverContact: '+91 98765-43210',
    vehicleFare: 4500,
    vehicleType: '20ft',
    woodType: '4ft/6ft Both',
    status: 'Queue Waiting',
    qrCode: generateSVGQRCode('WCV-2026-0001'),
    createdAt: '2026-05-30T07:15:00Z',
    createdBy: 'usr-1'
  },
  {
    id: 'WCV-2026-0002',
    date: '2026-05-30',
    vehicleNumber: 'PB-11C-8899',
    partyName: 'Maa Durga Wood Industries',
    subPartyName: 'Direct Harvest',
    driverName: 'Sohan Lal',
    driverContact: '+91 94112-55667',
    vehicleFare: 3200,
    vehicleType: 'Tractor',
    woodType: '4ft',
    status: 'Vehicle Entry',
    qrCode: generateSVGQRCode('WCV-2026-0002'),
    createdAt: '2026-05-30T07:30:00Z',
    createdBy: 'usr-3'
  },
  {
    id: 'WCV-2026-0003',
    date: '2026-05-30',
    vehicleNumber: 'HR-38B-4567',
    partyName: 'Agrawal Timber Merchants',
    subPartyName: 'Site B - Forest Range',
    driverName: 'Harpreet Singh',
    driverContact: '+91 90123-45678',
    vehicleFare: 5000,
    vehicleType: '22ft',
    woodType: '6ft',
    status: 'Measurement',
    qrCode: generateSVGQRCode('WCV-2026-0003'),
    createdAt: '2026-05-30T07:45:00Z',
    createdBy: 'usr-4'
  },
  {
    id: 'WCV-2026-0004',
    date: '2026-05-29',
    vehicleNumber: 'HR-58A-9999',
    partyName: 'Agrawal Timber Merchants',
    subPartyName: 'Site A - Woodlands',
    driverName: 'Jaswant Singh',
    driverContact: '+91 91122-33445',
    vehicleFare: 4200,
    vehicleType: '20ft',
    woodType: '4ft',
    status: 'Approval',
    qrCode: generateSVGQRCode('WCV-2026-0004'),
    createdAt: '2026-05-29T09:00:00Z',
    createdBy: 'usr-1'
  }
];

export const INITIAL_MEASUREMENTS: MeasurementRecord[] = [
  {
    vehicleId: 'WCV-2026-0004',
    date: '2026-05-29',
    vehicleNumber: 'HR-58A-9999',
    partyName: 'Agrawal Timber Merchants',
    subPartyName: 'Site A - Woodlands',
    vehicleFare: 4200,
    vehicleType: '20ft',
    woodType: '4ft',
    gradeA: 12.5,
    gradeB: 8.4,
    gradeC: 5.2,
    gradeD: 2.1,
    totalGrade: 28.2,
    pcs: 145,
    mixTotal: 28.2,
    futta6: 0,
    futta6Pcs: 0,
    remarks: 'Prime Grade-A Eucalyptus logs',
    totalCubicVolume: 28.2,
    totalPcs: 145,
    isApproved: true,
    approvedBy: 'Shri Ram Sharma (Super Admin)',
    approvedAt: '2026-05-29T10:30:00Z',
    reMeasuredCount: 0,
    updatedAt: '2026-05-29T10:30:00Z'
  }
];

export const INITIAL_SETTINGS: SystemSettings = {
  companyName: 'Anna Purna Veneer Udhyog',
  companyAddress: 'Industrial Area, Yamunanagar, Haryana - 135001',
  companyContact: '+91 98120-11223, +91 94160-33344',
  companyEmail: 'annapurnaveneerudhyog@gmail.com',
  companyLogo: '', // Defaults to a styled container in UI
  currentTheme: 'light',
  enableAutoBackup: true,
  backupInterval: 'Daily',
  reportSignatures: ['Yard Scaler Signature', 'Gate Clerk Entry', 'Authorized Manager Sign'],
  allowSelfRegistration: false,
  measurementFormulas: {
    gradeAFactor: 1.0,
    gradeBFactor: 1.0,
    gradeCFactor: 1.0,
    gradeDFactor: 1.0,
    futta6Multiplier: 1.0
  }
};

export const INITIAL_NOTIFICATIONS: SystemNotification[] = [];

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [];

const STORAGE_KEY = 'WOOD_VEHICLE_SYSTEM_STATE_v2';

export function loadSystemState(): SystemState {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      const defaultState: SystemState = {
        users: INITIAL_USERS,
        vehicles: INITIAL_VEHICLES,
        measurements: INITIAL_MEASUREMENTS,
        parties: INITIAL_PARTIES,
        settings: INITIAL_SETTINGS,
        notifications: INITIAL_NOTIFICATIONS,
        logs: INITIAL_ACTIVITY_LOGS,
      };
      saveSystemState(defaultState);
      return defaultState;
    }
    return JSON.parse(serialized);
  } catch (err) {
    console.error('Failed to load system state', err);
    return {
      users: INITIAL_USERS,
      vehicles: INITIAL_VEHICLES,
      measurements: INITIAL_MEASUREMENTS,
      parties: INITIAL_PARTIES,
      settings: INITIAL_SETTINGS,
      notifications: INITIAL_NOTIFICATIONS,
      logs: INITIAL_ACTIVITY_LOGS,
    };
  }
}

export function saveSystemState(state: SystemState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save system state', err);
  }
}

export function appendActivityLog(
  state: SystemState, 
  userId: string, 
  username: string, 
  role: UserRole, 
  type: ActivityLog['activityType'], 
  description: string,
  vehicleNo?: string,
  party?: string
): SystemState {
  const newLog: ActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toISOString(),
    userId,
    username,
    role,
    activityType: type,
    description,
    vehicleNumber: vehicleNo,
    partyName: party
  };
  
  const updatedLogs = [newLog, ...state.logs].slice(0, 500); // Caps audits to 500 records
  const updatedState = { ...state, logs: updatedLogs };
  saveSystemState(updatedState);
  return updatedState;
}

export function addInAppNotification(
  state: SystemState,
  type: SystemNotification['type'],
  title: string,
  message: string
): SystemState {
  const newNotif: SystemNotification = {
    id: `ntf-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toISOString(),
    type,
    title,
    message,
    read: false
  };
  
  const updatedNotifications = [newNotif, ...state.notifications].slice(0, 100);
  const updatedState = { ...state, notifications: updatedNotifications };
  saveSystemState(updatedState);
  return updatedState;
}
