/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'Super Admin' | 'Admin' | 'Operator' | 'Measurement Staff' | 'Viewer/Accountant';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  lastLogin?: string;
  password?: string;
}

export type VehicleType = '18ft' | '20ft' | '22ft' | '24ft' | 'Tractor' | 'Others';
export type WoodType = '4ft' | '6ft' | '4ft/6ft Both';
export type VehicleStatus = 'Vehicle Entry' | 'Verification' | 'Queue Waiting' | 'Measurement' | 'Approval' | 'Production';

export interface Vehicle {
  id: string; // Auto-generated e.g. WCV-2026-0001
  date: string;
  vehicleNumber: string;
  partyName: string;
  subPartyName?: string;
  driverName?: string;
  driverContact?: string;
  vehicleFare?: number;
  vehicleType: VehicleType;
  woodType: WoodType;
  status: VehicleStatus;
  qrCode: string; // Generated SVG/Data URL representing the ID
  createdAt: string;
  createdBy: string;
}

export interface MeasurementRecord {
  vehicleId: string;
  date: string;
  vehicleNumber: string;
  partyName: string;
  subPartyName: string;
  vehicleFare: number;
  vehicleType: VehicleType;
  woodType: WoodType;
  
  // 4ft Log Entry
  gradeA: number;
  gradeB: number;
  gradeC: number;
  gradeD: number;
  totalGrade: number; // gradeA + gradeB + gradeC + gradeD
  pcs: number;
  mixTotal: number;

  // 6ft Log Entry
  futta6: number; // 6 Futta volume
  futta6Pcs: number; // 6 Futta quantity of pieces

  remarks: string;

  // Auto Calculations
  totalCubicVolume: number; // Calculated overall cubic volume
  totalPcs: number; // pcs + futta6Pcs
  
  // Approval
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
  reMeasuredCount: number;
  updatedAt?: string;
}

export interface MeasurementChangeHistory {
  id: string;
  vehicleId: string;
  vehicleNumber: string;
  timestamp: string;
  changedBy: string;
  action: string; // 'create' | 'edit' | 're-measure' | 'approve'
  previousSnapshot?: string; // JSON serialized snapshot of the measurements
  newSnapshot: string;
}

export interface Party {
  id: string;
  name: string;
  contact: string;
  subParties: string[];
  balance: number; // positive = credit (we owe or they owe based on custom terms, let's track fare balances)
  notes?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  username: string;
  role: UserRole;
  activityType: 'Login' | 'Logout' | 'Create Vehicle' | 'Edit Vehicle' | 'Delete Vehicle' | 'Create Measurement' | 'Edit Measurement' | 'Approve Measurement' | 'Export Report' | 'Settings Change' | 'Backup' | 'Restore' | 'Reset Password' | 'Security Alert';
  description: string;
  vehicleNumber?: string;
  partyName?: string;
}

export interface SystemSettings {
  companyName: string;
  companyAddress: string;
  companyContact: string;
  companyEmail: string;
  companyLogo: string; // Base64 or standard asset string
  currentTheme: 'light' | 'dark' | 'forest';
  enableAutoBackup: boolean;
  backupInterval: 'Daily' | 'Weekly' | 'Monthly';
  reportSignatures: string[]; // List of signatures like ["Manager Signature", "Accountant Signature"]
  allowSelfRegistration: boolean;
  measurementFormulas: {
    gradeAFactor: number;
    gradeBFactor: number;
    gradeCFactor: number;
    gradeDFactor: number;
    futta6Multiplier: number;
  };
}

export interface SystemNotification {
  id: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  read: boolean;
}

export interface SystemState {
  users: User[];
  vehicles: Vehicle[];
  measurements: MeasurementRecord[];
  parties: Party[];
  logs: ActivityLog[];
  settings: SystemSettings;
  notifications: SystemNotification[];
}

