/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Party, Vehicle, MeasurementRecord, User } from '../types';
import { 
  Plus, Edit, Search, Users, Landmark, FileText, Truck, Scale, 
  ChevronRight, Calendar, Phone, DollarSign, ListTodo, PlusCircle, X, Trash2
} from 'lucide-react';

interface PartyManagerProps {
  parties: Party[];
  vehicles: Vehicle[];
  measurements: MeasurementRecord[];
  onAddParty: (partyData: Omit<Party, 'id' | 'balance' | 'createdAt'>) => void;
  onUpdateParty: (id: string, updatedFields: Partial<Party>) => void;
  onDeleteParty: (id: string) => void;
  currentUser: User;
  darkMode: boolean;
}

export default function PartyManager({
  parties,
  vehicles,
  measurements,
  onAddParty,
  onUpdateParty,
  onDeleteParty,
  currentUser,
  darkMode
}: PartyManagerProps) {
  // Modal toggle state managers
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(parties[0] || null);
  
  // Search parameters state hooks
  const [searchQuery, setSearchQuery] = useState('');
  
  // Adding core forms state parameters
  const [formName, setFormName] = useState('');
  const [formContact, setFormContact] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formSubPartyInput, setFormSubPartyInput] = useState('');
  const [formSubPartiesList, setFormSubPartiesList] = useState<string[]>([]);
  
  const [editingParty, setEditingParty] = useState<Party | null>(null);

  // Form helpers to attach new sub-party labels inside registration panels
  const addSubPartyToTempList = () => {
    if (formSubPartyInput.trim() && !formSubPartiesList.includes(formSubPartyInput.trim())) {
      setFormSubPartiesList([...formSubPartiesList, formSubPartyInput.trim()]);
      setFormSubPartyInput('');
    }
  };

  const removeSubPartyFromTempList = (idx: number) => {
    setFormSubPartiesList(formSubPartiesList.filter((_, i) => i !== idx));
  };

  const resetFormValues = () => {
    setFormName('');
    setFormContact('');
    setFormNotes('');
    setFormSubPartyInput('');
    setFormSubPartiesList([]);
    setEditingParty(null);
  };

  const handleEditClick = (p: Party, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent card focusing triggers
    setEditingParty(p);
    setFormName(p.name);
    setFormContact(p.contact);
    setFormNotes(p.notes || '');
    setFormSubPartiesList(p.subParties || []);
    setShowAddModal(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const payload = {
      name: formName.trim(),
      contact: formContact.trim(),
      subParties: formSubPartiesList,
      notes: formNotes.trim() || undefined
    };

    if (editingParty) {
      onUpdateParty(editingParty.id, payload);
    } else {
      onAddParty(payload);
    }

    setShowAddModal(false);
    resetFormValues();
  };

  // Derive active summary stats for focused supplier
  const getPartyTransitHistory = (pName: string) => {
    return vehicles.filter(v => v.partyName.toLowerCase() === pName.toLowerCase());
  };

  const getPartyMeasurementHistory = (pName: string) => {
    return measurements.filter(m => m.partyName.toLowerCase() === pName.toLowerCase());
  };

  // Filter parties based on search strings
  const filteredParties = parties.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.contact.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Vendor & Contractor Directory</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Maintain accounts of sourcing woodlands partners, log logistics subdivisions yards, review balance ledgers and tracking files.
          </p>
        </div>
        
        {['Super Admin', 'Admin'].includes(currentUser.role) && (
          <button
            id="register-party-btn"
            onClick={() => {
              resetFormValues();
              setShowAddModal(true);
            }}
            className="flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow transition active:translate-y-px shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Register Contractor</span>
          </button>
        )}
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Directory cards list */}
        <div className="space-y-4 lg:col-span-1">
          {/* Quick inline search */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
              placeholder="Search contractors..."
            />
          </div>

          <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
            {filteredParties.length === 0 ? (
              <div className="py-8 text-center text-slate-450 text-xs italic">
                No contracting firms registered.
              </div>
            ) : (
              filteredParties.map((pty) => {
                const isActive = selectedParty?.id === pty.id;
                const transitList = getPartyTransitHistory(pty.name);
                const measuredList = getPartyMeasurementHistory(pty.name);
                const totalCubicVolume = measuredList.reduce((sum, m) => sum + m.totalCubicVolume, 0);

                return (
                  <div
                    key={pty.id}
                    onClick={() => setSelectedParty(pty)}
                    className={`p-4 border rounded-xl cursor-pointer transition relative overflow-hidden ${
                      isActive 
                        ? 'border-indigo-500 bg-indigo-50/10 dark:bg-indigo-950/10' 
                        : (darkMode ? 'bg-slate-900 border-slate-800 hover:bg-slate-850/50' : 'bg-white border-slate-205 hover:bg-slate-50/50 shadow-sm')
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight uppercase truncate max-w-[170px]">{pty.name}</h4>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-1.5">
                          <Phone className="h-3 w-3" /> {pty.contact}
                        </span>
                      </div>
                      
                      {/* Control buttons */}
                      {['Super Admin', 'Admin'].includes(currentUser.role) && (
                        <button
                          onClick={(e) => handleEditClick(pty, e)}
                          className="p-1 hover:bg-slate-105 rounded dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 focus:outline-none"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/50 text-[10px]">
                      <div>
                        <span className="text-slate-450 block uppercase tracking-wider font-bold">Total Arrivals</span>
                        <strong className="text-slate-700 dark:text-slate-300 font-mono text-xs">{transitList.length} Vehicles</strong>
                      </div>
                      <div>
                        <span className="text-slate-450 block uppercase tracking-wider font-bold">Volume Sourced</span>
                        <strong className="text-indigo-500 font-mono text-xs">{totalCubicVolume.toFixed(1)} CFT</strong>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right column: Selected Contractor Ledger Details Sheets */}
        <div className="lg:col-span-2">
          {selectedParty ? (
            <div className={`p-5 rounded-2xl border leading-relaxed space-y-6 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              
              {/* Profile Card Header */}
              <div className="border-b border-slate-100 dark:border-slate-880 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-indigo-500 text-white rounded-2xl">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white uppercase">{selectedParty.name}</h2>
                    <p className="text-xs text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" /> CONTACT: {selectedParty.contact} • Registered: {selectedParty.createdAt}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Account ledger Balance</span>
                  <span className={`text-lg font-mono font-black block mt-0.5 ${
                    selectedParty.balance >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {selectedParty.balance >= 0 ? `+ ₹${selectedParty.balance.toLocaleString()}` : `- ₹${Math.abs(selectedParty.balance).toLocaleString()}`}
                  </span>
                </div>
              </div>

              {/* Sub Party Locations */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <Landmark className="h-3.5 w-3.5 text-blue-500" /> Registered Sub-party Locations
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedParty.subParties && selectedParty.subParties.length > 0 ? (
                    selectedParty.subParties.map(sub => (
                      <span 
                        key={sub} 
                        className="px-3 py-1 bg-slate-105 border border-slate-205 dark:bg-slate-800 dark:border-slate-700 text-xs font-semibold text-slate-650 dark:text-slate-300 rounded-full"
                      >
                        📍 {sub}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">No sub-locations or loading branches registered currently.</span>
                  )}
                </div>
              </div>

              {/* Running Ledger totals panel */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Stat 1 */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950/20 rounded-xl border border-slate-100 dark:border-slate-800/60 leading-normal">
                  <span className="text-[10px] text-slate-450 block uppercase font-bold tracking-wider0">Pending scaling</span>
                  <strong className="text-lg font-mono text-slate-800 dark:text-slate-100 block mt-1">
                    {getPartyTransitHistory(selectedParty.name).filter(v => v.status !== 'Approval' && v.status !== 'Production').length} Vehs
                  </strong>
                </div>

                {/* Stat 2 */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950/20 rounded-xl border border-slate-100 dark:border-slate-800/60 leading-normal">
                  <span className="text-[10px] text-slate-455 block uppercase font-bold tracking-wider0">Fully clearance</span>
                  <strong className="text-lg font-mono text-slate-850 dark:text-slate-100 block mt-1">
                    {getPartyTransitHistory(selectedParty.name).filter(v => v.status === 'Approval' || v.status === 'Production').length} Bill slips
                  </strong>
                </div>

                {/* Stat 3 */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950/20 rounded-xl border border-slate-100 dark:border-slate-800/60 leading-normal">
                  <span className="text-[10px] text-slate-455 block uppercase font-bold tracking-wider0">Calculated freight Fares</span>
                  <strong className="text-lg font-mono text-blue-500 block mt-1">
                    ₹{getPartyTransitHistory(selectedParty.name).reduce((sum, v) => sum + (v.vehicleFare || 0), 0).toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>

              {/* Details of Transit logs Specific to selected contractor */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-indigo-505" /> Sourced fleet arrivals Ledger
                </h4>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 dark:border-slate-800 text-slate-450 font-bold uppercase text-[9px] tracking-wider">
                        <th className="py-2">Vehicle ID</th>
                        <th className="py-2">Plate No</th>
                        <th className="py-2">Size Type</th>
                        <th className="py-2">Fare costs</th>
                        <th className="py-2">Clearance state</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                      {getPartyTransitHistory(selectedParty.name).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400 italic">No fleet records logged for this supplier.</td>
                        </tr>
                      ) : (
                        getPartyTransitHistory(selectedParty.name).map(car => (
                          <tr key={car.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                            <td className="py-2.5 font-mono text-[10px] text-slate-450">{car.id}</td>
                            <td className="py-2.5 font-black font-mono text-slate-800 dark:text-slate-100">{car.vehicleNumber}</td>
                            <td className="py-2.5">{car.vehicleType} length ({car.woodType})</td>
                            <td className="py-2.5 font-mono text-blue-500">₹{car.vehicleFare?.toLocaleString()}</td>
                            <td className="py-2.5">
                              <span className={`inline-block text-[9px] font-black uppercase rounded px-1.5 py-0.5 tracking-wider ${
                                (car.status === 'Approval' || car.status === 'Production') ? 'bg-emerald-50 text-emerald-800 border border-emerald-500/10' : 'bg-amber-50 text-amber-805 border border-amber-500/10'
                              }`}>
                                {car.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sourced Volumes detailed CFT records lists */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-emerald-505" /> scaling volume index logs
                </h4>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 dark:border-slate-800 text-slate-455 font-bold uppercase text-[9px] tracking-wider">
                        <th className="py-2">Scaling Date</th>
                        <th className="py-2">Vehicle</th>
                        <th className="py-2">Cubic Volume (CFT)</th>
                        <th className="py-2">Total logs qty</th>
                        <th className="py-2">Supervisor approval</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                      {getPartyMeasurementHistory(selectedParty.name).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400 italic">No wood measurements scaling logged.</td>
                        </tr>
                      ) : (
                        getPartyMeasurementHistory(selectedParty.name).map(rec => (
                          <tr key={rec.vehicleId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                            <td className="py-2.5 font-mono">{rec.date}</td>
                            <td className="py-2.5 font-bold font-mono text-slate-850 dark:text-slate-205">{rec.vehicleNumber}</td>
                            <td className="py-2.5 font-mono text-indigo-500 font-bold">{rec.totalCubicVolume.toFixed(2)} CFT</td>
                            <td className="py-2.5 font-mono">{rec.totalPcs} Pcs</td>
                            <td className="py-2.5">
                              <span className={`inline-block text-[8px] font-black uppercase rounded ${
                                rec.isApproved ? 'text-emerald-500' : 'text-amber-500'
                              }`}>
                                {rec.isApproved ? 'Sign cleared' : 'Awaiting sign'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Notes block */}
              {selectedParty.notes && (
                <div className="p-3 bg-slate-50 dark:bg-slate-950/20 border rounded-lg text-slate-500 text-xs leading-normal">
                  <strong>Notes:</strong> {selectedParty.notes}
                </div>
              )}

            </div>
          ) : (
            <div className="py-20 text-center text-slate-400 italic">
              Please select or create a supplier contractor from the left panel listing.
            </div>
          )}
        </div>

      </div>

      {/* Add Contractor Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl shadow-2xl border flex flex-col max-h-[90vh] overflow-hidden ${
            darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-205 text-slate-850'
          }`}>
            <div className="p-4 border-b border-slate-105 dark:border-slate-800 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-bold uppercase tracking-wide">
                {editingParty ? '🔧 Update Sourcing Contractor' : '📇 Register New woodlands Contractor'}
              </h3>
              <button 
                onClick={() => {
                  setShowAddModal(false);
                  resetFormValues();
                }}
                className="p-1 hover:bg-slate-105 dark:hover:bg-slate-850 rounded text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
              
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="party-form-name">
                  Contractor Firm Name
                </label>
                <input
                  id="party-form-name"
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold"
                  placeholder="e.g. Gaurav Timbers Ltd"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="party-form-contact">
                  Core Contact Telephone Number
                </label>
                <input
                  id="party-form-contact"
                  type="text"
                  value={formContact}
                  onChange={(e) => setFormContact(e.target.value)}
                  className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  placeholder="e.g. +91 94160-XXXXX"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                  Contractor Sourcing Sub-party Depots
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formSubPartyInput}
                    onChange={(e) => setFormSubPartyInput(e.target.value)}
                    className="flex-1 px-3 py-1 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:outline-none"
                    placeholder="e.g. Yamunanagar Depot"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSubPartyToTempList())}
                  />
                  <button
                    type="button"
                    onClick={addSubPartyToTempList}
                    className="px-3 bg-slate-105 border dark:bg-slate-800 dark:border-slate-700 text-xs rounded hover:bg-slate-200"
                  >
                    + Add
                  </button>
                </div>

                {/* Sub parties tags list representing elements */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {formSubPartiesList.map((tag, idx) => (
                    <span 
                      key={tag} 
                      className="inline-flex items-center gap-1 text-[10px] bg-slate-100 hover:bg-slate-205 dark:bg-slate-805 px-2 py-0.5 rounded font-medium"
                    >
                      {tag}
                      <X className="h-3 w-3 text-slate-400 cursor-pointer" onClick={() => removeSubPartyFromTempList(idx)} />
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="party-form-notes">
                  Account Notes / Remarks
                </label>
                <textarea
                  id="party-form-notes"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  rows={2}
                  className="w-full p-2.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="Payment configurations, standard rates details..."
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-105 dark:border-slate-830">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetFormValues();
                  }}
                  className="px-4 py-2 border border-slate-205 hover:bg-slate-105 rounded text-xs text-slate-650 shrink-0 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded shadow"
                >
                  {editingParty ? 'Save Changes' : 'Register Contractor'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
