'use client';

import React, { useState } from 'react';
import { ArrowRight, Lock, Mail, Sparkles } from 'lucide-react';
import type { User } from '@/lib/types';
import { ROLE_META } from '@/lib/workflow';

interface LoginViewProps {
  accounts: User[];
  onLoggedIn: (user: User) => void;
}

export default function LoginView({ accounts, onLoggedIn }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeEmail, setActiveEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError(null);
    setLoading(true);
    setActiveEmail(loginEmail);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || 'Login failed.');
        return;
      }
      onLoggedIn(data.user);
    } catch {
      setError('Network error while signing in.');
    } finally {
      setLoading(false);
      setActiveEmail(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-[0_12px_48px_-12px_rgba(17,24,39,0.08)] ring-1 ring-black/[0.05] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Calm Editorial Sign In */}
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-10">
              <div className="w-10 h-10 rounded-xl bg-gray-900 text-amber-300 flex items-center justify-center font-bold text-sm tracking-tight">
                GU
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700">
                  Geeta University
                </div>
                <div className="text-sm font-semibold text-gray-900">
                  Event Approval Proforma
                </div>
              </div>
            </div>

            <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
              Sign in to your portal
            </h1>
            <p className="text-sm text-gray-500 mt-1.5 mb-8">
              Submit event proformas or review pending approvals from your desk.
            </p>

            {error && (
              <div className="mb-5 bg-rose-50 text-rose-700 text-xs font-medium rounded-xl px-4 py-3 ring-1 ring-rose-200/60">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  University Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@geeta.edu.in"
                    className="w-full rounded-xl bg-gray-50/80 ring-1 ring-gray-200 pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-900 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-gray-50/80 ring-1 ring-gray-200 pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-900 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 bg-gray-900 hover:bg-gray-800 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-xl transition cursor-pointer mt-2"
              >
                {loading && !activeEmail ? 'Signing in...' : 'Continue'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <p className="mt-10 text-[11px] text-gray-400">
            Convener → HOS → IIC → IQAC → PVC → VC
          </p>
        </div>

        {/* Right: Clean Role Switcher */}
        <div className="lg:col-span-6 bg-[#fafbfc] border-t lg:border-t-0 lg:border-l border-gray-100 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full mb-3">
              <Sparkles className="w-3 h-3" />
              Quick Role Access
            </div>
            <h2 className="text-base font-semibold text-gray-900">
              Choose an authority account
            </h2>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              Password for all demo accounts is{' '}
              <span className="font-mono text-gray-700 bg-gray-200/60 px-1.5 py-0.5 rounded">
                pass123
              </span>
            </p>

            <div className="space-y-2">
              {accounts.map((acc) => {
                const isThisLoading = loading && activeEmail === acc.email;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={loading}
                    onClick={() => void performLogin(acc.email, 'pass123')}
                    className="w-full text-left bg-white hover:bg-gray-50/80 ring-1 ring-black/[0.06] hover:ring-gray-300 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-gray-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {ROLE_META[acc.role].shortLabel.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900 truncate">
                            {isThisLoading ? 'Signing in...' : acc.name}
                          </span>
                          <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
                            {ROLE_META[acc.role].shortLabel}
                          </span>
                        </div>
                        <div className="text-xs text-gray-400 truncate">
                          {acc.email}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-700 group-hover:translate-x-0.5 transition shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
