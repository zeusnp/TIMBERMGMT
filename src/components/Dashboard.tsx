/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Vehicle, MeasurementRecord, Party, ActivityLog } from '../types';
import { 
  Truck, Ruler, Users, Calendar, TrendingUp, DollarSign, ListTodo, Layers,
  ChevronRight, ArrowUpRight, Scale, AlertCircle, Sparkles, FileSpreadsheet
} from 'lucide-react';
import { 
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, BarChart, Bar, PieChart, Pie, Cell 
} from 'recharts';

interface DashboardProps {
  vehicles: Vehicle[];
  measurements: MeasurementRecord[];
  parties: Party[];
  logs: ActivityLog[];
  onQuickAction: (tabId: string, actionPayload?: any) => void;
  darkMode: boolean;
}

export default function Dashboard({
  vehicles,
  measurements,
  parties,
  logs,
  onQuickAction,
  darkMode
}: DashboardProps) {
  // 1. KPI Calculations
  const totalVehicles = vehicles.length;
  
  const pendingMeasurement = vehicles.filter(
    v => v.status === 'Vehicle Entry' || v.status === 'Verification' || v.status === 'Queue Waiting'
  ).length;
  
  const measuredCount = vehicles.filter(
    v => v.status === 'Measurement' || v.status === 'Approval' || v.status === 'Production'
  ).length;

  const totalPartiesCount = parties.length;

  // Let's filter today's entries dynamically
  const todayDateStr = new Date().toISOString().substring(0, 10);
  const todayEntriesCount = vehicles.filter(v => v.date === todayDateStr).length;

  // Monthly vehicle count (vehicles in current month)
  const currentMonthStr = new Date().toISOString().substring(0, 7);
  const monthlyVehiclesCount = vehicles.filter(v => v.date.startsWith(currentMonthStr)).length;

  // Total transported wood (sum of cubic volumes)
  const totalCubicVolume = measurements.reduce((acc, m) => acc + (m.totalCubicVolume || 0), 0);

  // Total vehicle fare (sum of fare from measurement lists, fallback to vehicle entries)
  const totalVehicleFareSum = vehicles.reduce((acc, v) => acc + (v.vehicleFare || 0), 0);

  // 2. Chart Processing Functions
  
  // A. Daily Vehicle Trend (Last 5 Days dynamically)
  const days = Array.from({ length: 5 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (4 - i));
    return d.toISOString().substring(0, 10);
  });
  const dailyTrendData = days.map(day => {
    return {
      date: day.substring(5), // MM-DD
      'Vehicles Registered': vehicles.filter(v => v.date === day).length,
      'Vehicles Measured': measurements.filter(m => m.date === day).length,
    };
  });

  // B. Party-wise Transport (Volume in CFT vs Fare in ₹)
  const partyWiseData = parties.slice(0, 5).map(party => {
    const partyMeasurements = measurements.filter(m => m.partyName === party.name);
    const partyVehicles = vehicles.filter(v => v.partyName === party.name);
    
    const cubicVolume = partyMeasurements.reduce((sum, m) => sum + m.totalCubicVolume, 0);
    const totalFare = partyVehicles.reduce((sum, v) => sum + (v.vehicleFare || 0), 0);
    
    return {
      name: party.name.length > 12 ? party.name.substring(0, 10) + '..' : party.name,
      'Cubic Wood Vol (CFT)': parseFloat(cubicVolume.toFixed(1)),
      'Fare (₹100s)': Math.round(totalFare / 100),
    };
  });

  // C. Vehicle Type Analytics
  const vehicleTypes: Vehicle['vehicleType'][] = ['18ft', '20ft', '22ft', '24ft', 'Tractor', 'Others'];
  const colorsList = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];

  const vehicleTypeData = vehicleTypes.map(type => {
    const count = vehicles.filter(v => v.vehicleType === type).length;
    return { name: type, value: count };
  }).filter(item => item.value > 0);

  // D. wood Grade volume metrics distribution
  // (Sum of Grade A, Grade B, Grade C, Grade D volumes across records)
  const gradeA_Vol = measurements.reduce((sum, m) => sum + (m.gradeA || 0), 0);
  const gradeB_Vol = measurements.reduce((sum, m) => sum + (m.gradeB || 0), 0);
  const gradeC_Vol = measurements.reduce((sum, m) => sum + (m.gradeC || 0), 0);
  const gradeD_Vol = measurements.reduce((sum, m) => sum + (m.gradeD || 0), 0);
  const totalGradesCombined = gradeA_Vol + gradeB_Vol + gradeC_Vol + gradeD_Vol;

  const gradeAnalyticsData = [
    { name: 'Grade A (A1 Quality)', value: parseFloat(gradeA_Vol.toFixed(1)), fill: '#1e3a8a' },
    { name: 'Grade B (Standard)', value: parseFloat(gradeB_Vol.toFixed(1)), fill: '#2563eb' },
    { name: 'Grade C (Utility)', value: parseFloat(gradeC_Vol.toFixed(1)), fill: '#60a5fa' },
    { name: 'Grade D (Core/Veneer)', value: parseFloat(gradeD_Vol.toFixed(1)), fill: '#93c5fd' },
  ];

  // E. Wood type Distribution (4ft only, 6ft only, Both)
  const woodTypes = ['4ft', '6ft', '4ft/6ft Both'];
  const woodTypeAnalyticsData = woodTypes.map(wood => {
    const count = vehicles.filter(v => v.woodType === wood).length;
    return { name: wood, value: count };
  });

  const fontColor = darkMode ? '#cbd5e1' : '#475569';
  const gridStroke = darkMode ? '#334155' : '#e2e8f0';

  return (
    <div className="space-y-6">
      
      {/* Top Banner Greetings */}
      <div className={`p-4 md:p-6 rounded-2xl border transition relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        darkMode 
          ? 'bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-slate-800 text-white' 
          : 'bg-white border-slate-200 text-slate-800 shadow-sm'
      }`}>
        <div className="absolute top-0 right-0 -mr-6 -mt-6 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-600 text-white rounded-xl shadow-lg">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-bold tracking-tight">Veneer Processing Yard Operator Console</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Analytical monitoring of timber transit fleet metrics, wood grades allocation, and accounting logs. Real-time updates active.
            </p>
          </div>
        </div>

        {/* System parameters shortcut buttons */}
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => onQuickAction('vehicles')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition active:translate-y-px"
          >
            <Truck className="h-3.5 w-3.5" />
            <span>+ Add Fleet Entry</span>
          </button>
          <button
            onClick={() => onQuickAction('measurements')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition active:translate-y-px"
          >
            <Ruler className="h-3.5 w-3.5" />
            <span>+ Take Scaling Metrics</span>
          </button>
          <button
            onClick={() => onQuickAction('reports')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-105 hover:bg-slate-250 border border-slate-205 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
            <span>Generate Ledger</span>
          </button>
        </div>
      </div>

      {/* Grid statistics metrics (8 Core Cards) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="stats-grid">
        
        {/* Metric 1: Total Fleet Registered */}
        <div className={`p-4 rounded-xl border flex items-center gap-3.5 transition-shadow hover:shadow-md ${
          darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`}>
          <div className="p-2.5 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 rounded-lg">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Total Fleet Files</span>
            <span className="text-xl md:text-2xl font-black block font-mono mt-0.5">{totalVehicles}</span>
            <span className="text-[9px] font-medium text-slate-400 block mt-0.5">Active registration list</span>
          </div>
        </div>

        {/* Metric 2: Pending Measurements */}
        <div onClick={() => onQuickAction('vehicles')} className={`p-4 rounded-xl border flex items-center gap-3.5 transition cursor-pointer hover:shadow-md ${
          pendingMeasurement > 0 
            ? 'border-amber-400 bg-amber-50/10 dark:bg-amber-950/15'
            : (darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm')
        }`}>
          <div className={`p-2.5 rounded-lg ${
            pendingMeasurement > 0 
              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-305' 
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}>
            <ListTodo className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Queue Scaling</span>
            <span className="text-xl md:text-2xl font-black block font-mono mt-0.5 text-amber-600 dark:text-amber-450">{pendingMeasurement} <span className="text-xs text-slate-400 font-normal">Vehs</span></span>
            <span className="text-[9px] font-semibold text-amber-600 dark:text-amber-400 block mt-0.5 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" /> Awaiting logging
            </span>
          </div>
        </div>

        {/* Metric 3: Total Transported wood Vol */}
        <div className={`p-4 rounded-xl border flex items-center gap-3.5 transition-shadow hover:shadow-md ${
          darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`}>
          <div className="p-2.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-lg">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Cargo Cubic Vol</span>
            <span className="text-xl md:text-2xl font-black block font-mono mt-0.5 text-emerald-600 dark:text-emerald-450">{totalCubicVolume.toFixed(1)} <sub className="text-[10px] font-sans font-medium text-slate-400">CFT</sub></span>
            <span className="text-[9px] font-medium text-slate-400 block mt-0.5">Total measured timer logs</span>
          </div>
        </div>

        {/* Metric 4: Total Revenue Fare */}
        <div className={`p-4 rounded-xl border flex items-center gap-3.5 transition-shadow hover:shadow-md ${
          darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`}>
          <div className="p-2.5 bg-blue-105 text-blue-700 dark:bg-blue-955/40 dark:text-blue-300 rounded-lg">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Estimated Fare</span>
            <span className="text-xl md:text-2xl font-black block font-mono mt-0.5 text-blue-650 dark:text-blue-400">₹{totalVehicleFareSum.toLocaleString('en-IN')}</span>
            <span className="text-[9px] font-medium text-slate-400 block mt-0.5">Total registered values</span>
          </div>
        </div>

        {/* Metric 5: Total Supplier Parties */}
        <div className={`p-4 rounded-xl border flex items-center gap-3/5 hover:shadow-md cursor-pointer ${
          darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`} onClick={() => onQuickAction('parties')}>
          <div>
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
              <Users className="h-3 w-3 text-indigo-500" /> Active Contractors
            </span>
            <span className="text-lg font-bold font-mono mt-1 block">{totalPartiesCount} <span className="text-xs text-slate-400 fontWeight-normal">Parties</span></span>
          </div>
        </div>

        {/* Metric 6: Today's Registered Entries */}
        <div className={`p-4 rounded-xl border flex items-center gap-3/5 hover:shadow-md ${
          darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`}>
          <div>
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
              <Calendar className="h-3 w-3 text-emerald-500" /> Vehicles In (Today)
            </span>
            <span className="text-lg font-bold font-mono mt-1 block">{todayEntriesCount} <span className="text-xs text-slate-400 font-normal">Entries</span></span>
          </div>
        </div>

        {/* Metric 7: Log Scaling Completed */}
        <div className={`p-4 rounded-xl border flex items-center gap-3/5 hover:shadow-md ${
          darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`}>
          <div>
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-blue-500" /> Monthly scaling work
            </span>
            <span className="text-lg font-bold font-mono mt-1 block">{monthlyVehiclesCount} <span className="text-xs text-slate-400 font-normal font-sans">this month</span></span>
          </div>
        </div>

        {/* Metric 8: Total Wood Grade items */}
        <div className={`p-4 rounded-xl border flex items-center gap-3/5 hover:shadow-md ${
          darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`}>
          <div>
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
              <Layers className="h-3 w-3 text-purple-500" /> Active Scaling Grades
            </span>
            <span className="text-lg font-bold font-mono mt-1 block">A / B / C / D <span className="text-[10px] text-slate-400">Standard</span></span>
          </div>
        </div>

      </section>

      {/* 🔴 LIVE PENDING VEHICLE BOARD */}
      <section className="space-y-4" id="live-board">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest block">Yard Real-Time Pipeline</span>
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-0.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              Live Yard Operations Pipeline Board
            </h2>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 italic font-medium">
            ⚠️ Automated visual queuing ensures no trucks are forgotten in the yard
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* COLUMN 1: Waiting For Verification (RED) */}
          <div className={`rounded-xl border flex flex-col h-[380px] overflow-hidden transition-all duration-300 ${
            darkMode ? 'bg-slate-900 border-rose-950/40' : 'bg-white border-rose-200 shadow-sm'
          }`}>
            <div className="p-3 bg-rose-500/5 dark:bg-rose-500/10 border-b border-rose-500/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse shrink-0" />
                <span className="text-xs font-black uppercase text-red-650 dark:text-rose-450 tracking-wider font-sans">
                  1. Verification Pending
                </span>
              </div>
              <span className="px-2 py-0.5 bg-red-55/20 dark:bg-red-955/20 text-red-600 dark:text-red-400 text-[10px] font-black rounded-full font-mono border border-red-500/10">
                {vehicles.filter(v => v.status === 'Vehicle Entry').length}
              </span>
            </div>
            <div className="p-2 text-[10px] text-red-700/90 dark:text-red-400/90 bg-red-500/5 px-3 py-1.5 font-bold leading-relaxed border-b border-rose-500/5 shrink-0">
              🔴 Urgent pending verification at entry gate
            </div>
            
            <div className="flex-1 p-2 overflow-y-auto space-y-2 bg-slate-50/40 dark:bg-slate-950/20">
              {vehicles.filter(v => v.status === 'Vehicle Entry').length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 italic p-4 gap-2">
                  <span className="text-emerald-500 text-lg">✓</span>
                  All gate entries verified
                </div>
              ) : (
                vehicles.filter(v => v.status === 'Vehicle Entry').map((car) => (
                  <div 
                    key={car.id}
                    onClick={() => onQuickAction('vehicles')}
                    className={`p-3 rounded-lg border transition-all duration-200 cursor-pointer hover:border-red-400 hover:scale-[1.01] group relative ${
                      darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'
                    }`}
                  >
                    <div className="absolute top-3 right-3 w-1.5 h-1.5 rounded-full bg-red-500" />
                    <div className="font-mono text-xs font-black text-slate-900 dark:text-white group-hover:text-red-650 dark:group-hover:text-red-400">
                      {car.vehicleNumber}
                    </div>
                    <div className="text-[10px] font-bold text-slate-600 dark:text-slate-350 mt-1 truncate">
                      {car.partyName}
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-slate-450 mt-2 font-mono">
                      <span>Fleet: {car.vehicleType}</span>
                      <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-bold">{car.woodType}</span>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[9px] uppercase tracking-wider font-bold">
                      <span className="text-slate-400 font-normal">ID: {car.id}</span>
                      <span className="text-red-600 dark:text-red-400 flex items-center gap-0.5">
                        Verify info →
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* COLUMN 2: Waiting For Measurement (YELLOW) */}
          <div className={`rounded-xl border flex flex-col h-[380px] overflow-hidden transition-all duration-300 ${
            darkMode ? 'bg-slate-900 border-amber-950/40' : 'bg-white border-amber-200 shadow-sm'
          }`}>
            <div className="p-3 bg-amber-500/5 dark:bg-amber-500/10 border-b border-amber-500/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 shrink-0" />
                <span className="text-xs font-black uppercase text-amber-700 dark:text-amber-450 tracking-wider font-sans">
                  2. Measurement Queue
                </span>
              </div>
              <span className="px-2 py-0.5 bg-amber-55/20 dark:bg-amber-955/20 text-amber-700 dark:text-amber-400 text-[10px] font-black rounded-full font-mono border border-amber-500/10">
                {vehicles.filter(v => v.status === 'Verification' || v.status === 'Queue Waiting').length}
              </span>
            </div>
            <div className="p-2 text-[10px] text-amber-700/90 dark:text-amber-400/90 bg-amber-500/5 px-3 py-1.5 font-bold leading-relaxed border-b border-rose-500/5 shrink-0">
              💛 Active yard queue waiting scaling
            </div>
            
            <div className="flex-1 p-2 overflow-y-auto space-y-2 bg-slate-50/40 dark:bg-slate-950/20">
              {vehicles.filter(v => v.status === 'Verification' || v.status === 'Queue Waiting').length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 italic p-4 gap-2">
                  <span className="text-emerald-500 text-lg">✓</span>
                  No trucks waiting scaler
                </div>
              ) : (
                vehicles.filter(v => v.status === 'Verification' || v.status === 'Queue Waiting').map((car) => (
                  <div 
                    key={car.id}
                    onClick={() => onQuickAction('measurements', { vehicleId: car.id, triggerForm: true })}
                    className={`p-3 rounded-lg border transition-all duration-200 cursor-pointer hover:border-amber-400 hover:scale-[1.01] group relative ${
                      darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'
                    }`}
                  >
                    <div className="absolute top-3 right-3 w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <div className="font-mono text-xs font-black text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400">
                      {car.vehicleNumber}
                    </div>
                    <div className="text-[10px] font-bold text-slate-600 dark:text-slate-350 mt-1 truncate">
                      {car.partyName}
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-slate-450 mt-2 font-mono">
                      <span>Fleet: {car.vehicleType}</span>
                      <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-bold">{car.woodType}</span>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[9px] uppercase tracking-wider font-bold">
                      <span className="text-slate-400 font-normal">ID: {car.id}</span>
                      <span className="text-amber-600 dark:text-amber-405 flex items-center gap-0.5">
                        Take metrics ⚙ →
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* COLUMN 3: Waiting For Approval (GREEN) */}
          <div className={`rounded-xl border flex flex-col h-[380px] overflow-hidden transition-all duration-300 ${
            darkMode ? 'bg-slate-900 border-emerald-950/40' : 'bg-white border-emerald-200 shadow-sm'
          }`}>
            <div className="p-3 bg-emerald-500/5 dark:bg-emerald-500/10 border-b border-emerald-500/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-450 tracking-wider font-sans">
                  3. Measured Logs
                </span>
              </div>
              <span className="px-2 py-0.5 bg-emerald-55/20 dark:bg-emerald-955/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-black rounded-full font-mono border border-emerald-500/10">
                {vehicles.filter(v => v.status === 'Measurement').length}
              </span>
            </div>
            <div className="p-2 text-[10px] text-emerald-700/90 dark:text-emerald-400/90 bg-emerald-500/5 px-3 py-1.5 font-bold leading-relaxed border-b border-rose-500/5 shrink-0">
              💚 Logs captured, awaiting manager approval
            </div>
            
            <div className="flex-1 p-2 overflow-y-auto space-y-2 bg-slate-50/40 dark:bg-slate-950/20">
              {vehicles.filter(v => v.status === 'Measurement').length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 italic p-4 gap-2">
                  <span className="text-slate-300 dark:text-slate-705 text-lg">⚖</span>
                  Awaiting new measurements
                </div>
              ) : (
                vehicles.filter(v => v.status === 'Measurement').map((car) => (
                  <div 
                    key={car.id}
                    onClick={() => onQuickAction('measurements')}
                    className={`p-3 rounded-lg border transition-all duration-200 cursor-pointer hover:border-emerald-400 hover:scale-[1.01] group relative ${
                      darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'
                    }`}
                  >
                    <div className="absolute top-3 right-3 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <div className="font-mono text-xs font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-450">
                      {car.vehicleNumber}
                    </div>
                    <div className="text-[10px] font-bold text-slate-600 dark:text-slate-350 mt-1 truncate">
                      {car.partyName}
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-slate-450 mt-2 font-mono">
                      <span>Fleet: {car.vehicleType}</span>
                      <span className="bg-slate-100 dark:bg-slate-850 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-bold">{car.woodType}</span>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[9px] uppercase tracking-wider font-bold">
                      <span className="text-slate-400 font-normal">ID: {car.id}</span>
                      <span className="text-emerald-650 dark:text-emerald-400 flex items-center gap-0.5">
                        Approve slip ✓ →
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* COLUMN 4: Waiting For Production (GREY) */}
          <div className={`rounded-xl border flex flex-col h-[380px] overflow-hidden transition-all duration-300 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-250 shadow-sm'
          }`}>
            <div className="p-3 bg-slate-500/5 dark:bg-slate-505/10 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0" />
                <span className="text-xs font-black uppercase text-slate-600 dark:text-slate-400 tracking-wider font-sans font-black">
                  4. Production Dispatched
                </span>
              </div>
              <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-mono rounded-full border border-slate-300/10">
                {vehicles.filter(v => v.status === 'Approval' || v.status === 'Production').length}
              </span>
            </div>
            <div className="p-2 text-[10px] text-slate-650/90 dark:text-slate-400/90 bg-slate-500/5 px-3 py-1.5 font-bold leading-relaxed border-b border-slate-500/5 shrink-0">
              ⚙️ Outbound, cleared to production mill
            </div>
            
            <div className="flex-1 p-2 overflow-y-auto space-y-2 bg-slate-50/40 dark:bg-slate-950/20">
              {vehicles.filter(v => v.status === 'Approval' || v.status === 'Production').length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 italic p-4 gap-2">
                  <span className="text-slate-300 dark:text-slate-705 text-lg">🏭</span>
                  No dispatched mill trucks
                </div>
              ) : (
                vehicles.filter(v => v.status === 'Approval' || v.status === 'Production').map((car) => (
                  <div 
                    key={car.id}
                    onClick={() => onQuickAction('vehicles')}
                    className={`p-3 rounded-lg border transition-all duration-200 cursor-pointer hover:border-slate-450 hover:scale-[1.01] group relative ${
                      darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'
                    }`}
                  >
                    <div className="absolute top-3 right-3 w-1.5 h-1.5 rounded-full bg-slate-400" />
                    <div className="font-mono text-xs font-black text-slate-900 dark:text-white group-hover:text-slate-600 dark:group-hover:text-slate-400">
                      {car.vehicleNumber}
                    </div>
                    <div className="text-[10px] font-bold text-slate-600 dark:text-slate-350 mt-1 truncate">
                      {car.partyName}
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-slate-450 mt-2 font-mono">
                      <span>Fleet: {car.vehicleType}</span>
                      <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-bold">{car.woodType}</span>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[9px] uppercase tracking-wider font-bold">
                      <span className="text-slate-400 font-normal">ID: {car.id}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-black tracking-wider uppercase border ${
                        car.status === 'Production' 
                          ? 'border-emerald-500/25 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450' 
                          : 'border-slate-300 bg-slate-50 text-slate-605 dark:bg-slate-805 dark:text-slate-305'
                      }`}>
                        {car.status === 'Production' ? 'Mill Feed Complete' : 'Cleared Out'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </section>

      {/* Analytics Charts Grid Panel (3 Core Columns) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Dynamic Daily vehicle trend line plot */}
        <div className={`p-4 rounded-xl border leading-relaxed lg:col-span-2 ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex justify-between items-center mb-4">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Yard Traffic & Loading Dynamics</h4>
              <h3 className="text-sm font-semibold text-slate-850 dark:text-slate-105">Daily Gate Entries & Scaling Throughput</h3>
            </div>
            <span className="px-2 py-0.5 text-[9px] font-bold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded font-mono uppercase">REALTIME</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="date" stroke={fontColor} style={{ fontSize: '10px' }} />
                <YAxis stroke={fontColor} style={{ fontSize: '10px' }} width={30} allowDecimals={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: darkMode ? '#0f172a' : '#ffffff', 
                    borderColor: darkMode ? '#1e293b' : '#cbd5e1',
                    color: darkMode ? '#cbd5e1' : '#1e293b',
                    fontSize: '11px',
                    borderRadius: '8px'
                  }} 
                />
                <Legend style={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="Vehicles Registered" stroke="#3b82f6" strokeWidth={2.5} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="Vehicles Measured" stroke="#10b981" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie analytics chart: Vehicle Type distribution breakdown */}
        <div className={`p-4 rounded-xl border leading-relaxed ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Transit Optimization Metrics</h4>
          <h3 className="text-sm font-semibold text-slate-850 dark:text-slate-105 mb-4">Core Transport vehicle Type Distribution</h3>
          <div className="h-64 flex flex-col items-center justify-center relative">
            {vehicleTypeData.length === 0 ? (
              <div className="text-center text-slate-400 py-12 text-xs">No vehicle assets entered.</div>
            ) : (
              <>
                <div className="w-full h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={vehicleTypeData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {vehicleTypeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={colorsList[index % colorsList.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: darkMode ? '#0f172a' : '#ffffff', 
                          borderColor: darkMode ? '#1e293b' : '#cbd5e1',
                          color: darkMode ? '#cbd5e1' : '#1e293b',
                          fontSize: '11px',
                          borderRadius: '8px'
                        }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Labels legend representation list overlay */}
                <div className="flex flex-wrap gap-2 justify-center mt-1">
                  {vehicleTypeData.map((item, idx) => (
                    <span 
                      key={item.name} 
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400"
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: colorsList[idx % colorsList.length] }} />
                      {item.name} ({item.value})
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Party-wise timber supply levels (CFT volume and transit budgets representing scale) */}
        <div className={`p-4 rounded-xl border leading-relaxed lg:col-span-2 ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex justify-between items-center mb-4">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Supplier Material Sourcing Analysis</h4>
              <h3 className="text-sm font-semibold text-slate-850 dark:text-slate-105">Top Sourcing Parties (Total CFT Sourced vs Transit Fares)</h3>
            </div>
          </div>
          <div className="h-64">
            {partyWiseData.length === 0 ? (
              <div className="text-center text-slate-400 py-16 text-xs">No transaction records logged.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={partyWiseData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="name" stroke={fontColor} style={{ fontSize: '10px' }} />
                  <YAxis stroke={fontColor} style={{ fontSize: '10px' }} width={30} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: darkMode ? '#0f172a' : '#ffffff', 
                      borderColor: darkMode ? '#1e293b' : '#cbd5e1',
                      color: darkMode ? '#cbd5e1' : '#1e293b',
                      fontSize: '11px',
                      borderRadius: '8px'
                    }} 
                  />
                  <Legend style={{ fontSize: '11px' }} />
                  <Bar dataKey="Cubic Wood Vol (CFT)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Fare (₹100s)" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Grade Allocations distribution summary statistics */}
        <div className={`p-4 rounded-xl border leading-relaxed ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Qualitative Wood Sourcing Metrics</h4>
          <h3 className="text-sm font-semibold text-slate-850 dark:text-slate-105 mb-4">Timber Log Grade Distribution (CFT Vol)</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between font-sans">
              <span className="text-xs text-slate-450">Total Graded Logs Volume:</span>
              <span className="text-sm font-bold text-indigo-500 font-mono">{totalGradesCombined.toFixed(1)} CFT</span>
            </div>

            <div className="space-y-3">
              {gradeAnalyticsData.map((grade) => {
                const pct = totalGradesCombined > 0 ? (grade.value / totalGradesCombined) * 100 : 0;
                return (
                  <div key={grade.name} className="space-y-1">
                    <div className="flex justify-between items-center text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded" style={{ backgroundColor: grade.fill }} />
                        {grade.name}
                      </span>
                      <span className="font-mono">{grade.value.toFixed(1)} CFT ({pct.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-105 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: grade.fill }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </section>

      {/* Main Bottom Section: Recent Operations Logs Activity Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Pending Vehicles quick oversight list */}
        <div className={`p-4 rounded-xl border lg:col-span-1 flex flex-col ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-bold text-slate-850 dark:text-slate-100 flex items-center gap-1.5">
              <span className="w-2 h-2 bg-amber-500 rounded-full animate-ping" />
              High Priority Scaling Queue
            </h3>
            <button
              onClick={() => onQuickAction('vehicles')}
              className="text-xs text-blue-500 hover:underline font-semibold flex items-center"
            >
              Manage Fleet <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-[290px] pr-1">
            {vehicles.filter(v => v.status === 'Vehicle Entry' || v.status === 'Verification' || v.status === 'Queue Waiting').length === 0 ? (
              <div className="py-12 text-center text-slate-450 text-xs">
                Excellent. The timber scaling queue is currently empty.
              </div>
            ) : (
              vehicles.filter(v => v.status === 'Vehicle Entry' || v.status === 'Verification' || v.status === 'Queue Waiting').map((car) => (
                <div 
                  key={car.id}
                  onClick={() => onQuickAction('measurements', { vehicleId: car.id, triggerForm: true })}
                  className="py-3 hover:bg-slate-55/20 dark:hover:bg-slate-800/10 cursor-pointer rounded-lg transition px-1 flex justify-between items-center group"
                >
                  <div>
                    <h5 className="text-[12px] font-black text-slate-900 dark:text-white group-hover:text-blue-500 transition font-mono">
                      {car.vehicleNumber}
                    </h5>
                    <p className="text-[10px] text-slate-500 dark:text-slate-450 mt-0.5 truncate max-w-[150px]">
                      {car.partyName} • <span className="font-bold">{car.woodType}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block px-2 py-0.5 text-[9px] font-black tracking-wider uppercase rounded-full ${
                      car.status === 'Vehicle Entry' 
                        ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/20 dark:text-indigo-400 border border-indigo-500/10' 
                        : car.status === 'Verification'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400 border border-amber-500/10'
                        : 'bg-blue-100 text-blue-800 dark:bg-blue-205/20 dark:text-blue-400 border border-blue-500/10'
                    }`}>
                      {car.status === 'Vehicle Entry' ? '1. Entry' : car.status === 'Verification' ? '2. Verified' : '3. Queued'}
                    </span>
                    <span className="text-[9px] text-slate-400 block mt-1 font-mono">ID: {car.id}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Detailed Administrative Security Auditing System Activity Logs */}
        <div className={`p-4 rounded-xl border lg:col-span-2 flex flex-col ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex justify-between items-center mb-3">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Compliance & Audit Logs</h4>
              <h3 className="text-sm font-semibold text-slate-850 dark:text-slate-105">Active Yard Operations audit Trail</h3>
            </div>
            <button
              onClick={() => onQuickAction('settings')}
              className="text-xs text-indigo-500 hover:underline font-semibold"
            >
              View System Auditing
            </button>
          </div>

          <div className="flex-1 overflow-x-auto max-h-[290px] pr-1">
            <table className="w-full text-left text-xs border-collapse font-sans">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2 pl-2">Timestamp</th>
                  <th className="py-2">User (Role)</th>
                  <th className="py-2">Operation type</th>
                  <th className="py-2">Description details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-105 dark:divide-slate-800/50">
                {logs.slice(0, 5).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-55/40 dark:hover:bg-slate-800/10 transition">
                    <td className="py-3 pl-2 text-[10px] text-slate-450 font-mono">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • 5/30
                    </td>
                    <td className="py-3">
                      <span className="font-bold text-slate-850 dark:text-slate-200">{log.username}</span>
                      <span className="text-[9px] text-slate-400 block uppercase font-mono">{log.role}</span>
                    </td>
                    <td className="py-3">
                      <span className={`inline-block px-2 py-0.5 text-[9px] font-black uppercase rounded-full ${
                        log.activityType === 'Login' ? 'bg-blue-50 text-blue-700 dark:bg-blue-955/20 dark:text-blue-400' :
                        log.activityType === 'Create Vehicle' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400' :
                        log.activityType === 'Create Measurement' ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400' :
                        log.activityType === 'Approve Measurement' ? 'bg-amber-50 text-amber-700 dark:bg-amber-955/20 dark:text-amber-400' :
                        'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {log.activityType}
                      </span>
                    </td>
                    <td className="py-3 max-w-xs truncate text-[11px] text-slate-500 dark:text-slate-400" title={log.description}>
                      {log.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </section>

    </div>
  );
}
