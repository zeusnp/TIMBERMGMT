/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { User, UserRole, SystemNotification } from '../types';
import { 
  Truck, Ruler, Users, FileBarChart, Settings, LogOut, 
  Bell, Lock, Shield, Menu, X, Landmark, Activity, Clock, RefreshCw, Sun, Moon
} from 'lucide-react';

interface LayoutProps {
  currentUser: User;
  onLogout: () => void;
  onSwitchRole: (role: UserRole) => void;
  notifications: SystemNotification[];
  onMarkNotificationRead: (id: string) => void;
  onClearAllNotifications: () => void;
  companyName: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  children: React.ReactNode;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
}

export default function Layout({
  currentUser,
  onLogout,
  onSwitchRole,
  notifications,
  onMarkNotificationRead,
  onClearAllNotifications,
  companyName,
  activeTab,
  setActiveTab,
  children,
  darkMode,
  setDarkMode
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotificationMenu, setShowNotificationMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [lockCode, setLockCode] = useState('');
  const [lockError, setLockError] = useState(false);
  const [inactivityTimer, setInactivityTimer] = useState(300); // 5 minutes (300s) default countdown
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Inactivity auto-logout tracker
  useEffect(() => {
    const handleActivity = () => {
      setInactivityTimer(300); // reset clock on mouse or keyboard strike
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);

    // Countdown interval
    timerRef.current = setInterval(() => {
      setInactivityTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          onLogout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [onLogout]);

  // Real-time ticking clock for display
  const [systemTime, setSystemTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setSystemTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const rolesList: UserRole[] = ['Super Admin', 'Admin', 'Operator', 'Measurement Staff', 'Viewer/Accountant'];

  // Handle emergency device locking
  const handleUnlock = () => {
    if (lockCode === '1234') {
      setIsLocked(false);
      setLockCode('');
      setLockError(false);
    } else {
      setLockError(true);
      setLockCode('');
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Analytics Panel', icon: Activity, roles: rolesList },
    { id: 'vehicles', label: 'Vehicle Entry', icon: Truck, roles: rolesList },
    { id: 'measurements', label: 'Timber Measurement', icon: Ruler, roles: rolesList },
    { id: 'parties', label: 'Party Directory', icon: Users, roles: rolesList },
    { id: 'reports', label: 'Reporting & Ledger', icon: FileBarChart, roles: ['Super Admin', 'Admin', 'Viewer/Accountant'] },
    { id: 'settings', label: 'Settings & Users', icon: Settings, roles: ['Super Admin', 'Admin'] },
  ];

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  if (isLocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
        <div className="w-full max-w-sm bg-slate-900 border border-slate-800 text-center rounded-2xl p-8 shadow-2xl relative">
          <div className="mx-auto w-12 h-12 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mb-4">
            <Lock className="h-6 w-6" id="lock-icon" />
          </div>
          <h2 className="text-lg font-bold text-slate-100 uppercase tracking-wide">Terminal Locked</h2>
          <p className="text-xs text-slate-400 mt-1 mb-6">Security lock engaged due to inactivity. Enter PIN 1234 to restore console session.</p>
          
          <div className="space-y-4">
            <input
              type="password"
              value={lockCode}
              onChange={(e) => {
                setLockCode(e.target.value);
                setLockError(false);
              }}
              onKeyPress={(e) => e.key === 'Enter' && handleUnlock()}
              className={`w-full px-4 py-2 bg-slate-800 border border-slate-700 text-center text-lg rounded-lg font-mono text-white focus:outline-none focus:ring-2 ${
                lockError ? 'focus:ring-rose-500 border-rose-500' : 'focus:ring-blue-500'
              }`}
              placeholder="••••"
              maxLength={4}
            />
            {lockError && (
              <p className="text-[10px] text-rose-400 font-semibold uppercase tracking-wider">Invalid security release PIN.</p>
            )}
            <button
              onClick={handleUnlock}
              type="button"
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow transition"
            >
              Verify PIN
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Formatting inactivity time nicely (e.g. 05:00)
  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`min-h-screen flex flex-col md:flex-row transition-colors duration-200 ${
      darkMode ? 'bg-slate-950 text-slate-200 dark' : 'bg-slate-50 text-slate-800'
    }`}>
      
      {/* Sidebar for Desktop */}
      <aside className={`hidden md:flex flex-col w-64 border-r shrink-0 transition-colors duration-200 ${
        darkMode ? 'bg-slate-905 bg-slate-900 border-slate-800' : 'bg-slate-900 text-white border-slate-300'
      }`}>
        <div className="p-5 border-b border-slate-800/80 flex items-center gap-3">
          <div className="bg-blue-650 bg-blue-600 p-2 rounded-xl text-white shadow-md">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white leading-tight uppercase truncate max-w-[150px]" title={companyName}>
              {companyName.replace(/Veneer|Udhyog/gi, '').trim()}
            </h1>
            <p className="text-[10px] text-blue-400 font-semibold font-mono tracking-wider">TIMBER ERP PORTAL</p>
          </div>
        </div>

        {/* User Badge Info */}
        <div className="p-4 mx-3 my-4 bg-slate-800/30 border border-slate-850/50 rounded-xl leading-relaxed">
          <div className="flex items-center gap-2.5">
            <div className="min-w-8 h-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs border border-indigo-400 shadow-sm uppercase">
              {currentUser.username.substring(0, 2)}
            </div>
            <div className="truncate">
              <span className="text-xs font-semibold block text-slate-200 truncate">{currentUser.fullName}</span>
              <span className="inline-flex mt-0.5 px-2 py-0.5 text-[9px] font-bold font-mono tracking-wider text-amber-300 bg-slate-800/80 rounded-full border border-amber-500/20 uppercase">
                {currentUser.role}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const hasAccess = item.roles.includes(currentUser.role);
            if (!hasAccess) return null;
            const IconComp = item.icon;
            const isTabActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-lg transition duration-150 ${
                  isTabActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/10'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <IconComp className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Operations */}
        <div className="p-4 border-t border-slate-800/80 space-y-2">
          {/* Quick RBAC Role switcher for demo/testing */}
          <div className="bg-slate-850/20 border border-slate-800 p-2.5 rounded-lg">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Simulator Switch</span>
              <Shield className="h-3 w-3 text-amber-500" />
            </div>
            <select
              value={currentUser.role}
              onChange={(e) => onSwitchRole(e.target.value as UserRole)}
              className="w-full py-1 px-2 bg-slate-800 border border-slate-700 text-white font-mono text-[10px] rounded focus:outline-none"
            >
              <option value="Super Admin">🔑 Super Admin</option>
              <option value="Admin">⚡ Admin</option>
              <option value="Operator">👷 Gate Operator</option>
              <option value="Measurement Staff">📏 Yard Scaler</option>
              <option value="Viewer/Accountant">📈 Accountant</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono px-1">
            <span>Inactivity Lock:</span>
            <span className="font-semibold text-slate-400">{formatTimer(inactivityTimer)}</span>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-450 hover:bg-rose-950/20 text-rose-400 border border-rose-900/30 rounded-lg rounded-xl transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out Workspace</span>
          </button>
        </div>
      </aside>

      {/* Main Body */}
      <div className="flex-1 flex flex-col min-w-0 max-h-screen overflow-y-auto">
        
        {/* Top Header Controls bar */}
        <header className={`border-b px-4 py-3 shrink-0 flex items-center justify-between ${
          darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800'
        }`}>
          {/* Left panel: mobile menu toggle and brand text */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg focus:outline-none"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex flex-col">
              <span className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest hidden md:inline">CONSOLE HUB</span>
              <h2 className="text-xs md:text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
                {activeTab === 'dashboard' && '🏢 Analytics Dashboard Overview'}
                {activeTab === 'vehicles' && '🚚 Vehicle Entry Log & Dispatch'}
                {activeTab === 'measurements' && '📏 Timber Logs Volume Scaling Yard'}
                {activeTab === 'parties' && '📇 Supplier & Client Directory Ledger'}
                {activeTab === 'reports' && '📊 ERP Reports Generation Engine'}
                {activeTab === 'settings' && '🔩 System Configurations & Security'}
              </h2>
            </div>
          </div>

          {/* Right panel: Clock, Theme toggle, Locker, Notifications, User */}
          <div className="flex items-center gap-2.5">
            {/* Realtime clock display */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 bg-slate-105 dark:bg-slate-800/40 rounded-full border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-550 dark:text-slate-400">
              <Clock className="h-3 w-3 text-blue-500 animate-pulse" />
              <span>{systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
              <span className="border-l pl-1.5 text-slate-400">{systemTime.toISOString().substring(0, 10)}</span>
            </div>

            {/* Dark Mode toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition"
              title="Toggle system theme color schema"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Console Lock Button */}
            <button
              onClick={() => setIsLocked(true)}
              className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition"
              title="Lock work session immediately"
            >
              <Lock className="h-4 w-4" />
            </button>

            {/* Notification triggers */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationMenu(!showNotificationMenu)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition relative"
                title="System Notifications Feed"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 bg-rose-500 text-white font-mono font-bold text-[9px] rounded-full flex items-center justify-center px-1 border border-white dark:border-slate-900">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotificationMenu && (
                <div className={`absolute right-0 mt-2.5 w-80 rounded-xl shadow-2xl border-l-4 py-2 z-50 text-xs flex flex-col max-h-[400px] overflow-hidden ${
                  darkMode ? 'bg-slate-900 border-indigo-500 text-slate-200 border border-slate-800' : 'bg-white border-blue-600 text-slate-800 border border-slate-200'
                }`}>
                  <div className="px-4 py-2 border-b border-slate-150 dark:border-slate-800 flex justify-between items-center shrink-0">
                    <span className="font-bold tracking-tight">Active Notifications ({unreadCount})</span>
                    <button
                      onClick={onClearAllNotifications}
                      className="text-[10px] text-blue-500 hover:underline hover:text-blue-700 font-semibold"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto max-h-[280px]">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-slate-450 text-xs">
                        No modern system alerts active.
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <div 
                          key={item.id} 
                          onClick={() => onMarkNotificationRead(item.id)}
                          className={`p-3 border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition flex gap-2.5 items-start ${
                            !item.read ? 'bg-blue-50/20 dark:bg-blue-900/5' : ''
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full shrink-0 mt-1 ${
                            item.type === 'success' ? 'bg-emerald-500' :
                            item.type === 'warning' ? 'bg-amber-500' :
                            item.type === 'error' ? 'bg-rose-500' : 'bg-blue-500'
                          }`} />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-[11px] text-slate-850 dark:text-slate-100">{item.title}</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">{item.message}</p>
                            <span className="text-[9px] text-slate-400 font-mono mt-1 block">
                              {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile display bubble */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-1.5 focus:outline-none"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-650 bg-indigo-600 text-white font-bold flex items-center justify-center text-xs uppercase shadow-sm">
                  {currentUser.username.substring(0, 2)}
                </div>
              </button>

              {showProfileMenu && (
                <div className={`absolute right-0 mt-2.5 w-56 rounded-xl shadow-2xl border py-2 z-50 text-xs ${
                  darkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                }`}>
                  <div className="p-3 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-bold block truncate text-[13px]">{currentUser.fullName}</span>
                    <span className="text-[10px] font-semibold text-indigo-500 block font-mono">@{currentUser.username}</span>
                  </div>
                  
                  {/* Simulation selection options in profile menu too */}
                  <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1 px-1">Quick Role Swapping</span>
                    {rolesList.map((rl) => (
                      <button
                        key={rl}
                        onClick={() => {
                          onSwitchRole(rl);
                          setShowProfileMenu(false);
                        }}
                        className={`w-full text-left px-2 py-1 rounded text-[10px] font-medium leading-normal block ${
                          currentUser.role === rl 
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-955/20 dark:text-blue-400 font-bold' 
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {rl}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={onLogout}
                    className="w-full text-left px-4 py-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-955/10 flex items-center gap-2 font-semibold"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Exit Application</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Inner Tab Content Container */}
        <main className="flex-1 p-4 md:p-6 pb-20">
          {children}
        </main>

      </div>

      {/* Mobile Drawer Navigation overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 md:hidden">
          <div className="w-64 max-w-xs h-full bg-slate-950 flex flex-col p-4">
            <div className="flex justify-between items-center mb-6">
              <span className="font-bold text-white uppercase tracking-wider text-xs">VENEER ERP SYSTEMS</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* User credentials */}
            <div className="p-3 bg-slate-900 rounded-xl mb-4 leading-normal flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                {currentUser.username.substring(0, 2).toUpperCase()}
              </div>
              <div className="truncate">
                <span className="text-xs font-bold text-white block truncate">{currentUser.fullName}</span>
                <span className="text-[10px] font-semibold text-amber-400 font-mono">{currentUser.role}</span>
              </div>
            </div>

            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const hasAccess = item.roles.includes(currentUser.role);
                if (!hasAccess) return null;
                const IconComp = item.icon;
                const isTabActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-lg transition duration-150 ${
                      isTabActive
                        ? 'bg-blue-600 text-white shadow'
                        : 'text-slate-400 hover:text-white hover:bg-slate-905 bg-transparent'
                    }`}
                  >
                    <IconComp className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-slate-800 space-y-2">
              <button
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-rose-450 hover:bg-rose-955 bg-transparent text-rose-400 border border-rose-900/45 rounded-lg transition"
              >
                <LogOut className="h-4 w-4" />
                <span>Disconnect Terminal</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
