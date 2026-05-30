/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Vehicle, VehicleType, WoodType, VehicleStatus, Party, User } from '../types';
import { generateSVGQRCode } from '../data/mockData';
import { adToBs, bsToAd } from '../utils/nepaliCalendar';
import { 
  Plus, Edit, Search, Filter, Printer, QrCode, Upload, Download, 
  Trash2, AlertTriangle, CheckCircle, FileSpreadsheet, X, HelpCircle, FileText, ShieldAlert
} from 'lucide-react';

interface VehicleManagerProps {
  vehicles: Vehicle[];
  onAddVehicle: (vehicleData: Omit<Vehicle, 'id' | 'qrCode' | 'createdAt' | 'createdBy'>) => void;
  onUpdateVehicle: (id: string, updatedFields: Partial<Vehicle>) => void;
  onDeleteVehicle: (id: string) => void;
  parties: Party[];
  currentUser: User;
  darkMode: boolean;
}

export default function VehicleManager({
  vehicles,
  onAddVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
  parties,
  currentUser,
  darkMode
}: VehicleManagerProps) {
  // Modal toggle state managers
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [selectedQRVehicle, setSelectedQRVehicle] = useState<Vehicle | null>(null);
  
  // Custom non-blocking modal confirmation dialog state
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmText?: string;
    isDestructive?: boolean;
    onConfirm: () => void;
  } | null>(null);
  
  // Search parameters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [woodFilter, setWoodFilter] = useState<string>('All');
  const [partySearch, setPartySearch] = useState('');
  
  // Form elements hooks
  const [formDate, setFormDate] = useState(() => new Date().toISOString().substring(0, 10));
  const [formNepaliDate, setFormNepaliDate] = useState(() => adToBs(new Date().toISOString().substring(0, 10)));
  const [formVehicleNumber, setFormVehicleNumber] = useState('');
  const [formPartyName, setFormPartyName] = useState('');
  const [formSubPartyName, setFormSubPartyName] = useState('');
  const [formDriverName, setFormDriverName] = useState('');
  const [formDriverContact, setFormDriverContact] = useState('');
  const [formFare, setFormFare] = useState<number>(0);
  const [formVehicleType, setFormVehicleType] = useState<VehicleType>('20ft');
  const [formWoodType, setFormWoodType] = useState<WoodType>('4ft');
  const [formStatus, setFormStatus] = useState<VehicleStatus>('Vehicle Entry');

  // Suggestions listing helper state
  const [showPartySuggestions, setShowPartySuggestions] = useState(false);
  const [showSubPartySuggestions, setShowSubPartySuggestions] = useState(false);

  // Duplication tracking indicator state
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // CSV Drag state hooks
  const [dragActive, setDragActive] = useState(false);
  const [csvStatus, setCsvStatus] = useState<{ type: 'success' | 'refused'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Party Auto-complete trigger handlers
  const handlePartySelect = (partyName: string) => {
    setFormPartyName(partyName);
    setFormSubPartyName(''); // clear sub-party to lock on relevant targets
    setShowPartySuggestions(false);
  };

  const activePartyObj = parties.find(p => p.name === formPartyName);

  // Check for vehicle registrations duplicates dynamically
  const checkDuplicateVehicle = (num: string) => {
    const sanitized = num.trim().replace(/[-\s]/g, '').toUpperCase();
    if (sanitized.length < 4) {
      setDuplicateWarning(null);
      return;
    }
    const matched = vehicles.find(v => 
      v.vehicleNumber.replace(/[-\s]/g, '').toUpperCase() === sanitized && 
      v.status !== 'Approval' && 
      v.status !== 'Production' &&
      v.id !== editingVehicle?.id
    );

    if (matched) {
      setDuplicateWarning(`Warning: Vehicle number already logged active in Yard (ID: ${matched.id}, Status: ${matched.status}). Please confirm!`);
    } else {
      setDuplicateWarning(null);
    }
  };

  // Create submission
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formVehicleNumber.trim() || !formPartyName.trim()) {
      alert('Please provide both the Vehicle Number and Party Name.');
      return;
    }

    const payload = {
      date: formDate,
      vehicleNumber: formVehicleNumber.toUpperCase().trim(),
      partyName: formPartyName.trim(),
      subPartyName: formSubPartyName.trim() || undefined,
      driverName: formDriverName.trim() || undefined,
      driverContact: formDriverContact.trim() || undefined,
      vehicleFare: formFare || undefined,
      vehicleType: formVehicleType,
      woodType: formWoodType,
      status: formStatus
    };

    if (editingVehicle) {
      onUpdateVehicle(editingVehicle.id, {
        ...payload,
        status: formStatus // preserve or update status from edit dialog
      });
      setEditingVehicle(null);
    } else {
      onAddVehicle(payload);
      setShowAddModal(false);
    }

    resetFormValues();
  };

  const resetFormValues = () => {
    const today = new Date().toISOString().substring(0, 10);
    setFormDate(today);
    setFormNepaliDate(adToBs(today));
    setFormVehicleNumber('');
    setFormPartyName('');
    setFormSubPartyName('');
    setFormDriverName('');
    setFormDriverContact('');
    setFormFare(0);
    setFormVehicleType('20ft');
    setFormWoodType('4ft');
    setFormStatus('Vehicle Entry');
    setDuplicateWarning(null);
  };

  const handleEditClick = (car: Vehicle) => {
    setEditingVehicle(car);
    setFormDate(car.date);
    setFormNepaliDate(adToBs(car.date));
    setFormVehicleNumber(car.vehicleNumber);
    setFormPartyName(car.partyName);
    setFormSubPartyName(car.subPartyName || '');
    setFormDriverName(car.driverName || '');
    setFormDriverContact(car.driverContact || '');
    setFormFare(car.vehicleFare || 0);
    setFormVehicleType(car.vehicleType);
    setFormWoodType(car.woodType);
    setFormStatus(car.status);
    setShowAddModal(true);
  };

  const handleDateChangeAd = (adVal: string) => {
    setFormDate(adVal);
    setFormNepaliDate(adToBs(adVal));
  };

  const handleDateChangeBs = (bsVal: string) => {
    setFormNepaliDate(bsVal);
    if (/^\d{4}-\d{2}-\d{2}$/.test(bsVal)) {
      const ad = bsToAd(bsVal);
      if (ad) {
        setFormDate(ad);
      }
    }
  };

  // CSV Bulk Drag-and-drop actions
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const parseCSVRows = (text: string) => {
    try {
      const rows = text.split(/\r?\n/).filter(line => line.trim() !== '');
      if (rows.length <= 1) {
        setCsvStatus({ type: 'refused', message: 'The uploaded file does not contain entries.' });
        return;
      }

      // Check header matches
      const headers = rows[0].split(',').map(h => h.trim().toLowerCase());
      
      let createdCount = 0;
      for (let i = 1; i < rows.length; i++) {
        // Regex to parse comma separation handling optional quotes around strings nicely
        const cells = rows[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(c => c.replace(/^"|"$/g, '').trim());
        if (cells.length < 3) continue;

        const date = cells[0] || new Date().toISOString().substring(0, 10);
        const num = cells[1];
        const party = cells[2];
        const sub = cells[3] || undefined;
        const driver = cells[4] || undefined;
        const contact = cells[5] || undefined;
        const fare = parseFloat(cells[6]) || 0;
        
        // Match VehicleType (fallback map)
        const typeRaw = (cells[7] || '20ft') as VehicleType;
        const type: VehicleType = ['18ft', '20ft', '22ft', '24ft', 'Tractor', 'Others'].includes(typeRaw) 
          ? typeRaw 
          : '20ft';

        const woodRaw = (cells[8] || '4ft') as WoodType;
        const wood: WoodType = ['4ft', '6ft', '4ft/6ft Both'].includes(woodRaw) 
          ? woodRaw 
          : '4ft';

        if (num && party) {
          onAddVehicle({
            date,
            vehicleNumber: num.toUpperCase(),
            partyName: party,
            subPartyName: sub,
            driverName: driver,
            driverContact: contact,
            vehicleFare: fare,
            vehicleType: type,
            woodType: wood,
            status: 'Vehicle Entry'
          });
          createdCount++;
        }
      }

      setCsvStatus({ 
        type: 'success', 
        message: `Successfully imported ${createdCount} wood vehicles into yard registration queues.` 
      });
      setTimeout(() => setCsvStatus(null), 8000);
    } catch {
      setCsvStatus({ type: 'refused', message: 'Error parsing CSV structure. Ensure comma-separated values.' });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith('.csv') || file.type === 'text/csv') {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            parseCSVRows(event.target.result as string);
          }
        };
        reader.readAsText(file);
      } else {
        setCsvStatus({ type: 'refused', message: 'Invalid file format. Please upload standard .csv files.' });
      }
    }
  };

  const handleCSVSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          parseCSVRows(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  const downloadCSVSample = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Date,Vehicle Number,Party Name,Sub Party Name,Driver Name,Driver Contact,Vehicle Fare,Vehicle Type,Wood Type\n"
      + "2026-05-30,HR-12-Z-7788,Gaurav Timbers,Yamunanagar Depot,Raju Singh,+91 91112-22334,14500,20ft,4ft\n"
      + "2026-05-30,UP-16-BD-2311,Shree Balaji Woods,Rohtak Branch,Manoj Yadav,,16800,22ft,4ft/6ft Both\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "wood_vehicles_import_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // QR Print action trigger
  const handlePrintQRBadge = (car: Vehicle) => {
    const win = window.open('', '_blank');
    if (!win) return;
    
    win.document.write(`
      <html>
        <head>
          <title>Vehicle QR Passport - ${car.vehicleNumber}</title>
          <style>
            body { font-family: 'Courier New', monospace; padding: 40px; text-align: center; color: #1e293b; }
            .badge { border: 3px dashed #64748b; padding: 25px; border-radius: 12px; display: inline-block; max-width: 320px; background-color: #fafbfc; }
            h1 { font-size: 26px; margin: 10px 0; letter-spacing: 1px; }
            h2 { font-size: 14px; margin-top: 0; color: #64748b; font-weight: normal; }
            .qr img { width: 180px; height: 180px; }
            .meta { border-top: 1px font-size: 11px; margin-top: 15px; padding-top: 15px; text-align: left; line-height: 1.5; }
            .footer { font-size: 9px; margin-top: 25px; color: #94a3b8; }
          </style>
        </head>
        <body onload="window.print()">
          <div class="badge">
            <h2>ANNA PURNA VEHICLE PASSPORT</h2>
            <div class="qr"><img src="${car.qrCode}" /></div>
            <h1>${car.vehicleNumber}</h1>
            <div class="meta">
              <strong>VEHICLE ID:</strong> ${car.id}<br/>
              <strong>CONTRACTOR:</strong> ${car.partyName}<br/>
              <strong>FLEET TYPE:</strong> ${car.vehicleType} (${car.woodType})<br/>
              <strong>ENTRY DATE:</strong> ${adToBs(car.date)} BS (${car.date} AD)
            </div>
            <div class="footer">ANNA PURNA VENEER UDHYOG • YAMUNANAGAR REGISTRY</div>
          </div>
        </body>
      </html>
    `);
    win.document.close();
  };

  // Filter vehicles log
  const filteredVehicles = vehicles.filter(v => {
    const matchesSearch = 
      v.vehicleNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.partyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.driverName && v.driverName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      v.id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'All' || v.status === statusFilter;
    const matchesType = typeFilter === 'All' || v.vehicleType === typeFilter;
    const matchesWood = woodFilter === 'All' || v.woodType === woodFilter;
    const matchesParty = partySearch === '' || v.partyName.toLowerCase() === partySearch.toLowerCase();

    return matchesSearch && matchesStatus && matchesType && matchesWood && matchesParty;
  });

  return (
    <div className="space-y-6">
      
      {/* Header bar actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Active Fleet Registry</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage physical vehicle registrations, driver passports, duplicate audits, and barcode slips.</p>
        </div>
        <button
          id="add-vehicle-btn"
          onClick={() => {
            resetFormValues();
            setEditingVehicle(null);
            setShowAddModal(true);
          }}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-md transition active:translate-y-px shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Register New Vehicle</span>
        </button>
      </div>

      {/* Audit alert banner on duplicates/active fleet */}
      {vehicles.filter(v => v.status === 'Queue Waiting').length > 2 && (
        <div className="p-3 bg-amber-50 border-l-4 border-amber-500 rounded-lg text-xs text-amber-800 flex gap-2.5 items-start">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Yard Buffer Alert:</span> High volume of vehicles ({vehicles.filter(v => v.status === 'Queue Waiting').length}) registered waiting wood scaling metrics. Switch to <strong>Timber Measurement</strong> panel below to log volume slips.
          </div>
        </div>
      )}

      {/* CSV Status notices */}
      {csvStatus && (
        <div className={`p-4 rounded-xl text-xs flex gap-3 ${
          csvStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {csvStatus.type === 'success' ? <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" /> : <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" />}
          <div>
            <span className="font-bold block mb-1">{csvStatus.type === 'success' ? 'Bulk Load Completed' : 'Import Refused'}</span>
            {csvStatus.message}
          </div>
        </div>
      )}

      {/* Advance Filtering and Search Systems bar */}
      <section className={`p-4 rounded-xl border space-y-4 ${
        darkMode ? 'bg-slate-905 bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Global search */}
          <div className="relative md:col-span-2">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-transparent border border-slate-305 dark:border-slate-800 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
              placeholder="Search via Vehicle Number, driver, party name or ID passport..."
            />
          </div>

          {/* Party Quick filter */}
          <div>
            <select
              value={partySearch}
              onChange={(e) => setPartySearch(e.target.value)}
              className="w-full py-1.5 px-3 bg-transparent border border-slate-305 dark:border-slate-800 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">-- Vendor Contractor --</option>
              {parties.map(p => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Workflow Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full py-1.5 px-3 bg-transparent border border-slate-305 dark:border-slate-800 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="All">All Operations Workflows</option>
              <option value="Vehicle Entry">1. Vehicle Entry</option>
              <option value="Verification">2. Verification</option>
              <option value="Queue Waiting">3. Queue Waiting</option>
              <option value="Measurement">4. Measurement</option>
              <option value="Approval">5. Approval</option>
              <option value="Production">6. Production</option>
            </select>
          </div>
        </div>

        {/* Extended dimensions filters */}
        <div className="flex flex-wrap gap-4 pt-1 border-t border-slate-100 dark:border-slate-800/50 text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider flex items-center gap-1 text-[10px]">
              <Filter className="h-3 w-3 text-indigo-500" /> Advanced Options:
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span>Dimensions:</span>
            <select 
              value={typeFilter} 
              onChange={e => setTypeFilter(e.target.value)}
              className="px-2 py-0.5 bg-slate-105 border border-slate-205 dark:bg-slate-800 dark:border-slate-700 text-slate-650 dark:text-slate-300 rounded font-bold"
            >
              <option value="All">All types</option>
              <option value="18ft">18ft Length</option>
              <option value="20ft">20ft Length</option>
              <option value="22ft">22ft Length</option>
              <option value="24ft">24ft Length</option>
              <option value="Tractor">Tractor Trolley</option>
              <option value="Others">Others</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span>Timber Spec:</span>
            <select 
              value={woodFilter} 
              onChange={e => setWoodFilter(e.target.value)}
              className="px-2 py-0.5 bg-slate-105 border border-slate-205 dark:bg-slate-800 dark:border-slate-700 text-slate-650 dark:text-slate-300 rounded font-bold"
            >
              <option value="All">All specs</option>
              <option value="4ft">4ft size</option>
              <option value="6ft">6ft size</option>
              <option value="4ft/6ft Both">Both 4ft/6ft size</option>
            </select>
          </div>

          {/* Records found count label */}
          <div className="ml-auto font-mono text-slate-500">
            Filtered matches: <strong className="text-blue-500">{filteredVehicles.length}</strong> vehicles in view
          </div>
        </div>
      </section>

      {/* Main Grid Table Display */}
      <section className={`border rounded-xl overflow-hidden ${
        darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="overflow-x-auto min-w-full">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Pass ID</th>
                <th className="py-3 px-3">Date Arrival</th>
                <th className="py-3 px-4">Vehicle Details</th>
                <th className="py-3 px-4">Supplier Party</th>
                <th className="py-3 px-4">Driver Spec</th>
                <th className="py-3 px-4">Fare Budget</th>
                <th className="py-3 px-4">Workflow Status</th>
                <th className="py-3 px-4 text-center">Data actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-105 dark:divide-slate-800/50">
              {filteredVehicles.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-450">
                    No active vehicle logs are registered with this filters query.
                  </td>
                </tr>
              ) : (
                filteredVehicles.map((car) => (
                  <tr key={car.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-850/40 transition">
                    
                    {/* ID & Barcode icon */}
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-400 text-[11px]">
                      <div className="flex items-center gap-1.5 focus:outline-none">
                        <QrCode 
                          className="h-3.5 w-3.5 text-indigo-500 hover:text-indigo-750 cursor-pointer" 
                          onClick={() => setSelectedQRVehicle(car)}
                          title="Review vehicle barcode layout"
                        />
                        <span>{car.id}</span>
                      </div>
                    </td>

                    {/* Arrival Date */}
                    <td className="py-3.5 px-3 font-mono">
                      <span className="text-slate-900 dark:text-gray-100 font-extrabold block text-xs">
                        {adToBs(car.date)} <span className="text-[10px] text-indigo-500 font-normal">BS</span>
                      </span>
                      <span className="text-[10px] text-slate-450 block font-normal">{car.date} <span className="text-[9px] text-slate-450 font-normal">AD</span></span>
                    </td>

                    {/* Number Plate and length specs */}
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[13px] text-slate-900 dark:text-white font-mono">
                        {car.vehicleNumber}
                      </div>
                      <div className="text-[10px] text-slate-450 font-semibold font-mono tracking-wider uppercase mt-0.5">
                        {car.vehicleType} length • {car.woodType} Log
                      </div>
                    </td>

                    {/* Party Names */}
                    <td className="py-3.5 px-4 leading-normal">
                      <span className="font-bold text-slate-805 dark:text-slate-200 block truncate max-w-[150px]">{car.partyName}</span>
                      {car.subPartyName && (
                        <span className="text-[10px] text-slate-500 font-mono block">↳ {car.subPartyName}</span>
                      )}
                    </td>

                    {/* Driver details */}
                    <td className="py-3.5 px-4">
                      {car.driverName ? (
                        <div className="text-slate-700 dark:text-slate-350 truncate max-w-[120px]">
                          <strong>{car.driverName}</strong>
                          {car.driverContact && <span className="block text-[10px] text-slate-450 font-mono">{car.driverContact}</span>}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">No details logged</span>
                      )}
                    </td>

                    {/* Transport Fares values */}
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-650 dark:text-blue-400">
                      {car.vehicleFare ? `₹${car.vehicleFare.toLocaleString('en-IN')}` : <span className="text-slate-400 italic">Not listed</span>}
                    </td>

                    {/* Workflow status indicator */}
                    <td className="py-3.5 px-4 font-sans">
                      <div className="flex flex-col gap-1.5 min-w-[130px]">
                        <span className={`inline-block text-[10px] font-black uppercase rounded-md px-2 py-1 tracking-wider border text-center ${
                          car.status === 'Vehicle Entry' ? 'bg-indigo-50/70 text-indigo-700 border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/40' :
                          car.status === 'Verification' ? 'bg-amber-50/70 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/40' :
                          car.status === 'Queue Waiting' ? 'bg-blue-50/70 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/40' :
                          car.status === 'Measurement' ? 'bg-purple-50/70 text-purple-700 border-purple-200 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/40' :
                          car.status === 'Approval' ? 'bg-emerald-50/70 text-emerald-700 border-emerald-200 dark:bg-emerald-955/20 dark:text-emerald-400 dark:border-emerald-900/40' :
                          'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                        }`}>
                          {car.status === 'Vehicle Entry' && '1. Vehicle Entry'}
                          {car.status === 'Verification' && '2. Verified Entry'}
                          {car.status === 'Queue Waiting' && '3. Queue Waiting'}
                          {car.status === 'Measurement' && '4. Measurement'}
                          {car.status === 'Approval' && '5. Approved Slip'}
                          {car.status === 'Production' && '6. Production'}
                        </span>
                        
                        {/* Strictly sequential interactive transition workflow */}
                        {['Super Admin', 'Admin', 'Operator'].includes(currentUser.role) && (
                          <div className="flex flex-col gap-1">
                            {car.status === 'Vehicle Entry' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmAction({
                                    title: 'Verify Vehicle Details',
                                    message: `Do you verify vehicle ${car.vehicleNumber} details to approve entry?`,
                                    confirmText: 'Verify Entry',
                                    onConfirm: () => {
                                      onUpdateVehicle(car.id, { status: 'Verification' });
                                    }
                                  });
                                }}
                                className="w-full text-center bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-black uppercase rounded py-1 tracking-wide shadow-xs cursor-pointer"
                              >
                                ✓ Verify details
                              </button>
                            )}
                            {car.status === 'Verification' && (
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateVehicle(car.id, { status: 'Queue Waiting' });
                                }}
                                className="w-full text-center bg-amber-600 hover:bg-amber-700 text-white text-[9px] font-black uppercase rounded py-1 tracking-wide shadow-xs cursor-pointer"
                              >
                                📋 Move to Queue
                              </button>
                            )}
                            {car.status === 'Queue Waiting' && (
                              <span className="text-[10px] text-slate-400 font-bold block text-center italic leading-tight">
                                ⏳ Scaler Selects
                              </span>
                            )}
                            {car.status === 'Measurement' && (
                              <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold block text-center italic leading-tight">
                                ⚖ Approval Pending
                              </span>
                            )}
                            {car.status === 'Approval' && (
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateVehicle(car.id, { status: 'Production' });
                                }}
                                className="w-full text-center bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-black uppercase rounded py-1 tracking-wide shadow-xs cursor-pointer"
                              >
                                🏭 Send to Production
                              </button>
                            )}
                            {car.status === 'Production' && (
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-450 font-black block text-center leading-tight">
                                ✔ Finished/Dispatched
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Actions button */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleEditClick(car)}
                          className="p-1.5 focus:outline-none hover:bg-slate-105 dark:hover:bg-slate-800 rounded text-slate-650 dark:text-slate-300"
                          title="Edit corporate fleet record"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handlePrintQRBadge(car)}
                          className="p-1.5 focus:outline-none hover:bg-slate-105 dark:hover:bg-slate-800 rounded text-indigo-600"
                          title="Print passport label"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        {['Super Admin', 'Admin'].includes(currentUser.role) && (
                          <button
                            onClick={() => {
                              setConfirmAction({
                                title: 'Delete Vehicle Record',
                                message: `Are you absolutely sure you want to delete vehicle ${car.vehicleNumber}? This action is permanent and cannot be undone.`,
                                confirmText: 'Delete Record',
                                isDestructive: true,
                                onConfirm: () => {
                                  onDeleteVehicle(car.id);
                                }
                              });
                            }}
                            className="p-1.5 focus:outline-none hover:bg-rose-50 text-rose-500 dark:hover:bg-rose-955 rounded"
                            title="Delete registered entry"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Upload CSV panels for quick logistics load */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CSV importer */}
        <div className={`p-4 rounded-xl border leading-relaxed ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-850 dark:text-slate-100 flex items-center gap-1.5">
                <Upload className="h-4 w-4 text-indigo-500" /> Bulk Fleet Upload
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Drag-and-drop a spreadsheet file containing a list of wood carrying vehicles to speed up gate arrival logs.</p>
            </div>
            <button
              onClick={downloadCSVSample}
              className="text-[10px] text-blue-500 hover:underline font-semibold flex items-center gap-1"
            >
              <Download className="h-3 w-3" /> Template
            </button>
          </div>

          <div 
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer border-2 border-dashed rounded-lg p-6 py-8 text-center transition ${
              dragActive 
                ? 'border-blue-600 bg-blue-50/10' 
                : 'border-slate-350 hover:border-slate-500 hover:bg-slate-50/30 dark:border-slate-800 dark:hover:bg-slate-950/20'
            }`}
          >
            <input 
              ref={fileInputRef}
              type="file" 
              accept=".csv" 
              onChange={handleCSVSelectFile}
              className="hidden" 
            />
            <FileSpreadsheet className="mx-auto h-7 w-7 text-slate-400 mb-2 animate-bounce" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">Drag your .CSV data file here, or browse local folders</span>
            <span className="text-[10px] text-slate-450 block mt-1">Standard Comma-Separated ASCII format files up to 5MB</span>
          </div>
        </div>

        {/* QR Scanner simulator */}
        <div className={`p-4 rounded-xl border leading-relaxed ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <h3 className="text-sm font-bold text-slate-850 dark:text-slate-100 flex items-center gap-1.5 mb-1.5">
            <QrCode className="h-4 w-4 text-indigo-500" /> Digital Passport validation
          </h3>
          <p className="text-[11px] text-slate-550 dark:text-slate-400">Scan transit trucks screens to inspect scale clearance passport status instantly. Simulation camera loop is optimized.</p>
          
          <div className="bg-slate-105 border border-slate-205 dark:bg-slate-950/40 dark:border-slate-805 rounded-lg p-5 flex items-center gap-4 mt-3">
            <div className="w-16 h-16 bg-white shrink-0 border rounded flex items-center justify-center p-1.5 relative overflow-hidden group">
              <span className="absolute inset-x-0 top-0 h-0.5 bg-rose-500 animate-[bounce_2s_infinite]" />
              <QrCode className="h-full w-full text-slate-800" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-indigo-500 uppercase tracking-widest font-mono">RFID & QR Engine</span>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">Simulation Receiver Online</h4>
              <p className="text-[10px] text-slate-450 mt-1 leading-normal">
                Click QR Code icons in the central ledger table on the left to verify barcode parameters and print physical gateway placards.
              </p>
            </div>
          </div>
        </div>

      </section>

      {/* Add/Edit Vehicle Modal overlay */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl shadow-2xl border flex flex-col max-h-[90vh] overflow-hidden ${
            darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}>
            
            <div className="p-4 border-b border-slate-105 dark:border-slate-800 flex justify-between items-center shrink-0">
              <h3 className="text-sm font-bold uppercase tracking-wide">
                {editingVehicle ? `🔧 Edit Fleet Record: ${editingVehicle.id}` : '🚚 Register New arrival Vehicle'}
              </h3>
              <button 
                onClick={() => {
                  setShowAddModal(false);
                  setEditingVehicle(null);
                }}
                className="p-1 hover:bg-slate-105 dark:hover:bg-slate-800 rounded"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
              
              {duplicateWarning && (
                <div className="p-3 bg-red-50 text-red-800 border-l-4 border-red-500 rounded text-xs flex gap-2 items-start" id="dup-warning">
                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  <span>{duplicateWarning}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-405 mb-1" htmlFor="add-date">
                    Arrival Date (AD)
                  </label>
                  <input
                    id="add-date"
                    type="date"
                    value={formDate}
                    onChange={(e) => handleDateChangeAd(e.target.value)}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-indigo-550 mb-1" htmlFor="add-date-bs">
                    Arrival Date (Nepali BS - Year-Month-Day)
                  </label>
                  <input
                    id="add-date-bs"
                    type="text"
                    placeholder="YYYY-MM-DD"
                    value={formNepaliDate}
                    onChange={(e) => handleDateChangeBs(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-905 border border-indigo-400/40 text-xs rounded focus:ring-1 focus:ring-indigo-500 focus:outline-none font-mono font-bold text-indigo-700 dark:text-indigo-300"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-vehicle-number">
                    Vehicle Number Plate
                  </label>
                  <input
                    id="add-vehicle-number"
                    type="text"
                    value={formVehicleNumber}
                    onChange={(e) => {
                      setFormVehicleNumber(e.target.value);
                      checkDuplicateVehicle(e.target.value);
                    }}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none uppercase font-mono font-bold"
                    placeholder="e.g. HR-55-A-1234"
                    required
                  />
                </div>
              </div>

              {/* Autocomplete Party Form Field */}
              <div className="relative">
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-party">
                  Contractor / Sourcing Party
                </label>
                <div className="relative">
                  <input
                    id="add-party"
                    type="text"
                    value={formPartyName}
                    onChange={(e) => {
                      setFormPartyName(e.target.value);
                      setShowPartySuggestions(true);
                    }}
                    onFocus={() => setShowPartySuggestions(true)}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold"
                    placeholder="Type to search contractor (e.g. Gaurav Timbers)"
                    required
                    autoComplete="off"
                  />
                  {showPartySuggestions && (
                    <div className="absolute left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white border dark:bg-slate-950 dark:border-slate-800 rounded shadow-2xl z-50">
                      {parties
                        .filter(p => p.name.toLowerCase().includes(formPartyName.toLowerCase()))
                        .map(p => (
                          <div 
                            key={p.id}
                            onClick={() => handlePartySelect(p.name)}
                            className="p-2 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 cursor-pointer"
                          >
                            {p.name} <span className="text-[10px] font-normal text-slate-400 font-mono">({p.contact})</span>
                          </div>
                        ))}
                      {parties.filter(p => p.name.toLowerCase().includes(formPartyName.toLowerCase())).length === 0 && (
                        <div className="p-2 text-xs text-slate-400 italic">No registered party found. Keep typing to register custom text.</div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Optional Sub-party autocomplete */}
              <div className="relative">
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-sub-party">
                  Sub-party Location Yard (Optional)
                </label>
                <input
                  id="add-sub-party"
                  type="text"
                  value={formSubPartyName}
                  onChange={(e) => {
                    setFormSubPartyName(e.target.value);
                    setShowSubPartySuggestions(true);
                  }}
                  onFocus={() => setShowSubPartySuggestions(true)}
                  className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  placeholder="e.g. Rohtak branch or Local collection depot"
                  autoComplete="off"
                />
                {showSubPartySuggestions && activePartyObj && activePartyObj.subParties && (
                  <div className="absolute left-0 right-0 mt-1 max-h-32 overflow-y-auto bg-white border dark:bg-slate-950 dark:border-slate-800 rounded shadow-2xl z-50">
                    {activePartyObj.subParties
                      .filter(s => s.toLowerCase().includes(formSubPartyName.toLowerCase()))
                      .map(s => (
                        <div
                          key={s}
                          onClick={() => {
                            setFormSubPartyName(s);
                            setShowSubPartySuggestions(false);
                          }}
                          className="p-2 text-xs hover:bg-indigo-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 cursor-pointer"
                        >
                          ↳ {s}
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-driver">
                    Driver Driver Name (Optional)
                  </label>
                  <input
                    id="add-driver"
                    type="text"
                    value={formDriverName}
                    onChange={(e) => setFormDriverName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    placeholder="e.g. Sukhvinder Singh"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-contact">
                    Driver Contact Number (Optional)
                  </label>
                  <input
                    id="add-contact"
                    type="text"
                    value={formDriverContact}
                    onChange={(e) => setFormDriverContact(e.target.value)}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
                    placeholder="e.g. +91 94160-55112"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-fare">
                    Freight Fare Budget (Optional)
                  </label>
                  <input
                    id="add-fare"
                    type="number"
                    value={formFare || ''}
                    onChange={(e) => setFormFare(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono font-bold"
                    placeholder="Fare in Rupees"
                    min={0}
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-type">
                    Vehicle Length
                  </label>
                  <select
                    id="add-type"
                    value={formVehicleType}
                    onChange={(e) => setFormVehicleType(e.target.value as VehicleType)}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold"
                  >
                    <option value="18ft">18ft Trailer</option>
                    <option value="20ft">20ft Truck</option>
                    <option value="22ft">22ft Truck</option>
                    <option value="24ft">24ft Multi-Axle</option>
                    <option value="Tractor">Tractor Trolley</option>
                    <option value="Others">Others Size</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-wood">
                    Timber Spec Dimensions
                  </label>
                  <select
                    id="add-wood"
                    value={formWoodType}
                    onChange={(e) => setFormWoodType(e.target.value as WoodType)}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold"
                  >
                    <option value="4ft">4ft size Wood</option>
                    <option value="6ft">6ft size Wood</option>
                    <option value="4ft/6ft Both">Both 4ft/6ft Wood</option>
                  </select>
                </div>
              </div>

              {editingVehicle && (
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1" htmlFor="add-status">
                    Work Progress Status
                  </label>
                  <select
                    id="add-status"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as VehicleStatus)}
                    className="w-full px-3 py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 text-xs rounded focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold"
                  >
                    <option value="Vehicle Entry">1. Vehicle Entry</option>
                    <option value="Verification">2. Verification Details Confirmed</option>
                    <option value="Queue Waiting">3. Queue Waiting for Scaler</option>
                    <option value="Measurement">4. Measurement Logged (Awaiting approval)</option>
                    <option value="Approval">5. Approval Completed (Gate Out Clear)</option>
                    <option value="Production">6. Production Dispatched</option>
                  </select>
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-105 dark:border-slate-830">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingVehicle(null);
                  }}
                  className="px-4 py-2 border border-slate-205 hover:bg-slate-105 rounded text-xs text-slate-650 shrink-0 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded shadow shadow-blue-550"
                >
                  {editingVehicle ? 'Update Vehicle' : 'Register Vehicle'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 🛡️ Custom React Confirmation Modal Dialog to Bypass iFrame confirm() Blocking */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-fade-in">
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
                    ? 'bg-rose-650 hover:bg-rose-700 shadow-lg' 
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg'
                }`}
              >
                {confirmAction.confirmText || 'Confirm Action'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barcode zoom modal */}
      {selectedQRVehicle && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className={`p-6 max-w-sm rounded-2xl shadow-2xl text-center border relative ${
            darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-850'
          }`}>
            <button 
              onClick={() => setSelectedQRVehicle(null)}
              className="absolute top-3 right-3 p-1 hover:bg-slate-105 dark:hover:bg-slate-800 rounded text-slate-400"
            >
              <X className="h-5 w-5" />
            </button>
            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest font-mono">Anna Purna Gate Passport</span>
            <div className="my-5 border p-4 bg-slate-50 dark:bg-slate-950 rounded-lg inline-block transform scale-110">
              <img src={selectedQRVehicle.qrCode} className="mx-auto w-40 h-40" alt="Generated Vehicle QR code code" />
            </div>
            <h2 className="text-xl font-black font-mono tracking-wide text-slate-850 dark:text-white">{selectedQRVehicle.vehicleNumber}</h2>
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              <strong>Contractor:</strong> {selectedQRVehicle.partyName} <br />
              <strong>Arrival Miti:</strong> {adToBs(selectedQRVehicle.date)} BS ({selectedQRVehicle.date} AD) <br />
              <strong>Length:</strong> {selectedQRVehicle.vehicleType}
            </p>
            <div className="mt-5 pt-4 border-t flex gap-2 justify-center">
              <button
                onClick={() => {
                  handlePrintQRBadge(selectedQRVehicle);
                  setSelectedQRVehicle(null);
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold text-xs"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Gate Placard</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
