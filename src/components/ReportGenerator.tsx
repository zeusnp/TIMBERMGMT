/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from 'react';
import { Vehicle, MeasurementRecord, Party, SystemSettings } from '../types';
import { adToBs } from '../utils/nepaliCalendar';
import {   Calendar, FileText, Download, Printer, Filter, Calculator, 
  ChevronRight, ArrowUpRight, Scale, DollarSign, Activity, FileSpreadsheet
} from 'lucide-react';

interface ReportGeneratorProps {
  vehicles: Vehicle[];
  measurements: MeasurementRecord[];
  parties: Party[];
  settings: SystemSettings;
  darkMode: boolean;
}

export default function ReportGenerator({
  vehicles,
  measurements,
  parties,
  settings,
  darkMode
}: ReportGeneratorProps) {
  // Filters variables
  const [reportType, setReportType] = useState<string>('daily');
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7); // Default to last 7 days
    return d.toISOString().substring(0, 10);
  });
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().substring(0, 10));
  const [selectedPartyName, setSelectedPartyName] = useState<string>('All');
  const [selectedVehicleType, setSelectedVehicleType] = useState<string>('All');

  // Triggering tabular CSV data compilation
  const getCompiledReportData = () => {
    // Filter matching variables
    return measurements.filter(m => {
      const matchDate = m.date >= startDate && m.date <= endDate;
      const matchParty = selectedPartyName === 'All' || m.partyName.toLowerCase() === selectedPartyName.toLowerCase();
      const matchType = selectedVehicleType === 'All' || m.vehicleType === selectedVehicleType;
      
      let matchReportType = true;
      if (reportType === 'pending') {
        // Pending measurements are vehicles without measurement records
        matchReportType = false; // measurements only have measured items. Let's handle pending differently
      }

      return matchDate && matchParty && matchType && matchReportType;
    });
  };

  const getPendingVehicles = () => {
    return vehicles.filter(v => {
      const inRange = v.date >= startDate && v.date <= endDate;
      const isPending = v.status === 'Vehicle Entry' || v.status === 'Verification' || v.status === 'Queue Waiting';
      const matchParty = selectedPartyName === 'All' || v.partyName.toLowerCase() === selectedPartyName.toLowerCase();
      const matchType = selectedVehicleType === 'All' || v.vehicleType === selectedVehicleType;
      return inRange && isPending && matchParty && matchType;
    });
  };

  const activeMeasurements = getCompiledReportData();
  const activePending = getPendingVehicles();

  // Mathematical running totals
  const totalCFTVolume = activeMeasurements.reduce((sum, m) => sum + m.totalCubicVolume, 0);
  const totalFleetFares = activeMeasurements.reduce((sum, m) => sum + m.vehicleFare, 0);
  const totalPcsCount = activeMeasurements.reduce((sum, m) => sum + m.totalPcs, 0);
  
  // Grade distribution totals
  const totalGradeA = activeMeasurements.reduce((sum, m) => sum + m.gradeA, 0);
  const totalGradeB = activeMeasurements.reduce((sum, m) => sum + m.gradeB, 0);
  const totalGradeC = activeMeasurements.reduce((sum, m) => sum + m.gradeC, 0);
  const totalGradeD = activeMeasurements.reduce((sum, m) => sum + m.gradeD, 0);
  const total6Futta = activeMeasurements.reduce((sum, m) => sum + m.futta6, 0);

  // CSV Generator
  const handleExportCSV = () => {
    let csvContent = "";
    
    // Add corporate header metadata
    csvContent += `"${settings.companyName.toUpperCase()}"\n`;
    csvContent += `"${settings.companyAddress}","Email: ${settings.companyEmail}"\n`;
    csvContent += `"SYSTEM GENERATED REPORT LEDGER (${reportType.toUpperCase()})"\n`;
    csvContent += `"Duration Range:","${startDate} to ${endDate}"\n`;
    csvContent += `"Vendor Filter:","${selectedPartyName}","Vehicle Filter:","${selectedVehicleType}"\n\n`;

    // Measured Table section
    csvContent += "MEASURED VEHICLES LEDGER\n";
    csvContent += "Date (AD),Date (BS),Vehicle Number,Contractor,Vehicle Type,Wood Type,Grade A,Grade B,Grade C,Grade D,6 Futta,Total CFT,Total PCS,Vehicle Fare (Rs)\n";
    
    activeMeasurements.forEach(m => {
      const row = [
        m.date,
        adToBs(m.date),
        `"${m.vehicleNumber}"`,
        `"${m.partyName}"`,
        m.vehicleType,
        m.woodType,
        m.gradeA,
        m.gradeB,
        m.gradeC,
        m.gradeD,
        m.futta6,
        m.totalCubicVolume,
        m.totalPcs,
        m.vehicleFare
      ].join(",");
      csvContent += row + "\n";
    });

    // Totals row for measured
    csvContent += [
      "TOTALS",
      "",
      "",
      "",
      "",
      "",
      totalGradeA.toFixed(1),
      totalGradeB.toFixed(1),
      totalGradeC.toFixed(1),
      totalGradeD.toFixed(1),
      total6Futta.toFixed(1),
      totalCFTVolume.toFixed(1),
      totalPcsCount,
      totalFleetFares
    ].join(",") + "\n\n";

    // Summary listing of pending measurements requested by user
    csvContent += "PENDING MEASUREMENT STATUS SUMMARY\n";
    csvContent += `"Total Measured Fleet Vehicles:","${activeMeasurements.length}"\n`;
    csvContent += `"Total Awaiting Measurement:","${activePending.length}"\n\n`;

    csvContent += "PENDING VEHICLES LIST\n";
    csvContent += "Arrival Date (AD),Arrival Date (BS),Vehicle ID,Vehicle Plate No,Contractor,Vehicle Type,Wood Type,Status\n";
    
    if (activePending.length > 0) {
      activePending.forEach(p => {
        const row = [
          p.date,
          adToBs(p.date),
          p.id,
          `"${p.vehicleNumber}"`,
          `"${p.partyName}"`,
          p.vehicleType,
          p.woodType,
          `"${p.status}"`
        ].join(",");
        csvContent += row + "\n";
      });
    } else {
      csvContent += "No vehicles pending measurement for the selected filters in this query range.\n";
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Timber_Report_${reportType}_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Report printing (Optimized for landscape mode with pending queue)
  const handlePrintReport = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    
    win.document.write(`
      <html>
        <head>
          <title>${reportType.toUpperCase()} Timber Report Ledger</title>
          <style>
            @media print {
              @page {
                size: landscape;
                margin: 10mm;
              }
              body {
                padding: 0 !important;
                margin: 0 !important;
              }
            }
            body {
              font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              color: #0f172a;
              padding: 24px;
              line-height: 1.4;
              background-color: #ffffff;
            }
            .header {
              text-align: center;
              border-bottom: 3px double #0f172a;
              padding-bottom: 12px;
              margin-bottom: 20px;
            }
            .header h1 {
              margin: 0;
              font-size: 26px;
              font-weight: 900;
              letter-spacing: -0.5px;
              text-transform: uppercase;
            }
            .header p {
              margin: 4px 0 0;
              font-size: 11px;
              color: #475569;
              font-weight: 500;
            }
            .report-title {
              display: inline-block;
              background-color: #f1f5f9;
              border: 1px solid #e2e8f0;
              padding: 4px 14px;
              border-radius: 9999px;
              font-size: 11px;
              font-weight: 800;
              color: #1e3a8a;
              margin-top: 10px;
              letter-spacing: 0.5px;
            }
            .meta-container {
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
              font-size: 11px;
              color: #334155;
              margin-bottom: 16px;
              border-bottom: 1px dashed #cbd5e1;
              padding-bottom: 6px;
            }
            .summary-grids {
              display: grid;
              grid-template-cols: repeat(4, 1fr);
              gap: 12px;
              margin-bottom: 24px;
            }
            .summary-card {
              border: 1px solid #cbd5e1;
              background-color: #f8fafc;
              padding: 10px 14px;
              border-radius: 8px;
            }
            .summary-card span {
              font-size: 9px;
              text-transform: uppercase;
              color: #64748b;
              display: block;
              font-weight: 700;
              letter-spacing: 0.5px;
            }
            .summary-card strong {
              font-size: 17px;
              font-weight: 850;
              display: block;
              margin-top: 2px;
              color: #0f172a;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 24px;
              font-size: 10.5px;
            }
            th {
              border: 1px solid #475569;
              background-color: #0f172a;
              color: #ffffff;
              padding: 8px;
              font-weight: 700;
              text-transform: uppercase;
              font-size: 9.5px;
              letter-spacing: 0.3px;
              text-align: left;
            }
            td {
              border: 1px solid #cbd5e1;
              padding: 8px;
            }
            tr:nth-child(even) {
              background-color: #f8fafc;
            }
            .text-right {
              text-align: right;
            }
            .text-center {
              text-align: center;
            }
            .section-title {
              font-size: 12px;
              font-weight: 800;
              text-transform: uppercase;
              color: #0f172a;
              border-left: 3px solid #4f46e5;
              padding-left: 8px;
              margin: 25px 0 10px 0;
              letter-spacing: 0.5px;
              page-break-inside: avoid;
            }
            .pending-title {
              border-left-color: #f43f5e;
              color: #9f1239;
            }
            .footer-sigs {
              display: grid;
              grid-template-cols: repeat(3, 1fr);
              gap: 40px;
              margin-top: 50px;
              text-align: center;
              font-size: 11px;
              page-break-inside: avoid;
            }
            .sig-line {
              border-top: 1px solid #94a3b8;
              padding-top: 6px;
              margin-top: 40px;
              font-weight: 600;
              color: #334155;
            }
          </style>
        </head>
        <body onload="window.print()">
          <div class="header">
            <h1>${settings.companyName.toUpperCase()}</h1>
            <p>${settings.companyAddress} • Email: ${settings.companyEmail}</p>
            <div class="report-title">timber ledger report: ${reportType.toUpperCase()}</div>
          </div>

          <div class="meta-container">
            <div>
              <strong>Date Range (AD):</strong> ${startDate} to ${endDate}<br/>
              <strong>Active Filters:</strong> Vendor: ${selectedPartyName} | Vehicle: ${selectedVehicleType}
            </div>
            <div class="text-right">
              <strong>Generated At:</strong> ${new Date().toLocaleDateString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>

          <div class="summary-grids">
            <div class="summary-card">
              <span>Overall Cubic Volume</span>
              <strong>${totalCFTVolume.toFixed(2)} CFT</strong>
            </div>
            <div class="summary-card">
              <span>Sourced Logs Count</span>
              <strong>${totalPcsCount} PCS</strong>
            </div>
            <div class="summary-card">
              <span>Transport Fares Sump</span>
              <strong>₹${totalFleetFares.toLocaleString('en-IN')}</strong>
            </div>
            <div class="summary-card">
              <span>Verified Status Ledger</span>
              <strong>${activeMeasurements.length} Done • ${activePending.length} Left</strong>
            </div>
          </div>

          <div class="section-title">Measured Timber Ledger Transactions (${activeMeasurements.length} Verified Entries)</div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Vehicle No</th>
                <th>Vendor / Contractor</th>
                <th>Material Type</th>
                <th>A / B / C / D Volumes (CFT)</th>
                <th>6 Futta Vol</th>
                <th class="text-right">Combined CFT</th>
                <th class="text-center">Logs count</th>
                <th class="text-right">Fare Charge</th>
              </tr>
            </thead>
            <tbody>
              ${activeMeasurements.map(m => `
                <tr>
                  <td>${adToBs(m.date)} BS<br/><small style="color: #64748b">${m.date}</small></td>
                  <td><strong>${m.vehicleNumber}</strong></td>
                  <td>${m.partyName}</td>
                  <td>${m.woodType}</td>
                  <td>A: ${m.gradeA.toFixed(1)} | B: ${m.gradeB.toFixed(1)} | C: ${m.gradeC.toFixed(1)} | D: ${m.gradeD.toFixed(1)}</td>
                  <td>${m.futta6.toFixed(1)} CFT</td>
                  <td class="text-right"><strong>${m.totalCubicVolume.toFixed(1)} CFT</strong></td>
                  <td class="text-center">${m.totalPcs} Pcs</td>
                  <td class="text-right">₹${m.vehicleFare.toLocaleString()}</td>
                </tr>
              `).join('')}
              <tr style="font-weight: bold; background-color: #cbd5e1; border-top: 2px solid #0f172a;">
                <td colspan="4" style="text-align: right;">CUMULATIVE COMBINED TOTALS:</td>
                <td>A: ${totalGradeA.toFixed(1)} | B: ${totalGradeB.toFixed(1)} | C: ${totalGradeC.toFixed(1)} | D: ${totalGradeD.toFixed(1)}</td>
                <td>${total6Futta.toFixed(1)} CFT</td>
                <td class="text-right">${totalCFTVolume.toFixed(1)} CFT</td>
                <td class="text-center">${totalPcsCount} Pcs</td>
                <td class="text-right">₹${totalFleetFares.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>

          <div class="section-title pending-title">Pending Integration Queue Status (${activePending.length} Fleet Vehicles Awaiting Yard Scale)</div>
          ${activePending.length > 0 ? `
          <table>
            <thead>
              <tr style="background-color: #ffe4e6;">
                <th style="border-color: #fda4af; color: #9f1239; background-color: #ffe4e6;">Gate Arrival (AD / BS)</th>
                <th style="border-color: #fda4af; color: #9f1239; background-color: #ffe4e6;">Vehicle ID</th>
                <th style="border-color: #fda4af; color: #9f1239; background-color: #ffe4e6;">Vehicle Plate No</th>
                <th style="border-color: #fda4af; color: #9f1239; background-color: #ffe4e6;">Sourcing Contractor</th>
                <th style="border-color: #fda4af; color: #9f1239; background-color: #ffe4e6;">Carrier Type</th>
                <th style="border-color: #fda4af; color: #9f1239; background-color: #ffe4e6;">Wood Type</th>
                <th style="border-color: #fda4af; color: #9f1239; background-color: #ffe4e6; text-align: center;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${activePending.map(p => `
                <tr>
                  <td>${adToBs(p.date)} BS (${p.date} AD)</td>
                  <td>${p.id}</td>
                  <td><strong>${p.vehicleNumber}</strong></td>
                  <td>${p.partyName} ${p.subPartyName ? `<small style="color: #64748b">(${p.subPartyName})</small>` : ''}</td>
                  <td>${p.vehicleType}</td>
                  <td>${p.woodType}</td>
                  <td class="text-center" style="color: #e11d48; font-weight: bold;">${p.status}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          ` : `
          <div style="font-size: 11px; padding: 12px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; color: #166534; font-weight: 600;">
            ✔ LEDGER VERIFIED: All fleet deliveries in selected dates have been completely measured. Zero vehicles are pending yard measurement.
          </div>
          `}

          <div class="footer-sigs">
            ${settings.reportSignatures.map(sig => `
              <div>
                <div class="sig-line"></div>
                <span>${sig}</span>
              </div>
            `).join('')}
          </div>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6">
      
      {/* Introduction header summaries panel */}
      <section className={`p-4 md:p-6 rounded-2xl border leading-relaxed flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-205 text-slate-800 shadow-sm'
      }`}>
        <div>
          <h1 className="text-base md:text-lg font-black tracking-tight flex items-center gap-2">
            <Calculator className="h-5 w-5 text-indigo-500" /> Administrative Reporting Suite
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Query deep dimensional logs archives, calculate freight spending ledgers, audit wood grade distributions, and prepare sign-ready tax sheets.
          </p>
        </div>
      </section>

      {/* Query filters controllers */}
      <section className={`p-4 rounded-xl border space-y-4 ${
        darkMode ? 'bg-slate-905 bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          
          {/* Report Category */}
          <div className="col-span-2 md:col-span-1">
            <label className="block text-[10px] uppercase font-bold text-slate-405 mb-1">Report grouping</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 rounded text-xs px-2 focus:ring-1 focus:ring-blue-500 focus:outline-none focus:border-blue-500 font-bold"
            >
              <option value="daily">Daily report</option>
              <option value="weekly">Weekly report</option>
              <option value="monthly">Monthly report</option>
              <option value="fare">Fare expense audit</option>
              <option value="grade">Grade summary ledger</option>
              <option value="pending">Pending measurements</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-405 mb-1" htmlFor="rep-start-date">Start date</label>
            <input
              id="rep-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded text-xs px-2 focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-405 mb-1" htmlFor="rep-end-date">End date</label>
            <input
              id="rep-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full py-1 bg-transparent border border-slate-350 dark:border-slate-800 rounded text-xs px-2 focus:ring-1 focus:ring-blue-500 focus:outline-none font-mono"
            />
          </div>

          {/* Contractor lookup */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-405 mb-1">Contractor Party</label>
            <select
              value={selectedPartyName}
              onChange={(e) => setSelectedPartyName(e.target.value)}
              className="w-full py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 rounded text-xs px-2 focus:ring-1 focus:ring-blue-500 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All contractors (All)</option>
              {parties.map(p => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Sizing Length lookup */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-455 mb-1">Fleet size filter</label>
            <select
              value={selectedVehicleType}
              onChange={(e) => setSelectedVehicleType(e.target.value)}
              className="w-full py-1.5 bg-transparent border border-slate-350 dark:border-slate-800 rounded text-xs px-2 focus:ring-1 focus:ring-blue-500 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All lengths</option>
              <option value="18ft">18ft Length</option>
              <option value="20ft">20ft Length</option>
              <option value="22ft">22ft Length</option>
              <option value="24ft">24ft Length</option>
              <option value="Tractor">Tractor Trolley</option>
              <option value="Others">Others</option>
            </select>
          </div>

        </div>

        {/* Action triggers */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/50 flex gap-2 justify-end">
          <button
            onClick={handlePrintReport}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-650 hover:bg-indigo-700 text-white rounded font-bold text-xs shadow active:translate-y-px"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Ledger Report</span>
          </button>
          
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-750 text-white rounded font-bold text-xs shadow"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
            <span>Download CSV (Excel)</span>
          </button>
        </div>
      </section>

      {/* Compiled visual totals board (adaptive view) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
        {reportType !== 'pending' ? (
          <>
            <div className={`p-4 rounded-xl border leading-relaxed ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <span className="text-[10px] uppercase font-bold text-slate-400">Summed Volume (CFT)</span>
              <div className="text-xl md:text-2xl font-black font-mono text-indigo-500 mt-1">{totalCFTVolume.toFixed(2)} CFT</div>
            </div>

            <div className={`p-4 rounded-xl border leading-relaxed ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-205 shadow-sm'
            }`}>
              <span className="text-[10px] uppercase font-bold text-slate-400">Total logs quantity</span>
              <div className="text-xl md:text-2xl font-black font-mono mt-1 text-slate-750 dark:text-slate-100">{totalPcsCount} logs</div>
            </div>

            <div className={`p-4 rounded-xl border leading-relaxed ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-205 shadow-sm'
            }`}>
              <span className="text-[10px] uppercase font-bold text-slate-400">Spendings fares total</span>
              <div className="text-xl md:text-2xl font-black font-mono mt-1 text-emerald-600 dark:text-emerald-450">₹{totalFleetFares.toLocaleString('en-IN')}</div>
            </div>
          </>
        ) : (
          <>
            <div className={`p-4 rounded-xl border leading-relaxed ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <span className="text-[10px] uppercase font-bold text-rose-500 font-extrabold flex items-center gap-1">Awaiting Measurements</span>
              <div className="text-xl md:text-2xl font-black font-mono text-rose-600 dark:text-rose-450 mt-1">{activePending.length} vehicles</div>
            </div>

            <div className={`p-4 rounded-xl border leading-relaxed ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-205 shadow-sm'
            }`}>
              <span className="text-[10px] uppercase font-bold text-emerald-600 font-extrabold flex items-center gap-1">Already Measured</span>
              <div className="text-xl md:text-2xl font-black font-mono mt-1 text-emerald-600 dark:text-emerald-450">{activeMeasurements.length} vehicles</div>
            </div>

            <div className={`p-4 rounded-xl border leading-relaxed ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-205 shadow-sm'
            }`}>
              <span className="text-[10px] uppercase font-bold text-slate-400">Queue progress rate</span>
              <div className="text-xl md:text-2xl font-black font-mono mt-1 text-blue-500">
                {activeMeasurements.length + activePending.length > 0 
                  ? `${Math.round((activeMeasurements.length / (activeMeasurements.length + activePending.length)) * 105 / 1.05)}%` 
                  : '100%'}
              </div>
            </div>
          </>
        )}

        {/* 4th Card is always visible and displays comparison metrics */}
        <div className={`p-4 rounded-xl border leading-relaxed flex flex-col justify-between ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-205 shadow-sm'
        }`}>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block pb-0.5">Queue Status Summary</span>
            <div className="text-xl md:text-2xl font-black font-mono text-blue-500">
              {activeMeasurements.length} / {activeMeasurements.length + activePending.length} <span className="text-xs text-slate-400 font-normal">Done</span>
            </div>
          </div>
          <div className="text-[10px] text-slate-500 mt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-2 font-sans">
            <span className="truncate">Remaining: <strong className="font-extrabold text-amber-600 dark:text-amber-500">{activePending.length} left</strong></span>
            {reportType !== 'pending' ? (
              <button 
                type="button"
                onClick={() => setReportType('pending')}
                className="text-indigo-600 dark:text-indigo-400 font-black hover:underline ml-1 shrink-0"
                title="Switch report view to pending measurements list"
              >
                View Left →
              </button>
            ) : (
              <button 
                type="button"
                onClick={() => setReportType('daily')}
                className="text-indigo-600 dark:text-indigo-400 font-black hover:underline ml-1 shrink-0"
                title="Switch report view back to measured list"
              >
                View Measured →
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main reporting table records */}
      <section className={`border rounded-xl overflow-hidden ${
        darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="p-4 border-b border-slate-100 dark:border-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/30">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wide text-slate-750 dark:text-slate-200 flex items-center gap-2">
              <span>{reportType === 'pending' ? 'Pending Queue Ledger' : 'Measured Ledger Transactions'}</span>
              <span className={`px-2 py-0.5 text-[9px] rounded font-black uppercase ${
                reportType === 'pending' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450' : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-450'
              }`}>
                {reportType === 'pending' ? `${activePending.length} Left` : `${activeMeasurements.length} Done`}
              </span>
            </h3>
            <p className="text-[10px] text-slate-450 mt-0.5">
              Showing filtered records from <span className="font-mono">{startDate}</span> to <span className="font-mono">{endDate}</span>
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[9px] uppercase font-semibold text-slate-400 block">Queue Progress</span>
              <span className="text-[11px] font-black font-mono text-indigo-650 dark:text-indigo-400">
                {activeMeasurements.length} of {activeMeasurements.length + activePending.length} measured
              </span>
            </div>
            
            <div className="w-24 bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden shrink-0">
              <div 
                className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                style={{ 
                  width: `${activeMeasurements.length + activePending.length > 0 
                    ? (activeMeasurements.length / (activeMeasurements.length + activePending.length)) * 100 
                    : 100}%` 
                }}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          {reportType === 'pending' ? (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-805 text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                  <th className="py-2.5 px-4">Arrival Date</th>
                  <th className="py-2.5 px-4">Vehicle ID</th>
                  <th className="py-2.5 px-4">Registration No</th>
                  <th className="py-2.5 px-4">Contractor</th>
                  <th className="py-2.5 px-4">Dimensions Type</th>
                  <th className="py-2.5 px-4 font-mono">Fare Value</th>
                  <th className="py-2.5 px-4 text-center">Status state</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activePending.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">No pending vehicles wait in measurement queues for this duration range.</td>
                  </tr>
                ) : (
                  activePending.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-mono">
                        <div className="font-extrabold text-slate-900 dark:text-gray-100 text-xs">
                          {adToBs(item.date)} <span className="text-[10px] text-indigo-500 font-normal">BS</span>
                        </div>
                        <div className="text-[10px] text-slate-450 font-normal">{item.date} <span className="text-[9px] text-slate-400 font-normal">AD</span></div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">{item.id}</td>
                      <td className="py-3 px-4 font-black font-mono text-slate-805 dark:text-white">{item.vehicleNumber}</td>
                      <td className="py-3 px-4 font-bold">{item.partyName}</td>
                      <td className="py-3 px-4">{item.vehicleType} length ({item.woodType})</td>
                      <td className="py-3 px-4 font-mono text-blue-500">₹{item.vehicleFare?.toLocaleString() || '-'}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 text-[8px] font-black uppercase rounded bg-rose-55 text-rose-800 bg-rose-50 border border-rose-500/10">Awaiting scaling</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs border-collapse font-sans">
              <thead>
                <tr className="border-b bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-805 text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                  <th className="py-2.5 px-4">Scaling Date</th>
                  <th className="py-2.5 px-4">Pass ID</th>
                  <th className="py-2.5 px-4">Vehicle Plate</th>
                  <th className="py-2.5 px-4">Contractor Sourced</th>
                  <th className="py-2.5 px-4">A / B / C / D Slabs (CFT)</th>
                  <th className="py-2.5 px-4">6 Futta CFT</th>
                  <th className="py-2.5 px-4 font-bold">Cubic Vol (CFT)</th>
                  <th className="py-2.5 px-4">Fare Budget</th>
                  <th className="py-2.5 px-4 text-center">Supervisor sign</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-105 dark:divide-slate-800/50">
                {activeMeasurements.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-450">
                      No measurements verified for this date filters. Edit parameters above to reload ledgers.
                    </td>
                  </tr>
                ) : (
                  activeMeasurements.map(m => (
                    <tr key={m.vehicleId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                      <td className="py-3 px-4 font-mono">
                        <div className="font-extrabold text-slate-900 dark:text-gray-100 text-xs">
                          {adToBs(m.date)} <span className="text-[10px] text-indigo-500 font-normal">BS</span>
                        </div>
                        <div className="text-[10px] text-slate-450 font-normal">{m.date} <span className="text-[9px] text-slate-400 font-normal">AD</span></div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[10px] text-slate-405">{m.vehicleId}</td>
                      <td className="py-3 px-4 font-bold font-mono text-slate-850 dark:text-white">{m.vehicleNumber}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[120px]">{m.partyName}</span>
                        {m.subPartyName && <span className="text-[9px] text-slate-400 block font-normal font-mono">↳ {m.subPartyName}</span>}
                      </td>
                      <td className="py-3 px-4">
                        {m.woodType !== '6ft' ? (
                          <span className="text-[10px] text-slate-550 dark:text-slate-350">
                            A:{m.gradeA.toFixed(1)} | B:{m.gradeB.toFixed(1)} | C:{m.gradeC.toFixed(1)} | D:{m.gradeD.toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Not applicable</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {m.woodType !== '4ft' ? `${m.futta6.toFixed(1)} CFT` : <span className="text-slate-400 italic font-sans">Not applicable</span>}
                      </td>
                      <td className="py-3 px-4 font-bold font-mono text-indigo-500">
                        {m.totalCubicVolume.toFixed(2)} CFT
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-600 dark:text-emerald-450">
                        ₹{m.vehicleFare.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-1.5 py-0.5 text-[8px] font-black uppercase rounded ${
                          m.isApproved ? 'bg-emerald-50 text-emerald-800 border' : 'bg-red-50 text-red-800'
                        }`}>
                          {m.isApproved ? 'Sign cleared' : 'Awaiting sign'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>

    </div>
  );
}
