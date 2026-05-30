/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { Truck, Lock, User as UserIcon, ShieldAlert, Eye, EyeOff, AlertCircle } from 'lucide-react';

interface LoginPageProps {
  users: User[];
  onLoginSuccess: (user: User, rememberMe: boolean) => void;
  companyName: string;
}

export default function LoginPage({ users, onLoginSuccess, companyName }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [securitySuccess, setSecuritySuccess] = useState<string | null>(null);

  // Auto-fill username/password when clicking on quick-select credentials for testing convenience
  const handleQuickSelect = (uName: string, pass: string) => {
    setUsername(uName);
    setPassword(pass);
    setError(null);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in both fields.');
      return;
    }

    const matchedUser = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());

    if (!matchedUser) {
      setError('Invalid username.');
      return;
    }

    if (!matchedUser.active) {
      setError('This account has been deactivated. Please contact Super Admin.');
      return;
    }

    // In a real database, we would do a SHA-256 / bcrypt hash check.
    // For our client-side system, we will check standard credential maps:
    const mockPasswordMap: Record<string, string> = {
      'superadmin': 'password123',
      'admin': 'admin123',
      'operator': 'operator123',
      'staff1': 'staff123',
      'accountant': 'accountant123'
    };

    const correctPassword = mockPasswordMap[matchedUser.username] || 'password123';

    if (password !== correctPassword) {
      setError('Incorrect password. Try password123 or role-specific passwords.');
      return;
    }

    setError(null);
    onLoginSuccess(matchedUser, rememberMe);
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Please enter your username first.');
      return;
    }
    
    const matchedUser = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());
    if (!matchedUser) {
      setError('Username not found in system databases.');
      return;
    }

    if (securityAnswer.trim().toLowerCase() === 'yamunanagar') {
      setSecuritySuccess(`Identity confirmed for ${matchedUser.fullName}. Your temporary password is: password123`);
      setError(null);
    } else {
      setError('Incorrect security question answer. (Hint: Answer is "yamunanagar" or the standard mill hometown)');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(30,58,138,0.3),rgba(255,255,255,0))] p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 hover:shadow-blue-900/10 hover:border-blue-500/20">
        
        {/* Top Header Design Accent */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-800 to-slate-900 px-6 py-8 text-center relative">
          <div className="absolute top-3 right-3 bg-white/10 hover:bg-white/20 text-white rounded-full px-2 py-0.5 text-[10px] font-mono tracking-wider">
            PORTAL v2.5
          </div>
          <div className="mx-auto w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center shadow-lg border border-white/20 mb-3 animate-pulse">
            <Truck className="h-6 w-6 text-blue-200" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">{companyName}</h1>
          <p className="text-xs text-blue-200/80 mt-1 font-sans">Wood Carrying Logistics & Timber Scaling System</p>
        </div>

        {/* Form Body */}
        <div className="p-6 md:p-8">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 rounded text-xs flex items-start gap-2 animate-shake" id="login-error">
              <ShieldAlert className="h-4 w-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {securitySuccess && (
            <div className="mb-4 p-3 bg-emerald-50 border-l-4 border-emerald-500 text-emerald-800 rounded text-xs leading-relaxed" id="security-success">
              <span className="font-semibold block mb-0.5">Success!</span>
              {securitySuccess}
            </div>
          )}

          {!forgotMode ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 font-sans uppercase tracking-wider" htmlFor="username">
                  Username
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <UserIcon className="h-4 w-4" />
                  </span>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition"
                    placeholder="Enter username (e.g. superadmin)"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-700 font-sans uppercase tracking-wider" htmlFor="password">
                    Password
                  </label>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition"
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center text-xs text-slate-600 hover:text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500 mr-2"
                  />
                  Remember my session
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setError(null);
                    setSecuritySuccess(null);
                  }}
                  className="text-xs font-medium text-blue-600 hover:text-blue-800 focus:outline-none hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                id="login-submit-button"
                type="submit"
                className="w-full mt-2 bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-lg py-2.5 px-4 text-sm font-semibold shadow-md active:translate-y-px hover:from-blue-800 hover:to-indigo-950 transition duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Sign In to System Panel
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100/50 mb-1">
                <p className="text-xs text-blue-800 leading-relaxed">
                  For secure offline verification, answer the mill registration secret key: 
                  <span className="font-semibold block mt-1">"Where is our core processing mill situated?"</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 font-sans uppercase tracking-wider" htmlFor="forgot-username">
                  Your Account Username
                </label>
                <input
                  id="forgot-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition"
                  placeholder="e.g. superadmin"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 font-sans uppercase tracking-wider" htmlFor="security-answer">
                  Security Answer
                </label>
                <input
                  id="security-answer"
                  type="text"
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition"
                  placeholder="Type city (e.g. yamunanagar)"
                  required
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setError(null);
                    setSecuritySuccess(null);
                  }}
                  className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-xs font-medium rounded-lg text-slate-600"
                >
                  Back to Login
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 text-white hover:bg-blue-700 text-xs font-medium rounded-lg shadow"
                >
                  Confirm Identity
                </button>
              </div>
            </form>
          )}

          {/* Quick-select profiles for developers/inspectors */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <AlertCircle className="h-3 w-3" />
              System Demo Logins (Click to autofill)
            </h4>
            <div className="grid grid-cols-2 gap-2 text-left">
              <button
                type="button"
                onClick={() => handleQuickSelect('superadmin', 'password123')}
                className="p-2 border border-slate-100 hover:border-slate-300 hover:bg-slate-55 rounded text-left transition text-xs flex flex-col group bg-slate-50"
              >
                <span className="font-semibold text-slate-800 group-hover:text-blue-700 truncate">Super Admin</span>
                <span className="text-[10px] text-slate-400 font-mono">superadmin / pw123</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickSelect('admin', 'admin123')}
                className="p-2 border border-slate-100 hover:border-slate-300 hover:bg-slate-55 rounded text-left transition text-xs flex flex-col group bg-slate-50"
              >
                <span className="font-semibold text-slate-800 group-hover:text-blue-700 truncate">Admin Manager</span>
                <span className="text-[10px] text-slate-400 font-mono">admin / admin123</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickSelect('operator', 'operator123')}
                className="p-2 border border-slate-100 hover:border-slate-300 hover:bg-slate-55 rounded text-left transition text-xs flex flex-col group bg-slate-50"
              >
                <span className="font-semibold text-slate-800 group-hover:text-blue-700 truncate">Gate Operator</span>
                <span className="text-[10px] text-slate-400 font-mono">operator / op123</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickSelect('staff1', 'staff123')}
                className="p-2 border border-slate-105 hover:border-slate-300 hover:bg-slate-55 rounded text-left transition text-xs flex flex-col group bg-slate-50"
              >
                <span className="font-semibold text-slate-800 group-hover:text-blue-700 truncate">Scaling Staff</span>
                <span className="text-[10px] text-slate-400 font-mono">staff1 / staff123</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
