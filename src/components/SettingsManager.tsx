/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { User, UserRole, SystemSettings, SystemState } from '../types';
import { 
  Settings, Users, Shield, Database, Save, UserPlus, RefreshCw, 
  Trash2, Download, Upload, ShieldAlert, CheckCircle2, Key, Info, HelpCircle, Edit, X
} from 'lucide-react';

interface SettingsManagerProps {
  settings: SystemSettings;
  onUpdateSettings: (updatedFields: Partial<SystemSettings>) => void;
  users: User[];
  onAddUser: (user: Omit<User, 'id' | 'createdAt'>) => void;
  onUpdateUser: (id: string, updatedFields: Partial<User>) => void;
  onDeleteUser: (id: string) => void;
  onResetPassword: (id: string) => void;
  currentUser: User;
  onBackupState: () => void;
  onRestoreState: (state: SystemState) => void;
  onWipeDatabase: () => void;
  onWipeRecordsOnly?: () => void;
  darkMode: boolean;
}

export default function SettingsManager({
  settings,
  onUpdateSettings,
  users,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onResetPassword,
  currentUser,
  onBackupState,
  onRestoreState,
  onWipeDatabase,
  onWipeRecordsOnly,
  darkMode
}: SettingsManagerProps) {
  // Tabs switcher variables
  const [activeSubTab, setActiveSubTab] = useState<string>('company');

  // Firm Information Settings state hooks
  const [companyName, setCompanyName] = useState(settings.companyName);
  const [companyAddress, setCompanyAddress] = useState(settings.companyAddress);
  const [companyContact, setCompanyContact] = useState(settings.companyContact);
  const [companyEmail, setCompanyEmail] = useState(settings.companyEmail);
  const [signaturesInput, setSignaturesInput] = useState(settings.reportSignatures.join(', '));
  
  // Formula parameters
  const [gradeAFactor, setGradeAFactor] = useState(settings.measurementFormulas?.gradeAFactor || 1.0);
  const [gradeBFactor, setGradeBFactor] = useState(settings.measurementFormulas?.gradeBFactor || 1.0);
  const [gradeCFactor, setGradeCFactor] = useState(settings.measurementFormulas?.gradeCFactor || 1.0);
  const [gradeDFactor, setGradeDFactor] = useState(settings.measurementFormulas?.gradeDFactor || 1.0);
  const [futta6Multiplier, setFutta6Multiplier] = useState(settings.measurementFormulas?.futta6Multiplier || 1.0);

  // Administrative User Accounts forms parameters
  const [newUserOpen, setNewUserOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('Operator');

  // User Editing form states
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editUserRole, setEditUserRole] = useState<UserRole>('Operator');
  const [editActive, setEditActive] = useState(true);

  // Backups status notice parameters
  const [settingsNotice, setSettingsNotice] = useState<{ type: 'success' | 'warning'; message: string } | null>(null);
  const fileUploaderRef = useRef<HTMLInputElement>(null);

  // Save Company Configurations
  const handleSaveCompanyConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      companyName,
      companyAddress,
      companyContact,
      companyEmail,
      reportSignatures: signaturesInput.split(',').map(s => s.trim()).filter(s => s !== ''),
      measurementFormulas: {
        gradeAFactor,
        gradeBFactor,
        gradeCFactor,
        gradeDFactor,
        futta6Multiplier
      }
    });

    setSettingsNotice({ type: 'success', message: 'Corporate settings profile parameters successfully synced to system vaults.' });
    setTimeout(() => setSettingsNotice(null), 5000);
  };

  // Add user account
  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sanitizedUsername = newUsername.trim().toLowerCase();
    const sanitizedFullName = newFullName.trim();
    if (!sanitizedUsername || !sanitizedFullName) return;

    // Validation: Username must be unique
    const isDuplicate = users.some(u => u.username.toLowerCase() === sanitizedUsername);
    if (isDuplicate) {
      setSettingsNotice({ type: 'warning', message: `Registration Aborted: The username "@${sanitizedUsername}" is already taken.` });
      setTimeout(() => setSettingsNotice(null), 5000);
      return;
    }

    onAddUser({
      username: sanitizedUsername,
      fullName: sanitizedFullName,
      role: newUserRole,
      active: true
    });

    setNewUsername('');
    setNewFullName('');
    setNewUserRole('Operator');
    setNewUserOpen(false);

    setSettingsNotice({ type: 'success', message: 'Operational operator profile successfully registered in authorization indices.' });
    setTimeout(() => setSettingsNotice(null), 5000);
  };

  // Edit user account submit handler
  const handleEditUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const sanitizedUsername = editUsername.trim().toLowerCase();
    const sanitizedFullName = editFullName.trim();
    if (!sanitizedUsername || !sanitizedFullName) return;

    // Validation: Username must be unique except for the current editing user itself
    const isDuplicate = users.some(u => u.username.toLowerCase() === sanitizedUsername && u.id !== editingUser.id);
    if (isDuplicate) {
      setSettingsNotice({ type: 'warning', message: `Update Aborted: The username "@${sanitizedUsername}" is already taken.` });
      setTimeout(() => setSettingsNotice(null), 5000);
      return;
    }

    if (editingUser.id === currentUser.id && !editActive) {
      setSettingsNotice({ type: 'warning', message: 'Safety Lock: You cannot deactivate your current active authorization profile.' });
      setTimeout(() => setSettingsNotice(null), 5000);
      return;
    }

    onUpdateUser(editingUser.id, {
      fullName: sanitizedFullName,
      username: sanitizedUsername,
      role: editUserRole,
      active: editActive
    });

    setEditingUser(null);
    setSettingsNotice({ type: 'success', message: `Authority profile parameters adjusted successfully for user @${sanitizedUsername}.` });
    setTimeout(() => setSettingsNotice(null), 5000);
  };

  // Custom confirmation dialog state
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    isDestructive?: boolean;
  } | null>(null);

  // Delete user account trigger action
  const handleDeleteUserClick = (u: User) => {
    if (u.id === currentUser.id) {
      setSettingsNotice({ type: 'warning', message: 'Safety Lock: You cannot delete your current active login session.' });
      setTimeout(() => setSettingsNotice(null), 5000);
      return;
    }

    setConfirmAction({
      title: 'Delete User Account',
      message: `Are you absolutely sure you want to delete user account @${u.username} (${u.fullName})? This action is permanent.`,
      confirmText: 'Permanently Delete',
      isDestructive: true,
      onConfirm: () => {
        onDeleteUser(u.id);
        setSettingsNotice({ type: 'success', message: `User account @${u.username} was successfully removed from system registries.` });
        setTimeout(() => setSettingsNotice(null), 5000);
      }
    });
  };

  // Toggle user activation state
  const handleToggleUserActivation = (u: User) => {
    if (u.id === currentUser.id) {
      setSettingsNotice({ type: 'warning', message: 'Safety Lock: You cannot deactivate your active authorization profile.' });
      setTimeout(() => setSettingsNotice(null), 5000);
      return;
    }
    onUpdateUser(u.id, { active: !u.active });
    setSettingsNotice({ type: 'success', message: `Authority profile parameters adjusted successfully for user ${u.username}.` });
    setTimeout(() => setSettingsNotice(null), 5000);
  };

  // Manual trigger download backup JSON file
  const triggerDownloadDatabase = () => {
    onBackupState(); // log audit first
    const fullStateString = localStorage.getItem('WOOD_VEHICLE_SYSTEM_STATE_v2');
    if (!fullStateString) return;

    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(fullStateString);
    const link = document.createElement('a');
    link.setAttribute('href', dataUri);
    link.setAttribute('download', `ANNA_PURNA_DATABASE_BACKUP_${new Date().toISOString().substring(0,10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Upload restore database
  const handleUploadDatabaseFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          if (event.target?.result) {
            const parsedState = JSON.parse(event.target.result as string) as SystemState;
            
            // Basic structures checking validations
            if (parsedState.users && parsedState.vehicles && parsedState.measurements && parsedState.parties) {
              onRestoreState(parsedState);
              setSettingsNotice({ type: 'success', message: 'Database recovery procedure successfully parsed! Rebooting sandbox assets...' });
              setTimeout(() => {
                window.location.reload(); // Hard reboot sandbox view to re-initialize loaded structures!
              }, 2000);
            } else {
              setSettingsNotice({ type: 'warning', message: 'Invalid database content template detected. Restructuring aborted.' });
            }
          }
        } catch {
          setSettingsNotice({ type: 'warning', message: 'JSON file corruption detected. Recovery procedures declined.' });
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Header bar */}
      <div>
        <h1 className="text-xl font-bold text-slate-909 dark:text-white">Corporate Management Console</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure company profiles, design timber measurement formulas, scale user access registers, and trigger platform compliance backups.</p>
      </div>

      {settingsNotice && (
        <div className={`p-4 rounded-xl text-xs flex gap-3 ${
          settingsNotice.type === 'success' ? 'bg-emerald-55 text-emerald-800 bg-emerald-50 border border-emerald-250' : 'bg-red-55 text-red-800 bg-red-50 border border-red-250'
        }`}>
          {settingsNotice.type === 'success' ? <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" /> : <ShieldAlert className="h-5 w-5 text-red-500 shrink-0" />}
          <div>
            <span className="font-bold block mb-1">Administrative Notification</span>
            {settingsNotice.message}
          </div>
        </div>
      )}

      {/* Settings Navigation subtab bar */}
      <section className="flex border-b border-slate-205 dark:border-slate-800 gap-4 text-xs font-bold font-sans">
        <button
          onClick={() => setActiveSubTab('company')}
          className={`pb-2.5 px-1 border-b-2 transition focus:outline-none ${
            activeSubTab === 'company' 
              ? 'border-indigo-500 text-slate-900 dark:text-slate-100 font-extrabold' 
              : 'border-transparent text-slate-400 hover:text-slate-650'
          }`}
        >
          ⚙️ Firm Profiles & scaling Formulas
        </button>
        <button
          onClick={() => setActiveSubTab('users')}
          className={`pb-2.5 px-1 border-b-2 transition focus:outline-none ${
            activeSubTab === 'users' 
              ? 'border-indigo-500 text-slate-900 dark:text-slate-100 font-extrabold' 
              : 'border-transparent text-slate-400 hover:text-slate-650'
          }`}
        >
          👥 User Access permissions (RBAC)
        </button>
        <button
          onClick={() => setActiveSubTab('backups')}
          className={`pb-2.5 px-1 border-b-2 transition focus:outline-none ${
            activeSubTab === 'backups' 
              ? 'border-indigo-500 text-slate-900 dark:text-slate-100 font-extrabold' 
              : 'border-transparent text-slate-400 hover:text-slate-650'
          }`}
        >
          🗄️ Database Backup & Wipeouts
        </button>
      </section>

      {/* Tab 1: Company details and formulas */}
      {activeSubTab === 'company' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Company details form */}
          <form onSubmit={handleSaveCompanyConfig} className={`lg:col-span-2 p-5 rounded-xl border leading-relaxed space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}>
            <h3 className="text-sm font-bold text-slate-855 dark:text-slate-105 border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-500" /> Firm Corporate Profiles Settings
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="set-company-name">Registered Trade Name</label>
                <input
                  id="set-company-name"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="set-email">Corporate Email Box</label>
                <input
                  id="set-email"
                  type="email"
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                  className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="set-address">HQ Facility Address</label>
              <input
                id="set-address"
                type="text"
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="set-contact">Hotline Contacts</label>
                <input
                  id="set-contact"
                  type="text"
                  value={companyContact}
                  onChange={(e) => setCompanyContact(e.target.value)}
                  className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="set-signatures">Autograph Signature slots (Comma split)</label>
                <input
                  id="set-signatures"
                  type="text"
                  value={signaturesInput}
                  onChange={(e) => setSignaturesInput(e.target.value)}
                  className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  placeholder="Gate Clerk Sign, Supervisor Sign, Manager Sign"
                />
              </div>
            </div>

            {/* Custom formula scalar weights settings */}
            <div className="border-t border-slate-100 dark:border-slate-800/80 pt-4 mt-6">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                <Settings className="h-4 w-4 text-indigo-505" /> Wood Volume calculations Multipliers (ERP Scalar factors)
              </h4>
              <p className="text-[10px] text-slate-400 mb-3">Modify numeric parameters applied to Cubic Feet (CFT) equations across raw grades. (Standard: 1.0)</p>
              
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">A Factor</label>
                  <input
                    type="number"
                    step="0.1"
                    value={gradeAFactor}
                    onChange={(e) => setGradeAFactor(parseFloat(e.target.value) || 1.0)}
                    className="w-full px-2 py-1 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">B Factor</label>
                  <input
                    type="number"
                    step="0.1"
                    value={gradeBFactor}
                    onChange={(e) => setGradeBFactor(parseFloat(e.target.value) || 1.0)}
                    className="w-full px-2 py-1 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-450 uppercase mb-1">C Factor</label>
                  <input
                    type="number"
                    step="0.1"
                    value={gradeCFactor}
                    onChange={(e) => setGradeCFactor(parseFloat(e.target.value) || 1.0)}
                    className="w-full px-2 py-1 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-455 uppercase mb-1">D Factor</label>
                  <input
                    type="number"
                    step="0.1"
                    value={gradeDFactor}
                    onChange={(e) => setGradeDFactor(parseFloat(e.target.value) || 1.0)}
                    className="w-full px-2 py-1 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-455 uppercase mb-1">6 Futta Multi</label>
                  <input
                    type="number"
                    step="0.1"
                    value={futta6Multiplier}
                    onChange={(e) => setFutta6Multiplier(parseFloat(e.target.value) || 1.0)}
                    className="w-full px-2 py-1 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-750 text-white rounded font-bold text-xs shadow-md"
              >
                <Save className="h-4 w-4" />
                <span>Save All Settings Configurations</span>
              </button>
            </div>

          </form>

          {/* Quick guide and details on formulas operations */}
          <div className={`p-4 rounded-xl border leading-relaxed text-xs space-y-3 ${
            darkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}>
            <h4 className="font-bold text-slate-805 dark:text-slate-105 flex items-center gap-1.5 uppercase tracking-wide text-[11px] border-b pb-1.5">
              <HelpCircle className="h-4 w-4 text-blue-500" /> Operational Scaling help
            </h4>
            <p>
              Cubic metric dimensions are calculated and saved under strict algebraic rules:
            </p>
            <div className="bg-white dark:bg-slate-950 p-2.5 rounded border font-mono text-[9px] text-slate-500 leading-normal">
              4ft Total (CFT) = Sum(GradeA*Fa, GradeB*Fb, GradeC*Fc, GradeD*Fd)<br/>
              6ft Total (CFT) = 6Futta Volume * Ff6<br/>
              Combined CFT = 4ft CFT + 6ft CFT
            </div>
            <p>
              Adjusting formula factors will immediately affect how future timber measurements summarize on printed slips and report ledger databases.
            </p>
          </div>

        </div>
      )}

      {/* Tab 2: User management (RBAC user controls) */}
      {activeSubTab === 'users' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-slate-100 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-205 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Administrative access logs</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-450 mt-0.5">Below contains active staff credentials. Super Admins hold keys to create or de-escalate account privileges.</p>
            </div>
            
            {currentUser.role === 'Super Admin' && (
              <button
                onClick={() => setNewUserOpen(true)}
                className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-750 text-white rounded font-bold text-xs"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Create User</span>
              </button>
            )}
          </div>

          {/* User Creator Block inline form */}
          {newUserOpen && (
            <form onSubmit={handleAddUserSubmit} className="p-4 border border-indigo-400/50 bg-indigo-50/10 dark:bg-indigo-950/5 rounded-xl grid grid-cols-1 md:grid-cols-4 gap-4 items-end animate-shake">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="new-user-fullname font-bold">Employee Full Name</label>
                <input
                  id="new-user-fullname"
                  type="text"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="w-full px-3 py-1 bg-transparent border rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  placeholder="e.g. Satish Kaushik"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="new-user-username uppercase font-mono">System Account Username</label>
                <input
                  id="new-user-username"
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full px-3 py-1 bg-transparent border rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                  placeholder="Satish_Kaushik"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="new-user-role">Assigned Authorization Role</label>
                <select
                  id="new-user-role"
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="w-full px-3 py-1 bg-transparent border rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold"
                >
                  <option value="Super Admin">🔑 Super Admin</option>
                  <option value="Admin">⚡ Admin</option>
                  <option value="Operator">👷 Gate Operator</option>
                  <option value="Measurement Staff">📏 Yard Scaler</option>
                  <option value="Viewer/Accountant">📈 Accountant</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setNewUserOpen(false)}
                  className="px-3 py-1 bg-transparent border text-slate-500 text-xs rounded hover:bg-slate-105"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 text-white font-bold text-xs rounded shadow"
                >
                  Register Account
                </button>
              </div>
            </form>
          )}

          {/* Users Table */}
          <section className={`border rounded-xl overflow-hidden ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-205 shadow-sm'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                    <th className="py-2.5 px-4 font-sans">Full Name</th>
                    <th className="py-2.5 px-4">System Username</th>
                    <th className="py-2.5 px-4">Authorization Role Badge</th>
                    <th className="py-2.5 px-4">Registered On</th>
                    <th className="py-2.5 px-4 text-center">Status Action</th>
                    <th className="py-2.5 px-3 text-center">Security Options</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-105 dark:divide-slate-800/50">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      
                      <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">
                        {u.fullName} {u.id === currentUser.id && <span className="text-[10px] text-green-500 font-bold italic">(You)</span>}
                      </td>
                      
                      <td className="py-3 px-4 font-mono font-bold text-indigo-505">@{u.username}</td>
                      
                      <td className="py-3 px-4">
                        <span className="inline-block px-2.1 py-0.5 text-[9px] font-black uppercase font-mono tracking-wider text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-200 border rounded">
                          {u.role}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-500 font-mono">{u.createdAt}</td>

                      <td className="py-3 px-4 text-center">
                        {currentUser.role === 'Super Admin' && u.id !== currentUser.id ? (
                          <button
                            onClick={() => handleToggleUserActivation(u)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              u.active 
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800' 
                                : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-500/10'
                            }`}
                          >
                            {u.active ? '● Active' : '○ Deactivated'}
                          </button>
                        ) : (
                          <span className={`text-[10px] font-semibold uppercase ${u.active ? 'text-emerald-500' : 'text-slate-400'}`}>
                            {u.active ? '● Active Profile' : '○ Suspended'}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {currentUser.role === 'Super Admin' ? (
                            <>
                              <button
                                onClick={() => {
                                  setEditingUser(u);
                                  setEditFullName(u.fullName);
                                  setEditUsername(u.username);
                                  setEditUserRole(u.role);
                                  setEditActive(u.active);
                                }}
                                className="p-1 px-2 text-indigo-600 hover:bg-slate-105 dark:hover:bg-slate-800 rounded flex items-center justify-center gap-1 text-[10px] font-extrabold transition focus:outline-none"
                                title="Edit user profile details"
                              >
                                <Edit className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>

                              <button
                                onClick={() => {
                                  onResetPassword(u.id);
                                  setSettingsNotice({ type: 'success', message: `Identity password successfully reset for account: @${u.username}. Default pw is: password123` });
                                  setTimeout(() => setSettingsNotice(null), 6000);
                                }}
                                className="p-1 px-2 text-slate-655 dark:text-slate-300 hover:bg-slate-105 dark:hover:bg-slate-800 rounded flex items-center justify-center gap-1 text-[10px] font-extrabold transition focus:outline-none"
                                title="Reset account password to defaults (password123)"
                              >
                                <Key className="h-3.5 w-3.5 text-amber-550" />
                                <span>Reset</span>
                              </button>

                              {u.id !== currentUser.id && (
                                <button
                                  onClick={() => handleDeleteUserClick(u)}
                                  className="p-1 px-2 text-red-500 hover:bg-rose-50 dark:hover:bg-rose-950/25 rounded flex items-center justify-center gap-1 text-[10px] font-extrabold transition focus:outline-none"
                                  title="Permanently delete user profile"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-400 italic text-[10px]">Restricted</span>
                          )}
                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Edit User Modal Overlay */}
          {editingUser && (
            <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
              <div className={`w-full max-w-md p-6 rounded-2xl shadow-xl border ${
                darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-205 text-slate-850'
              }`}>
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                  <h3 className="text-sm font-black uppercase tracking-wide flex items-center gap-2">
                    <Edit className="h-4 w-4 text-indigo-500" /> Update User License
                  </h3>
                  <button 
                    onClick={() => setEditingUser(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-105 dark:hover:bg-slate-800 hover:text-red-500 transition duration-150"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleEditUserSubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="edit-user-fullname">Employee Full Name</label>
                    <input
                      id="edit-user-fullname"
                      type="text"
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      className="w-full px-3 py-2 bg-transparent border border-slate-350 dark:border-slate-800 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="edit-user-username">System Account Username</label>
                    <input
                      id="edit-user-username"
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      className="w-full px-3 py-2 bg-transparent border border-slate-350 dark:border-slate-800 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-none font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="edit-user-role">Assigned Authorization Role</label>
                    <select
                      id="edit-user-role"
                      value={editUserRole}
                      onChange={(e) => setEditUserRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2 bg-transparent border border-slate-350 dark:border-slate-800 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-none font-bold"
                    >
                      <option value="Super Admin">🔑 Super Admin</option>
                      <option value="Admin">⚡ Admin</option>
                      <option value="Operator">👷 Gate Operator</option>
                      <option value="Measurement Staff">📏 Yard Scaler</option>
                      <option value="Viewer/Accountant">📈 Accountant</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 py-1">
                    <input
                      id="edit-user-active"
                      type="checkbox"
                      checked={editActive}
                      disabled={editingUser.id === currentUser.id}
                      onChange={(e) => setEditActive(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 dark:border-slate-800 text-indigo-600 focus:ring-indigo-500"
                    />
                    <label htmlFor="edit-user-active" className="font-bold text-slate-650 dark:text-slate-300 select-none">
                      Enable System Login Access (Active Profile)
                    </label>
                  </div>
                  {editingUser.id === currentUser.id && (
                    <p className="text-[10px] text-amber-500 font-medium">Note: You cannot deactivate your own current login session.</p>
                  )}

                  <div className="flex gap-2 justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="px-4 py-2 bg-transparent border border-slate-300 dark:border-slate-800 text-slate-500 rounded text-xs hover:bg-slate-105"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-750 text-white rounded font-bold text-xs shadow-md"
                    >
                      Save Updates
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Backups database operations */}
      {activeSubTab === 'backups' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 leading-relaxed">
          
          {/* Operations Backup trigger card */}
          <div className={`p-5 rounded-2xl border ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-205 shadow-sm'
          }`}>
            <h3 className="text-sm font-bold text-slate-855 dark:text-slate-105 border-b pb-2 flex items-center gap-2">
              <Database className="h-4.5 w-4.5 text-blue-500" /> Administrative DB Management
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Our system runs a durable client-side Indexed storage vault. Click below to download standard serialized files containing local database schemas.
            </p>

            <div className="space-y-4 pt-6">
              <button
                onClick={triggerDownloadDatabase}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-gradient-to-r from-blue-700 to-indigo-805 text-white rounded-lg font-bold text-xs shadow-md transition duration-150 transform hover:scale-101"
              >
                <Download className="h-4.5 w-4.5 text-blue-200" />
                <span>DO MANUAL INSTANT BACKUP (.JSON File)</span>
              </button>

              <div className="bg-blue-50/20 border border-blue-150/40 p-3 rounded-lg text-[11px] text-slate-550 dark:bg-blue-955/5 dark:border-blue-950">
                ⭐ <strong>Pro Tip:</strong> Store manual backup .JSON files inside secure off-site folders. In case of browser clearing, you can upload them below to restore all custom contractor records, historical measurements, and settings.
              </div>
            </div>
          </div>

          {/* Restore Database Trigger uploader card */}
          <div className={`p-5 rounded-2xl border ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-205 shadow-sm'
          }`}>
            <h3 className="text-sm font-bold text-slate-855 dark:text-slate-105 border-b pb-2 flex items-center gap-2">
              <RefreshCw className="h-4.5 w-4.5 text-amber-500" /> DB Recovery Procedure
            </h3>
            <p className="text-xs text-slate-505 dark:text-slate-400 mt-2">
              Recover previous timber logs, active contractor directories, and auditing logs from standard saved systems configurations dumps.
            </p>

            <div className="space-y-4 pt-6">
              <input
                ref={fileUploaderRef}
                type="file"
                accept=".json"
                onChange={handleUploadDatabaseFile}
                className="hidden"
              />
              <button
                onClick={() => fileUploaderRef.current?.click()}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-transparent hover:bg-slate-105 dark:hover:bg-slate-950 border-2 border-indigo-500/50 text-indigo-500 rounded-lg font-bold text-xs"
              >
                <Upload className="h-4.5 w-4.5 text-indigo-400" />
                <span>UPLOAD BACKUP AND RESTORE (.JSON File)</span>
              </button>

              <div className="bg-red-50/20 border border-red-150/50 p-3 rounded-lg text-[10px] text-red-800 dark:bg-red-955/5 dark:border-red-900">
                🛑 <strong>Double Checking Warning:</strong> Uploading systems configurations will overwrite existing active sandbox storage states. A hard reboot of workspace terminals is scheduled upon restore.
              </div>
            </div>
          </div>

          {/* Database Wipeout System Security trigger card */}
          {currentUser.role === 'Super Admin' && (
            <div className="lg:col-span-2 p-6 bg-rose-50/25 dark:bg-rose-955/5 border border-rose-500/20 rounded-2xl space-y-6">
              <div>
                <h3 className="text-sm font-black text-rose-800 dark:text-rose-400 flex items-center gap-2">
                  <ShieldAlert className="h-4.5 w-4.5 text-rose-500 shrink-0" />
                  DANGER ZONE: SECURE WORKSPACE CLEANUP
                </h3>
                <p className="text-xs text-rose-900/80 dark:text-rose-350/80 mt-1">
                  These operations are destructive and permanent. Admin approval is required.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Option 1: Erase Transactions but Keep Parties */}
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-805 dark:text-slate-105 flex items-center gap-1.5">
                      <Trash2 className="h-4 w-4 text-amber-500" />
                      Erase Transactions (Preserve Parties)
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                      Delete all active trucks/vehicles, pending scaling slips, historical measurements, notifications, and activity indicators.
                      <strong className="text-emerald-600 dark:text-emerald-400 block mt-1">✓ Keeps registered contractors/parties list as is.</strong>
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmAction({
                          title: 'Erase Operations Records',
                          message: 'ERP ADMINISTRATIVE SECURITY NOTICE: Are you absolutely sure you want to erase all active vehicles, timer logs, and timber scale metrics, while PRESERVING all contracting party directories? This action is permanent and cannot be undone.',
                          confirmText: 'Erase Records Only (Preserve Parties)',
                          isDestructive: true,
                          onConfirm: () => {
                            if (onWipeRecordsOnly) {
                              onWipeRecordsOnly();
                              setSettingsNotice({ 
                                type: 'success', 
                                message: 'Records Cleared: All active vehicles, timber measurements, and logs deleted. Parties and settings kept intact.' 
                              });
                              setTimeout(() => setSettingsNotice(null), 6000);
                            }
                          }
                        });
                      }}
                      className="w-full flex items-center justify-center gap-1 bg-amber-500 hover:bg-amber-600 text-white rounded font-bold text-[11px] py-1.5 px-3 transition active:translate-y-px"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Erase Records Only (Keep Parties)</span>
                    </button>
                  </div>
                </div>

                {/* Option 2: Full Database Cold Wipeout */}
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-rose-800 dark:text-rose-455 flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-rose-500" />
                      Cold Erase Entire Database
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                      Wipe out all Indexed registers, terminate administrative active sessions, and restore preloaded Hello ERP sandbox templates.
                      <strong className="text-rose-600 block mt-1">✗ Everything will be deleted (including parties, users, and settings).</strong>
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-850">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmAction({
                          title: 'Cold Erase Entire Database',
                          message: 'CRITICAL AUDITING CONFIRMATION: Are you absolutely certain you want to wipe out all local storage timber ledgers, configurations, contractor registers, and system logins? This action is permanent and cannot be undone. All logins will be rebooted.',
                          confirmText: 'Full Wipe & Reboot Portal',
                          isDestructive: true,
                          onConfirm: () => {
                            onWipeDatabase();
                          }
                        });
                      }}
                      className="w-full flex items-center justify-center gap-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-[11px] py-1.5 px-3 transition active:translate-y-px"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Full Wipe & Reboot Portal</span>
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      )}

      {/* 🛡️ Custom React Confirmation Modal Dialog to Bypass iFrame confirm() Blocking */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm">
          <div className={`w-full max-w-md p-6 rounded-2xl shadow-2xl border ${
            darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-start gap-3.5">
              <div className={`p-2.5 rounded-xl mt-0.5 shrink-0 ${
                confirmAction.isDestructive 
                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/10' 
                  : 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/10'
              }`}>
                <ShieldAlert className="h-5.5 w-5.5" />
              </div>
              <div className="flex-1">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-100 flex items-center gap-2">
                  {confirmAction.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 leading-relaxed">
                  {confirmAction.message}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-850 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className={`px-4 py-2 text-xs font-bold rounded-lg border transition ${
                  darkMode 
                    ? 'bg-slate-850 border-slate-800 hover:bg-slate-800 text-slate-300' 
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-600'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmAction.onConfirm();
                  setConfirmAction(null);
                }}
                className={`px-4 py-2 text-xs font-bold rounded-lg text-white transition ${
                  confirmAction.isDestructive 
                    ? 'bg-rose-650 hover:bg-rose-700 shadow-lg shadow-rose-950/15' 
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-950/15'
                }`}
              >
                {confirmAction.confirmText || 'Confirm Action'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
