'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { User } from '@/lib/types';
import { ROLE_META } from '@/lib/workflow';
import LoginView from '@/components/LoginView';
import AdminPortalView from '@/components/AdminPortalView';

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = (await res.json()) as { user: User | null };
        if (active) setUser(data.user);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#FBFBFA] flex items-center justify-center text-xs font-medium text-[#787774]">
        Loading Admin Portal...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        onLoggedIn={(u) => setUser(u)}
        heading="Admin Portal"
        subheading="Sign in with an administrator account to manage heads, reset passwords, and configure SMTP."
        showAdminLink={false}
      />
    );
  }

  if (user.role !== 'ADMIN') {
    return (
      <div className="min-h-dvh bg-[#FBFBFA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#EAEAEA] rounded-[8px] p-8 space-y-4">
          <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#9F2F2D]">
            Restricted Area
          </div>
          <h1 className="font-editorial text-2xl font-medium text-[#111111]">
            Administrator access required
          </h1>
          <p className="text-sm text-[#787774] leading-relaxed">
            You are currently signed in as <span className="text-[#111111] font-medium">{user.name}</span> ({ROLE_META[user.role].shortLabel}). Only Portal Administrators can access this page.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <Link
              href="/"
              className="bg-[#111111] hover:bg-[#2F3437] text-[#FFFFFF] text-xs font-medium px-4 py-2 rounded-[6px] transition-colors"
            >
              Return to Portal
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="bg-[#FFFFFF] hover:bg-[#F7F6F3] text-[#2F3437] border border-[#EAEAEA] text-xs font-medium px-4 py-2 rounded-[6px] cursor-pointer transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <AdminPortalView currentUser={user} onLogout={handleLogout} />;
}
