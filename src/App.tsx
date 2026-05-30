/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  loadSystemState, 
  saveSystemState, 
  appendActivityLog, 
  addInAppNotification 
} from './data/mockData';
import { User, Vehicle, MeasurementRecord, Party, SystemSettings, UserRole, SystemState } from './types';

// Importing core modular subcomponents
import LoginPage from './components/LoginPage';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import VehicleManager from './components/VehicleManager';
import MeasurementManager from './components/MeasurementManager';
import PartyManager from './components/PartyManager';
import ReportGenerator from './components/ReportGenerator';
import SettingsManager from './components/SettingsManager';

export default function App() {
  // 1. Core local storage persistent state load
  const [systState, setSystState] = useState<SystemState>(() => loadSystemState());
  
  // 2. Authentication and current user session trackers
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const persistedUser = localStorage.getItem('WOOD_SYSTEM_CURRENT_USER');
      if (persistedUser) {
        return JSON.parse(persistedUser);
      }
    } catch {
      // ignore parsing fails
    }
    return null;
  });

  // 3. System Visual Themes
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('WOOD_SYSTEM_DARK_MODE') === 'true';
  });

  // Tab switching state
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Multi-tab quick action event coordinator
  const [activeMeasurementPayload, setActiveMeasurementPayload] = useState<{ vehicleId: string; triggerForm: boolean } | null>(null);

  // Sync state to local storage on adjustments
  const updateSystemStateValue = (newState: SystemState) => {
    setSystState(newState);
    saveSystemState(newState);
  };

  // Toggle dark class on root document element
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('WOOD_SYSTEM_DARK_MODE', 'true');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('WOOD_SYSTEM_DARK_MODE', 'false');
    }
  }, [darkMode]);

  // Handle successful login
  const handleLoginSuccess = (user: User, rememberMe: boolean) => {
    setCurrentUser(user);
    if (rememberMe) {
      localStorage.setItem('WOOD_SYSTEM_CURRENT_USER', JSON.stringify(user));
    }

    // append audit log
    const updated = appendActivityLog(
      systState,
      user.id,
      user.username,
      user.role,
      'Login',
      `User ${user.fullName} logged into console workspace secure terminal.`
    );
    updateSystemStateValue(updated);
  };

  // Handle logout
  const handleLogout = () => {
    try {
      if (currentUser) {
        const updated = appendActivityLog(
          systState,
          currentUser.id,
          currentUser.username,
          currentUser.role,
          'Logout',
          `Session terminated for user: @${currentUser.username}.`
        );
        updateSystemStateValue(updated);
      }
    } catch (err) {
      console.error(err);
    }
    setCurrentUser(null);
    localStorage.removeItem('WOOD_SYSTEM_CURRENT_USER');
    setActiveTab('dashboard');
  };

  // Switch role dynamically
  const handleSwitchRole = (newRole: UserRole) => {
    if (!currentUser) return;
    const modifiedUser: User = {
      ...currentUser,
      role: newRole,
      fullName: newRole === 'Super Admin' ? 'Shri Ram Sharma (Super Admin)' :
                newRole === 'Admin' ? 'Vipin Kumar (Manager)' :
                newRole === 'Operator' ? 'Ramesh Singh' :
                newRole === 'Measurement Staff' ? 'Satish Kumar (Scaler)' : 'Deepak Gupta'
    };
    setCurrentUser(modifiedUser);
    
    // Auto-save role simulator session
    localStorage.setItem('WOOD_SYSTEM_CURRENT_USER', JSON.stringify(modifiedUser));

    // Log security check
    const updated = appendActivityLog(
      systState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Security Alert',
      `Role simulated privileges swapped to: ${newRole}.`
    );
    updateSystemStateValue(updated);
  };

  // Notification Operations
  const handleMarkNotificationRead = (id: string) => {
    const updatedList = systState.notifications.map(n => n.id === id ? { ...n, read: true } : n);
    updateSystemStateValue({
      ...systState,
      notifications: updatedList
    });
  };

  const handleClearAllNotifications = () => {
    updateSystemStateValue({
      ...systState,
      notifications: []
    });
  };

  // 1. Vehicle Entry Actions
  const handleAddVehicle = (vehicleData: Omit<Vehicle, 'id' | 'qrCode' | 'createdAt' | 'createdBy'>) => {
    if (!currentUser) return;

    // Auto-generate vehicle sequential alphanumeric ID
    const sequentialNo = (systState.vehicles.length + 1).toString().padStart(4, '0');
    const autoId = `WCV-2026-${sequentialNo}`;

    const newVehicle: Vehicle = {
      ...vehicleData,
      id: autoId,
      qrCode: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="%23eee"/><text x="10" y="50">${autoId}</text></svg>`,
      createdAt: new Date().toISOString(),
      createdBy: currentUser.username
    };

    const nextVehiclesList = [newVehicle, ...systState.vehicles];
    
    // Create audit and notification
    let nextState = { ...systState, vehicles: nextVehiclesList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Create Vehicle',
      `Registered vehicle ${newVehicle.vehicleNumber} under party ${newVehicle.partyName} (ID: ${newVehicle.id}).`,
      newVehicle.vehicleNumber,
      newVehicle.partyName
    );

    nextState = addInAppNotification(
      nextState,
      'info',
      'Vehicle Registered',
      `Vehicle ${newVehicle.vehicleNumber} successfully logged at gateway check post.`
    );

    updateSystemStateValue(nextState);
  };

  const handleUpdateVehicle = (id: string, updatedFields: Partial<Vehicle>) => {
    if (!currentUser) return;
    
    const target = systState.vehicles.find(v => v.id === id);
    if (!target) return;

    const nextVehiclesList = systState.vehicles.map(v => v.id === id ? { ...v, ...updatedFields } : v);
    
    let nextState = { ...systState, vehicles: nextVehiclesList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Edit Vehicle',
      `Updated registration parameters on vehicle ${target.vehicleNumber} (Status shifted to ${updatedFields.status || target.status}).`,
      target.vehicleNumber,
      target.partyName
    );

    updateSystemStateValue(nextState);
  };

  const handleDeleteVehicle = (id: string) => {
    if (!currentUser) return;

    const target = systState.vehicles.find(v => v.id === id);
    if (!target) return;

    const nextVehiclesList = systState.vehicles.filter(v => v.id !== id);
    const nextMeasurementsList = systState.measurements.filter(m => m.vehicleId !== id);

    let nextState = { 
      ...systState, 
      vehicles: nextVehiclesList,
      measurements: nextMeasurementsList 
    };

    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Delete Vehicle',
      `Removed vehicle passport entry ${target.vehicleNumber} (ID: ${id}) from logs.`,
      target.vehicleNumber,
      target.partyName
    );

    updateSystemStateValue(nextState);
  };

  // 2. Timber Scaling Measurement Actions
  const handleAddMeasurement = (record: Omit<MeasurementRecord, 'totalCubicVolume' | 'totalPcs' | 'isApproved' | 'reMeasuredCount'>) => {
    if (!currentUser) return;

    // Real mathematical integration formulas
    const vol4ftLog = record.gradeA + record.gradeB + record.gradeC + record.gradeD;
    const vol6ftLog = record.futta6;
    const computedCubicVolume = parseFloat((vol4ftLog + vol6ftLog).toFixed(2));
    
    const computedTotalPcs = record.pcs + record.futta6Pcs;

    const newRecord: MeasurementRecord = {
      ...record,
      totalCubicVolume: computedCubicVolume,
      totalPcs: computedTotalPcs,
      isApproved: false,
      reMeasuredCount: 0
    };

    const nextMeasurementsList = [newRecord, ...systState.measurements];
    
    // Auto-transition vehicle status from "Queue Waiting" to "Measurement"
    const nextVehiclesList = systState.vehicles.map(v => 
      v.id === record.vehicleId ? { ...v, status: 'Measurement' as const } : v
    );

    let nextState = { 
      ...systState, 
      measurements: nextMeasurementsList,
      vehicles: nextVehiclesList
    };

    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Create Measurement',
      `Logged timber scaling measurements for ${record.vehicleNumber}. Calculated ${computedCubicVolume} Volume CFT.`,
      record.vehicleNumber,
      record.partyName
    );

    nextState = addInAppNotification(
      nextState,
      'success',
      'Scaling Completed',
      `Wood measurements registered for vehicle ${record.vehicleNumber}. Awaiting manager clearance.`
    );

    updateSystemStateValue(nextState);
  };

  const handleUpdateMeasurement = (vehicleId: string, updatedFields: Partial<MeasurementRecord>) => {
    if (!currentUser) return;

    const existing = systState.measurements.find(m => m.vehicleId === vehicleId);
    if (!existing) return;

    // Re-verify mathematical integrations on update
    const nextGradeA = updatedFields.gradeA !== undefined ? updatedFields.gradeA : existing.gradeA;
    const nextGradeB = updatedFields.gradeB !== undefined ? updatedFields.gradeB : existing.gradeB;
    const nextGradeC = updatedFields.gradeC !== undefined ? updatedFields.gradeC : existing.gradeC;
    const nextGradeD = updatedFields.gradeD !== undefined ? updatedFields.gradeD : existing.gradeD;
    const nextFutta6 = updatedFields.futta6 !== undefined ? updatedFields.futta6 : existing.futta6;

    const nextPcs = updatedFields.pcs !== undefined ? updatedFields.pcs : existing.pcs;
    const nextFuttaPcs = updatedFields.futta6Pcs !== undefined ? updatedFields.futta6Pcs : existing.futta6Pcs;

    const nextTotalGrade = nextGradeA + nextGradeB + nextGradeC + nextGradeD;
    const computedVolume = parseFloat((nextTotalGrade + nextFutta6).toFixed(2));
    const computedPcs = nextPcs + nextFuttaPcs;

    const nextMeasurementsList = systState.measurements.map(m => 
      m.vehicleId === vehicleId 
        ? { 
            ...m, 
            ...updatedFields, 
            totalGrade: nextTotalGrade, 
            totalCubicVolume: computedVolume, 
            totalPcs: computedPcs,
            updatedAt: new Date().toISOString()
          } 
        : m
    );

    // Swap vehicle back to Measurement status just in case it had moved forward
    const nextVehiclesList = systState.vehicles.map(v => 
      v.id === vehicleId ? { ...v, status: 'Measurement' as const } : v
    );

    let nextState = { 
      ...systState, 
      measurements: nextMeasurementsList,
      vehicles: nextVehiclesList
    };

    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Edit Measurement',
      `Timber scales re-measured for vehicle ${existing.vehicleNumber}. Volume adjusted to ${computedVolume} CFT.`,
      existing.vehicleNumber,
      existing.partyName
    );

    updateSystemStateValue(nextState);
  };

  const handleApproveMeasurement = (vehicleId: string, approvedBy: string) => {
    if (!currentUser) return;

    const target = systState.measurements.find(m => m.vehicleId === vehicleId);
    if (!target) return;

    const nextMeasurementsList = systState.measurements.map(m => 
      m.vehicleId === vehicleId 
        ? { ...m, isApproved: true, approvedBy, approvedAt: new Date().toISOString() } 
        : m
    );

    // Auto-update vehicle status to Approval (indicating approved status)
    const nextVehiclesList = systState.vehicles.map(v => 
      v.id === vehicleId ? { ...v, status: 'Approval' as const } : v
    );

    let nextState = { 
      ...systState, 
      measurements: nextMeasurementsList,
      vehicles: nextVehiclesList
    };

    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Approve Measurement',
      `Supervised slip clearance verified for vehicle ${target.vehicleNumber}. Gate Out unlocked.`,
      target.vehicleNumber,
      target.partyName
    );

    nextState = addInAppNotification(
      nextState,
      'success',
      'Slip Cleared',
      `Freight invoice validated for ${target.vehicleNumber}. Dispatched successfully.`
    );

    updateSystemStateValue(nextState);
  };

  // 3. Party Directory Management Actions
  const handleAddParty = (partyData: Omit<Party, 'id' | 'balance' | 'createdAt'>) => {
    if (!currentUser) return;

    const idNo = (systState.parties.length + 1).toString();
    const newParty: Party = {
      ...partyData,
      id: `pty-${idNo}`,
      balance: 0,
      createdAt: new Date().toISOString().substring(0, 10)
    };

    const nextPartiesList = [...systState.parties, newParty];
    
    let nextState = { ...systState, parties: nextPartiesList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Settings Change',
      `Registered woodland sourcing contractor profile: ${newParty.name}.`
    );

    updateSystemStateValue(nextState);
  };

  const handleUpdateParty = (id: string, updatedFields: Partial<Party>) => {
    if (!currentUser) return;

    const target = systState.parties.find(p => p.id === id);
    if (!target) return;

    const nextPartiesList = systState.parties.map(p => p.id === id ? { ...p, ...updatedFields } : p);
    
    let nextState = { ...systState, parties: nextPartiesList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Settings Change',
      `Updated woodland vendor profile credentials: ${target.name}.`
    );

    updateSystemStateValue(nextState);
  };

  const handleDeleteParty = (id: string) => {
    if (!currentUser) return;

    const target = systState.parties.find(p => p.id === id);
    if (!target) return;

    const nextPartiesList = systState.parties.filter(p => p.id !== id);
    
    let nextState = { ...systState, parties: nextPartiesList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Settings Change',
      `Deleted woodland supplier from directories: ${target.name}.`
    );

    updateSystemStateValue(nextState);
  };

  // 4. System Settings & Staff Actions
  const handleUpdateSettings = (updatedFields: Partial<SystemSettings>) => {
    if (!currentUser) return;

    const nextSettings = { ...systState.settings, ...updatedFields };
    
    let nextState = { ...systState, settings: nextSettings };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Settings Change',
      `Platform configurations altered. Formulas parameters calibrated.`
    );

    updateSystemStateValue(nextState);
  };

  const handleAddUser = (userData: Omit<User, 'id' | 'createdAt'>) => {
    if (!currentUser) return;

    const sequentialNo = (systState.users.length + 1).toString();
    const newUser: User = {
      ...userData,
      id: `usr-${sequentialNo}`,
      createdAt: new Date().toISOString().substring(0, 10)
    };

    const nextUsersList = [...systState.users, newUser];
    
    let nextState = { ...systState, users: nextUsersList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Reset Password',
      `Created authority access credentials for user @${newUser.username} (${newUser.role}).`
    );

    updateSystemStateValue(nextState);
  };

  const handleUpdateUser = (id: string, updatedFields: Partial<User>) => {
    if (!currentUser) return;

    const target = systState.users.find(u => u.id === id);
    if (!target) return;

    const nextUsersList = systState.users.map(u => u.id === id ? { ...u, ...updatedFields } : u);
    
    let nextState = { ...systState, users: nextUsersList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Settings Change',
      `Altered authority parameters for user @${target.username}.`
    );

    updateSystemStateValue(nextState);
  };

  const handleDeleteUser = (id: string) => {
    if (!currentUser) return;

    if (id === currentUser.id) {
      alert('Safety Lock: You cannot delete your current active login session.');
      return;
    }

    const target = systState.users.find(u => u.id === id);
    if (!target) return;

    const nextUsersList = systState.users.filter(u => u.id !== id);

    let nextState = { ...systState, users: nextUsersList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Settings Change',
      `Deleted user account @${target.username} (${target.fullName}) from local directories.`
    );

    updateSystemStateValue(nextState);
  };

  const handleResetPassword = (id: string) => {
    if (!currentUser) return;

    const target = systState.users.find(u => u.id === id);
    if (!target) return;

    const nextUsersList = systState.users.map(u => u.id === id ? { ...u, password: 'password123' } : u);

    let nextState = { ...systState, users: nextUsersList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Reset Password',
      `Initiated security password override for supervisor @${target.username}.`
    );

    updateSystemStateValue(nextState);
  };

  const handleUpdateSelfPassword = (newPassword: string) => {
    if (!currentUser) return;

    const nextUsersList = systState.users.map(u => u.id === currentUser.id ? { ...u, password: newPassword } : u);

    const modifiedUser: User = { ...currentUser, password: newPassword };
    setCurrentUser(modifiedUser);
    localStorage.setItem('WOOD_SYSTEM_CURRENT_USER', JSON.stringify(modifiedUser));

    let nextState = { ...systState, users: nextUsersList };
    nextState = appendActivityLog(
      nextState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Settings Change',
      `User @${currentUser.username} updated their system password.`
    );

    updateSystemStateValue(nextState);
  };

  // 5. Database backups & recovery operations
  const handleBackupState = () => {
    if (!currentUser) return;

    const nextState = appendActivityLog(
      systState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Backup',
      `Manual database backup completed. Schema .JSON compiled.`
    );

    updateSystemStateValue(nextState);
  };

  const handleRestoreState = (recoveredState: SystemState) => {
    if (!currentUser) return;

    const nextState = appendActivityLog(
      recoveredState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Restore',
      `Recovery procedures validated. Workspace databases restored to backup configuration.`
    );

    updateSystemStateValue(nextState);
  };

  const handleWipeDatabase = () => {
    localStorage.removeItem('WOOD_VEHICLE_SYSTEM_STATE_v2');
    localStorage.removeItem('WOOD_SYSTEM_CURRENT_USER');
    
    window.location.reload(); // reboot database
  };

  const handleWipeRecordsOnly = () => {
    if (!currentUser) return;
    
    // Clear vehicles, measurements, notifications, activity logs (except wipe log itself), keep users, parties, settings
    const clearedState: SystemState = {
      ...systState,
      vehicles: [],
      measurements: [],
      notifications: [],
      logs: []
    };

    const nextState = appendActivityLog(
      clearedState,
      currentUser.id,
      currentUser.username,
      currentUser.role,
      'Settings Change',
      'All vehicle records, scaling measurements and notifications were erased. Parties and settings preserved.'
    );

    updateSystemStateValue(nextState);
  };

  // Switch tabs action triggered by user clicks
  const handleQuickTabsAction = (tabId: string, actionPayload?: any) => {
    setActiveTab(tabId);
    if (tabId === 'measurements' && actionPayload) {
      setActiveMeasurementPayload(actionPayload);
    } else {
      setActiveMeasurementPayload(null);
    }
  };

  // Conditional Router rendering inside view layouts
  return (
    <>
      {!currentUser ? (
        <LoginPage 
          users={systState.users} 
          onLoginSuccess={handleLoginSuccess}
          companyName={systState.settings.companyName}
        />
      ) : (
        <Layout
          currentUser={currentUser}
          onLogout={handleLogout}
          onSwitchRole={handleSwitchRole}
          notifications={systState.notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onClearAllNotifications={handleClearAllNotifications}
          companyName={systState.settings.companyName}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onUpdateSelfPassword={handleUpdateSelfPassword}
        >
          {activeTab === 'dashboard' && (
            <Dashboard
              vehicles={systState.vehicles}
              measurements={systState.measurements}
              parties={systState.parties}
              logs={systState.logs}
              onQuickAction={handleQuickTabsAction}
              darkMode={darkMode}
            />
          )}

          {activeTab === 'vehicles' && (
            <VehicleManager
              vehicles={systState.vehicles}
              onAddVehicle={handleAddVehicle}
              onUpdateVehicle={handleUpdateVehicle}
              onDeleteVehicle={handleDeleteVehicle}
              parties={systState.parties}
              currentUser={currentUser}
              darkMode={darkMode}
            />
          )}

          {activeTab === 'measurements' && (
            <MeasurementManager
              measurements={systState.measurements}
              vehicles={systState.vehicles}
              onAddMeasurement={handleAddMeasurement}
              onUpdateMeasurement={handleUpdateMeasurement}
              onApproveMeasurement={handleApproveMeasurement}
              currentUser={currentUser}
              settings={systState.settings}
              darkMode={darkMode}
              activeMeasurementPayload={activeMeasurementPayload}
            />
          )}

          {activeTab === 'parties' && (
            <PartyManager
              parties={systState.parties}
              vehicles={systState.vehicles}
              measurements={systState.measurements}
              onAddParty={handleAddParty}
              onUpdateParty={handleUpdateParty}
              onDeleteParty={handleDeleteParty}
              currentUser={currentUser}
              darkMode={darkMode}
            />
          )}

          {activeTab === 'reports' && (
            <ReportGenerator
              vehicles={systState.vehicles}
              measurements={systState.measurements}
              parties={systState.parties}
              settings={systState.settings}
              darkMode={darkMode}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsManager
              settings={systState.settings}
              onUpdateSettings={handleUpdateSettings}
              users={systState.users}
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onResetPassword={handleResetPassword}
              currentUser={currentUser}
              onBackupState={handleBackupState}
              onRestoreState={handleRestoreState}
              onWipeDatabase={handleWipeDatabase}
              onWipeRecordsOnly={handleWipeRecordsOnly}
              darkMode={darkMode}
            />
          )}
        </Layout>
      )}
    </>
  );
}
