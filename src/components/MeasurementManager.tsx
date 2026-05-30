/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MeasurementRecord, Vehicle, User, SystemSettings } from '../types';
import { adToBs } from '../utils/nepaliCalendar';
import { 
  Plus, Edit, Search, Ruler, Printer, CheckCircle, Clock, Save, 
  Trash2, X, AlertCircle, RefreshCw, FileText, TrendingUp, Sparkles, ChevronDown, Check
} from 'lucide-react';

interface MeasurementManagerProps {
  measurements: MeasurementRecord[];
  vehicles: Vehicle[];
  onAddMeasurement: (record: Omit<MeasurementRecord, 'totalCubicVolume' | 'totalPcs' | 'isApproved' | 'reMeasuredCount'>) => void;
  onUpdateMeasurement: (vehicleId: string, updatedFields: Partial<MeasurementRecord>) => void;
  onApproveMeasurement: (vehicleId: string, approvedBy: string) => void;
  currentUser: User;
  settings: SystemSettings;
  darkMode: boolean;
  activeMeasurementPayload?: { vehicleId: string; triggerForm: boolean } | null;
}

export default function MeasurementManager({
  measurements,
  vehicles,
  onAddMeasurement,
  onUpdateMeasurement,
  onApproveMeasurement,
  currentUser,
  settings,
  darkMode,
  activeMeasurementPayload
}: MeasurementManagerProps) {
  // Modal tracking states
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MeasurementRecord | null>(null);
  
  // Filtering and Search criteria states
  const [searchQuery, setSearchQuery] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<string>('All');
  const [woodSpecFilter, setWoodSpecFilter] = useState<string>('All');

  // Active form field variables
  const [formVehicleId, setFormVehicleId] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().substring(0, 10));
  
  // 4ft log inputs
  const [gradeA, setGradeA] = useState<number>(0);
  const [gradeB, setGradeB] = useState<number>(0);
  const [gradeC, setGradeC] = useState<number>(0);
  const [gradeD, setGradeD] = useState<number>(0);
  const [pcs, setPcs] = useState<number>(0);
  const [mixTotal, setMixTotal] = useState<number>(0);

  // 6ft log inputs
  const [futta6, setFutta6] = useState<number>(0);
  const [futta6Pcs, setFutta6Pcs] = useState<number>(0);

  const [remarks, setRemarks] = useState('');
  
  // Validation errors tracker
  const [valError, setValError] = useState<string | null>(null);

  // Handle callback triggers from Dashboard quick clicks
  React.useEffect(() => {
    if (activeMeasurementPayload?.vehicleId && activeMeasurementPayload?.triggerForm) {
      const existing = measurements.find(m => m.vehicleId === activeMeasurementPayload.vehicleId);
      if (existing) {
        handleEditClick(existing);
      } else {
        handleAddNewForVehicle(activeMeasurementPayload.vehicleId);
      }
    }
  }, [activeMeasurementPayload]);

  // Derive target vehicle parameters for selection
  const selectedVehicleObj = vehicles.find(v => v.id === formVehicleId);

  // Quick loaders for a new logging entry focused on a selected vehicle queue
  const handleAddNewForVehicle = (vId: string) => {
    resetFormValues();
    const target = vehicles.find(v => v.id === vId);
    if (target) {
      setFormVehicleId(target.id);
      setFormDate(target.date);
    }
    setEditingRecord(null);
    setShowFormModal(true);
  };

  const handleEditClick = (rec: MeasurementRecord) => {
    setEditingRecord(rec);
    setFormVehicleId(rec.vehicleId);
    setFormDate(rec.date);
    
    // Fill values
    setGradeA(rec.gradeA);
    setGradeB(rec.gradeB);
    setGradeC(rec.gradeC);
    setGradeD(rec.gradeD);
    setPcs(rec.pcs);
    setMixTotal(rec.mixTotal);
    
    setFutta6(rec.futta6);
    setFutta6Pcs(rec.futta6Pcs);
    setRemarks(rec.remarks);

    setValError(null);
    setShowFormModal(true);
  };

  const resetFormValues = () => {
    setFormVehicleId('');
    setFormDate(new Date().toISOString().substring(0, 10));
    setGradeA(0);
    setGradeB(0);
    setGradeC(0);
    setGradeD(0);
    setPcs(0);
    setMixTotal(0);
    setFutta6(0);
    setFutta6Pcs(0);
    setRemarks('');
    setValError(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValError(null);

    if (!formVehicleId) {
      setValError('Please select a target physical vehicle in yard queues.');
      return;
    }

    const v = vehicles.find(item => item.id === formVehicleId);
    if (!v) {
      setValError('Fatal: Selected vehicle ID is missing from registry.');
      return;
    }

    // Mathematical safety validation constraints
    if (gradeA < 0 || gradeB < 0 || gradeC < 0 || gradeD < 0 || pcs < 0 || mixTotal < 0 || futta6 < 0 || futta6Pcs < 0) {
      setValError('Validation failure: Measurements cannot contain negative values.');
      return;
    }

    // Auto Calculations
    const calculatedTotalGrade = gradeA + gradeB + gradeC + gradeD;

    const payload = {
      vehicleId: v.id,
      date: formDate,
      vehicleNumber: v.vehicleNumber,
      partyName: v.partyName,
      subPartyName: v.subPartyName || '',
      vehicleFare: v.vehicleFare || 0,
      vehicleType: v.vehicleType,
      woodType: v.woodType,
      
      gradeA,
      gradeB,
      gradeC,
      gradeD,
      totalGrade: calculatedTotalGrade,
      pcs,
      mixTotal: mixTotal || calculatedTotalGrade, // fallback mix to grade-sum if missing
      
      futta6,
      futta6Pcs,
      remarks
    };

    if (editingRecord) {
      // Re-measure audit logging handler
      onUpdateMeasurement(editingRecord.vehicleId, {
        ...payload,
        reMeasuredCount: editingRecord.reMeasuredCount + 1, // trigger counter logs
        isApproved: false // reset approval status since metrics changed
      });
      setEditingRecord(null);
    } else {
      // Prevent duplicate measurements
      const alreadyMeasured = measurements.some(m => m.vehicleId === v.id);
      if (alreadyMeasured) {
        setValError(`Yard Error: Measurements already registered for vehicle ${v.vehicleNumber}. Please edit the existing record instead.`);
        return;
      }
      onAddMeasurement(payload);
    }

    setShowFormModal(false);
    resetFormValues();
  };

  // Official Invoice Scaling Slip printable layout popup
  const handlePrintSlip = (rec: MeasurementRecord) => {
    const win = window.open('', '_blank');
    if (!win) return;

    // Apply algebraic formulas to report calculations representing ERP values
    const vol4ft = rec.gradeA + rec.gradeB + rec.gradeC + rec.gradeD;
    const vol6ft = rec.futta6;
    const combinedVol = rec.totalCubicVolume;
    const totalLogPcs = rec.totalPcs;

    win.document.write(`
      <html>
        <head>
          <title>Timber Measurement Slip - ${rec.vehicleNumber}</title>
          <style>
            @media print {
              body { margin: 0; padding: 20px; color: #000; font-family: 'Inter', sans-serif; }
              .no-print { display: none; }
            }
            body { font-family: system-ui, -apple-system, sans-serif; color: #1e293b; padding: 30px; line-height: 1.4; }
            .slip-box { border: 2px solid #0f172a; padding: 30px; max-width: 650px; margin: 0 auto; border-radius: 8px; }
            .header { text-align: center; border-bottom: 2px double #0f172a; padding-bottom: 15px; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 22px; font-weight: 850; letter-spacing: -0.5px; }
            .header p { margin: 5px 0 0; font-size: 11px; color: #475569; }
            .grid-meta { display: grid; grid-template-cols: 1fr 1fr; gap: 15px; margin-bottom: 25px; font-size: 12px; }
            .meta-item { border-bottom: 1px dashed #cbd5e1; padding: 4px 0; }
            .table-results { w-full; width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 12px; }
            .table-results th { border: 1px solid #1e293b; background-color: #f1f5f9; padding: 8px; font-weight: bold; }
            .table-results td { border: 1px solid #1e293b; padding: 8px; }
            .summary-box { background-color: #f8fafc; border: 1px solid #0f172a; padding: 15px; border-radius: 6px; font-size: 12px; margin-bottom: 30px; }
            .footer-sigs { display: grid; grid-template-cols: 1fr 1fr 1fr; gap: 20px; margin-top: 40px; text-align: center; font-size: 11px; }
            .sig-line { border-top: 1px solid #475569; padding-top: 5px; margin-top: 45px; }
            .stamp { border: 2px solid #2563eb; color: #2563eb; font-weight: bold; display: inline-block; padding: 5px 10px; border-radius: 4px; uppercase; font-size: 11px; margin-top: 10px; transform: rotate(-3deg); }
          </style>
        </head>
        <body onload="window.print()">
          <div class="slip-box">
            <div class="header">
              <h1>${settings.companyName.toUpperCase()}</h1>
              <p>${settings.companyAddress} • Tel: ${settings.companyContact}</p>
              <h3 style="margin: 10px 0 0; text-transform: uppercase; font-size: 14px; letter-spacing: 1px; color: #1e3a8a;">WOOD MEASUREMENT TRANSACTION SLIP</h3>
            </div>

            <div class="grid-meta">
              <div class="meta-item"><strong>Slip Pass ID:</strong> SLIP-${rec.vehicleId}</div>
              <div class="meta-item" style="text-align: right;"><strong>Scaling Date:</strong> ${adToBs(rec.date)} BS (${rec.date} AD)</div>
              <div class="meta-item"><strong>Vehicle Reg Number:</strong> ${rec.vehicleNumber}</div>
              <div class="meta-item" style="text-align: right;"><strong>Truck Fleet Size:</strong> ${rec.vehicleType}</div>
              <div class="meta-item"><strong>Sourcing Contractor:</strong> ${rec.partyName}</div>
              <div class="meta-item" style="text-align: right;"><strong>Wood Type Cargo:</strong> ${rec.woodType}</div>
              ${rec.subPartyName ? `<div class="meta-item"><strong>Sub-party yard:</strong> ${rec.subPartyName}</div>` : ''}
              <div class="meta-item" style="text-align: right;"><strong>Freight Fare Allocated:</strong> ₹${rec.vehicleFare.toLocaleString('en-IN')}</div>
            </div>

            <h4 style="margin: 0 0 10px; border-bottom: 2px solid #0f172a; font-size: 12px; color: #1e3a8a;">SCALED DIMENSIONS LEDGER</h4>
            
            <table class="table-results">
              <thead>
                <tr>
                  <th>Log Wood Segment</th>
                  <th>Core Grade Ratings / Metrics</th>
                  <th>PCS count</th>
                  <th>Cubic volume (CFT)</th>
                </tr>
              </thead>
              <tbody>
                ${rec.woodType !== '6ft' ? `
                <tr>
                  <td><strong>4 Feet logs</strong></td>
                  <td>
                    A: ${rec.gradeA.toFixed(2)} | B: ${rec.gradeB.toFixed(2)} | C: ${rec.gradeC.toFixed(2)} | D: ${rec.gradeD.toFixed(2)}
                  </td>
                  <td>${rec.pcs}</td>
                  <td>${vol4ft.toFixed(2)} CFT</td>
                </tr>
                ` : ''}
                ${rec.woodType !== '4ft' ? `
                <tr>
                  <td><strong>6 Feet logs (6 Futta)</strong></td>
                  <td>Standard 6 Futta Multiplier Logs</td>
                  <td>${rec.futta6Pcs}</td>
                  <td>${vol6ft.toFixed(2)} CFT</td>
                </tr>
                ` : ''}
                <tr style="font-weight: bold; background-color: #f8fafc;">
                  <td colspan="2" style="text-align: right;">LOGS COMBINED OUTCOME:</td>
                  <td>${totalLogPcs} PCS</td>
                  <td>${combinedVol.toFixed(2)} CFT</td>
                </tr>
              </tbody>
            </table>

            <div class="summary-box">
              <strong>Transaction Remarks / Comments:</strong><br/>
              ${rec.remarks || 'No supervisor remarks recorded. General compliance and safety standards verified.'}
              <br/><br/>
              <span style="font-size: 11px; color:#475569;">
                Auto-calculated factor volume: ${combinedVol.toFixed(2)} CFT Cubic Feet. <br/>
                Re-measure sessions logged: ${rec.reMeasuredCount} times.
              </span>
            </div>

            <div style="text-align: right; margin-bottom: 20px;">
              ${rec.isApproved ? `
                <div class="stamp">APPROVED FOR DISPATCH<br/>Sign: ${rec.approvedBy} • ${new Date(rec.approvedAt || '').toLocaleDateString()}</div>
              ` : `
                <div style="border: 2px dashed #94a3b8; color: #64748b; font-weight: bold; display: inline-block; padding: 5px 10px; border-radius: 4px; font-size: 11px;">AWAITING SUPERVISOR APPROVAL</div>
              `}
            </div>

            <div class="footer-sigs">
              ${settings.reportSignatures.map(sig => `
                <div>
                  <div class="sig-line"></div>
                  <span>${sig}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </body>
      </html>
    `);
    win.document.close();
  };

  // Filter logs logic
  const filteredRecords = measurements.filter(r => {
    const matchesSearch = 
      r.vehicleNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.partyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.vehicleId.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesApproval = 
      approvalFilter === 'All' || 
      (approvalFilter === 'Approved' && r.isApproved) || 
      (approvalFilter === 'Pending' && !r.isApproved);

    const matchesWoodSpec = 
      woodSpecFilter === 'All' || r.woodType === woodSpecFilter;

    return matchesSearch && matchesApproval && matchesWoodSpec;
  });

  // Render inputs based on wood type
  const renderConditionalFields = (wType: string) => {
    const show4ft = wType === '4ft' || wType === '4ft/6ft Both';
    const show6ft = wType === '6ft' || wType === '4ft/6ft Both';

    return (
      <div className="space-y-4">
        {show4ft && (
          <div className="p-4 bg-blue-50/25 border border-l-4 border-blue-500 rounded-xl leading-relaxed space-y-3 dark:bg-blue-900/5 dark:border-blue-800">
            <h4 className="text-[10px] font-bold text-blue-600 uppercase tracking-widest flex items-center gap-1.5 dark:text-blue-400">
              <Sparkles className="h-3.5 w-3.5" /> Core 4 Feet Timber Grading Metrics
            </h4>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] text-slate-450 uppercase font-semibold mb-1" htmlFor="add-gradea">Grade A (CFT)</label>
                <input
                  id="add-gradea"
                  type="number"
                  step="0.01"
                  value={gradeA || ''}
                  onChange={(e) => setGradeA(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded font-mono font-bold text-[13px] text-slate-800 dark:text-white"
                  placeholder="0.00"
                  min={0}
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-450 uppercase font-semibold mb-1" htmlFor="add-gradeb">Grade B (CFT)</label>
                <input
                  id="add-gradeb"
                  type="number"
                  step="0.01"
                  value={gradeB || ''}
                  onChange={(e) => setGradeB(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded font-mono font-bold text-[13px] text-slate-800 dark:text-white"
                  placeholder="0.00"
                  min={0}
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-450 uppercase font-semibold mb-1" htmlFor="add-gradec">Grade C (CFT)</label>
                <input
                  id="add-gradec"
                  type="number"
                  step="0.01"
                  value={gradeC || ''}
                  onChange={(e) => setGradeC(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded font-mono font-bold text-[13px] text-slate-800 dark:text-white"
                  placeholder="0.00"
                  min={0}
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-450 uppercase font-semibold mb-1" htmlFor="add-graded">Grade D (CFT)</label>
                <input
                  id="add-graded"
                  type="number"
                  step="0.01"
                  value={gradeD || ''}
                  onChange={(e) => setGradeD(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded font-mono font-bold text-[13px] text-slate-800 dark:text-white"
                  placeholder="0.00"
                  min={0}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/50">
              <div>
                <label className="block text-[10px] text-slate-450 uppercase font-semibold mb-1" htmlFor="add-pcs">PCS Quantities</label>
                <input
                  id="add-pcs"
                  type="number"
                  value={pcs || ''}
                  onChange={(e) => setPcs(parseInt(e.target.value) || 0)}
                  className="w-full px-2.5 py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded font-mono font-bold text-[13px] text-slate-800 dark:text-white"
                  placeholder="0"
                  min={0}
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[10px] text-slate-450 uppercase font-semibold mb-1" htmlFor="add-mix">
                  Grade Wood Sum CFT
                </label>
                <div className="py-1 px-1 font-mono font-bold text-slate-800 dark:text-white text-[13px]">
                  ⚽ Auto calculated: <strong className="text-blue-500">{(gradeA + gradeB + gradeC + gradeD).toFixed(2)} CFT</strong>
                </div>
              </div>
            </div>

          </div>
        )}

        {show6ft && (
          <div className="p-4 bg-emerald-50/25 border border-l-4 border-emerald-500 rounded-xl leading-relaxed space-y-3 dark:bg-emerald-900/5 dark:border-emerald-800">
            <h4 className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1.5 dark:text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" /> Core 6 Feet Log Scaling (6 Futta) Metrics
            </h4>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-slate-450 uppercase font-semibold mb-1" htmlFor="add-6futta">6 Futta Volume (CFT)</label>
                <input
                  id="add-6futta"
                  type="number"
                  step="0.01"
                  value={futta6 || ''}
                  onChange={(e) => setFutta6(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded font-mono font-bold text-[13px] text-slate-800 dark:text-white"
                  placeholder="0.00"
                  min={0}
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-450 uppercase font-semibold mb-1" htmlFor="add-6pcs">6 Futta PCS count</label>
                <input
                  id="add-6pcs"
                  type="number"
                  value={futta6Pcs || ''}
                  onChange={(e) => setFutta6Pcs(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded font-mono font-bold text-[13px] text-slate-800 dark:text-white"
                  placeholder="0"
                  min={0}
                />
              </div>
            </div>
          </div>
        )}

        {/* Global summary preview inside form */}
        <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border flex justify-between text-xs font-bold leading-normal">
          <div className="text-slate-450 uppercase tracking-wider text-[9px] flex flex-col justify-center">Estimated summary parameters:</div>
          <div className="text-right">
            <span className="block">Volume: <strong className="text-indigo-500 font-mono text-[13px]">{(gradeA + gradeB + gradeC + gradeD + futta6).toFixed(2)} CFT</strong></span>
            <span className="block mt-0.5 text-[10px] text-slate-400">Log Count: <strong className="text-slate-700 dark:text-slate-200 font-mono">{pcs + futta6Pcs} Pcs</strong></span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Header operations */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Timber Scaling Console</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track cubic timber volumes, apply formulas across wood grades (A/B/C/D), perform re-measure loops, and issue supervisor clearances.
          </p>
        </div>
        
        {/* Simple loader to trigger active yard entries measurement quickly */}
        <div className="flex items-center gap-2">
          {vehicles.filter(v => v.status === 'Queue Waiting').length > 0 ? (
            <div className="relative">
              <button 
                id="add-measurement-btn"
                className="flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-md transition active:translate-y-px"
                onClick={() => setShowFormModal(true)}
              >
                <Plus className="h-4 w-4" />
                <span>Log Mill Scaling Metrics</span>
              </button>
            </div>
          ) : (
            <button 
              disabled
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-300 dark:bg-slate-800 text-slate-400 text-xs font-bold rounded-lg cursor-not-allowed"
              title="All arrival vehicles are scaled currently"
            >
              <span>All Queue scaled</span>
            </button>
          )}
        </div>
      </div>

      {/* Main search and quick options filter */}
      <section className={`p-4 rounded-xl border space-y-4 ${
        darkMode ? 'bg-slate-905 bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Search bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-transparent border border-slate-305 dark:border-slate-800 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
              placeholder="Search via Vehicle Number, contractor..."
            />
          </div>

          {/* Sourcing Wood Filter */}
          <div>
            <select
              value={woodSpecFilter}
              onChange={(e) => setWoodSpecFilter(e.target.value)}
              className="w-full py-1.5 px-3 bg-transparent border border-slate-305 dark:border-slate-800 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="All">All wood specifications</option>
              <option value="4ft">4ft only specs</option>
              <option value="6ft">6ft only specs</option>
              <option value="4ft/6ft Both">Both 4ft/6ft specs</option>
            </select>
          </div>

          {/* Validation Status Filter */}
          <div>
            <select
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value)}
              className="w-full py-1.5 px-3 bg-transparent border border-slate-305 dark:border-slate-800 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="All">All Verification Statuses</option>
              <option value="Approved">Approved Transactions</option>
              <option value="Pending">Pending (Needs approval)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Primary table showing ledger outputs */}
      <section className={`border rounded-xl overflow-hidden ${
        darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="overflow-x-auto min-w-full">
          <table className="w-full text-left text-xs border-collapse font-sans">
            <thead>
              <tr className="border-b bg-slate-50 dark:bg-slate-800/40 border-slate-105 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Slip Reference</th>
                <th className="py-3 px-4">Vehicle Detail</th>
                <th className="py-3 px-4">Contractor Sourced</th>
                <th className="py-3 px-4">4ft Logs grading details</th>
                <th className="py-3 px-4">6ft (6 Futta) CFT</th>
                <th className="py-3 px-4">Total volume cft</th>
                <th className="py-3 px-4">Verification Clearance</th>
                <th className="py-3 px-4 text-center">Operational actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-105 dark:divide-slate-800/50">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-450">
                    No active raw wood measurements found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => {
                  const volCombined = item.totalCubicVolume;
                  const totalLogCount = item.totalPcs;

                  return (
                    <tr key={item.vehicleId} className="hover:bg-slate-50/60 dark:hover:bg-slate-850/40 transition">
                      
                      {/* Reference slip date */}
                      <td className="py-3.5 px-4 font-mono">
                        <span className="font-bold text-slate-400 block text-[9px]">ID: {item.vehicleId.slice(-4)}</span>
                        <span className="text-slate-900 dark:text-gray-100 font-extrabold block text-xs">
                          {adToBs(item.date)} <span className="text-[10px] text-indigo-500 font-normal">BS</span>
                        </span>
                        <span className="text-[10px] text-slate-450 block font-normal">{item.date} <span className="text-[9px] text-slate-450 font-normal">AD</span></span>
                      </td>

                      {/* Number Plate detail */}
                      <td className="py-3.5 px-4 font-mono">
                        <span className="font-black text-slate-900 dark:text-white text-[13px]">{item.vehicleNumber}</span>
                        <span className="text-[10px] text-slate-450 uppercase block font-semibold">{item.vehicleType}</span>
                      </td>

                      {/* Contractor detail */}
                      <td className="py-3.5 px-4 font-semibold">
                        <span className="text-slate-800 dark:text-slate-250 block">{item.partyName}</span>
                        {item.subPartyName && <span className="text-[10px] text-slate-400 font-mono font-normal">↳ {item.subPartyName}</span>}
                      </td>

                      {/* 4ft grade breakdown */}
                      <td className="py-3.5 px-4">
                        {item.woodType !== '6ft' ? (
                          <div className="space-y-0.5 leading-tight">
                            <span className="block text-[10px] text-slate-650 dark:text-slate-350">
                              A:<strong>{item.gradeA.toFixed(1)}</strong> | B:<strong>{item.gradeB.toFixed(1)}</strong> | C:<strong>{item.gradeC.toFixed(1)}</strong> | D:<strong>{item.gradeD.toFixed(1)}</strong>
                            </span>
                            <span className="text-[10px] text-slate-450 block font-mono">
                              Total: <strong>{item.totalGrade.toFixed(1)} CFT</strong> ({item.pcs} Pcs)
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Not applicable</span>
                        )}
                      </td>

                      {/* 6ft details */}
                      <td className="py-3.5 px-4 font-mono font-medium">
                        {item.woodType !== '4ft' ? (
                          <div className="leading-tight">
                            <span className="block text-[11px] text-slate-850 dark:text-slate-105">{item.futta6.toFixed(1)} CFT</span>
                            <span className="text-[10px] text-slate-450 block">↳ {item.futta6Pcs} Pcs</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Not applicable</span>
                        )}
                      </td>

                      {/* Auto calculated total CFT */}
                      <td className="py-3.5 px-4">
                        <div className="font-sans leading-tight">
                          <span className="text-sm font-black text-indigo-500 font-mono block">{volCombined.toFixed(1)} <sub className="text-[10px] font-sans font-medium text-slate-450">CFT</sub></span>
                          <span className="text-[10px] text-slate-450 block font-mono">Σ Count: <strong>{totalLogCount} Pcs</strong></span>
                        </div>
                      </td>

                      {/* Approved label block */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1">
                          <span className={`inline-flex items-center gap-1.5 text-[9px] font-bold uppercase rounded px-2.1 py-0.5 border w-max ${
                            item.isApproved 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/20 dark:text-emerald-400' 
                              : 'bg-red-50 text-red-700 border-red-300 dark:bg-red-955/20 dark:text-red-450 animate-pulse'
                          }`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            {item.isApproved ? 'Sign Clear' : 'Unsigned'}
                          </span>
                          
                          {item.reMeasuredCount > 0 && (
                            <span className="text-[9px] text-slate-400 font-mono">⚡ Scale updates: <strong>{item.reMeasuredCount}</strong></span>
                          )}

                          {item.isApproved && item.approvedBy && (
                            <span className="text-[9px] text-slate-500 font-mono">By: @{item.approvedBy}</span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          
                          {/* Approval Switcher (only admins or super admins can sign approval) */}
                          {!item.isApproved && ['Super Admin', 'Admin'].includes(currentUser.role) && (
                            <button
                              onClick={() => {
                                onApproveMeasurement(item.vehicleId, currentUser.username);
                              }}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[10px] flex items-center gap-0.5 shadow transition"
                              title="Sign and certify timber volume invoice"
                            >
                              <Check className="h-3 w-3" />
                              <span>Clear Slip</span>
                            </button>
                          )}

                          {/* Print Slip */}
                          <button
                            onClick={() => handlePrintSlip(item)}
                            className="p-1.5 hover:bg-slate-105 dark:hover:bg-slate-800 rounded text-slate-650 dark:text-slate-350"
                            title="Print Transaction Scaling Bill"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>

                          {/* Edit / Remeasure option */}
                          {['Super Admin', 'Admin', 'Measurement Staff'].includes(currentUser.role) && (
                            <button
                              onClick={() => handleEditClick(item)}
                              className="p-1.5 hover:bg-slate-105 dark:hover:bg-slate-800 rounded text-amber-500"
                              title="Re-measure dimensions (increment override logs)"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Logging Measurement Input Form Modal */}
      {showFormModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-xl rounded-2xl shadow-2xl border flex flex-col max-h-[90vh] overflow-hidden ${
            darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-850'
          }`}>
            <div className="p-4 border-b border-slate-105 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/20">
              <h3 className="text-sm font-bold uppercase tracking-wide flex items-center gap-2">
                <Ruler className="h-4 w-4 text-blue-500 animate-spin" />
                {editingRecord ? `🔧 Re-measure Cargo Dimensions: ${editingRecord.vehicleNumber}` : '📐 Log Timber scale metrics'}
              </h3>
              <button 
                onClick={() => {
                  setShowFormModal(false);
                  setEditingRecord(null);
                }}
                className="p-1 hover:bg-slate-105 dark:hover:bg-slate-800 rounded"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
              
              {valError && (
                <div className="p-3 bg-red-50 text-red-800 border-l-4 border-red-500 rounded text-xs flex gap-2 items-start" id="measure-error animate-shake">
                  <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  <span>{valError}</span>
                </div>
              )}

              {/* Form header: Pick Vehicle */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-measure-vehicle">
                  Select Yard Ingress Vehicle
                </label>
                {editingRecord ? (
                  <div className="p-2.5 bg-slate-100 dark:bg-slate-950/40 border rounded text-xs uppercase font-mono font-bold text-slate-500 flex justify-between">
                    <span>{editingRecord.vehicleNumber} ({editingRecord.vehicleId})</span>
                    <span>Spec: {editingRecord.woodType}</span>
                  </div>
                ) : (
                  <select
                    id="add-measure-vehicle"
                    value={formVehicleId}
                    onChange={(e) => {
                      setFormVehicleId(e.target.value);
                      const matched = vehicles.find(v => v.id === e.target.value);
                      if (matched) {
                        setFormDate(matched.date);
                      }
                    }}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-2 focus:ring-blue-500 focus:outline-none uppercase font-mono font-bold"
                    required
                  >
                    <option value="">-- Click to select queue truck --</option>
                    {vehicles
                      .filter(v => v.status === 'Queue Waiting')
                      .map(car => (
                        <option key={car.id} value={car.id}>
                          {car.vehicleNumber} ({car.partyName.slice(0,10)}.. - {car.woodType})
                        </option>
                      ))}
                  </select>
                )}
              </div>

              {/* Readonly specs parameters for selected truck */}
              {selectedVehicleObj && (
                <div className="p-3 bg-indigo-50/15 border border-indigo-150/40 dark:bg-indigo-950/5 rounded-lg grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-450 block">Contractor supplier:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{selectedVehicleObj.partyName}</strong>
                    {selectedVehicleObj.subPartyName && <span className="block text-[10px] text-slate-400">↳ {selectedVehicleObj.subPartyName}</span>}
                  </div>
                  <div>
                    <span className="text-slate-450 block">Length & wood Spec:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{selectedVehicleObj.vehicleType} • {selectedVehicleObj.woodType}</strong>
                  </div>
                </div>
              )}

              {/* Conditional rendering of grading fields based on wood specs */}
              {selectedVehicleObj ? (
                renderConditionalFields(selectedVehicleObj.woodType)
              ) : editingRecord ? (
                renderConditionalFields(editingRecord.woodType)
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs italic border border-dashed rounded-lg">
                  Please pick an arriving vehicle queue from the select box above to display conditional wood specs scaling fields.
                </div>
              )}

              {/* Remarks */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-remarks">
                  Supervisor Remarks & Comments
                </label>
                <textarea
                  id="add-remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={2}
                  className="w-full p-2.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="e.g. Grade A log stacked standard height, moisture checklist cleared..."
                />
              </div>

              {/* Form buttons */}
              <div className="flex gap-3 justify-end pt-4 border-t border-slate-105 dark:border-slate-830">
                <button
                  type="button"
                  onClick={() => {
                    setShowFormModal(false);
                    setEditingRecord(null);
                  }}
                  className="px-4 py-2 border border-slate-205 hover:bg-slate-105 dark:hover:bg-slate-800 rounded text-xs text-slate-650 shrink-0 font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={!selectedVehicleObj && !editingRecord}
                  className={`px-6 py-2 rounded text-white font-bold text-xs shadow ${
                    (selectedVehicleObj || editingRecord) 
                      ? 'bg-blue-600 hover:bg-blue-700' 
                      : 'bg-slate-300 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Save className="h-3.5 w-3.5 inline mr-1" />
                  {editingRecord ? 'Save Changes' : 'Register Measurements'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
