'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Role, User } from '@/lib/types';
import { ALL_ROLES, ROLE_META } from '@/lib/workflow';
import {
  IconArrowLeft,
  IconCheck,
  IconKey,
  IconLock,
  IconLogOut,
  IconSearch,
  IconSettings,
  IconTrash,
  IconUserPlus,
} from './Icons';

interface AdminPortalViewProps {
  currentUser: User;
  onLogout: () => void;
}

type AdminTab = 'ACCOUNTS' | 'SMTP';

const inputClass =
  'w-full rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] px-3 py-2 text-sm text-[#111111] placeholder:text-[#A3A29E] focus:outline-none focus:border-[#111111] transition-colors';

const labelClass = 'block text-xs font-medium text-[#2F3437] mb-1.5';

export default function AdminPortalView({
  currentUser,
  onLogout,
}: AdminPortalViewProps) {
  const [tab, setTab] = useState<AdminTab>('ACCOUNTS');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filter
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'ALL'>('ALL');

  // Add account form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<Role>('HOS');
  const [newDesignation, setNewDesignation] = useState('');
  const [newDepartment, setNewDepartment] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [creating, setCreating] = useState(false);

  // Inline password reset & delete confirmation
  const [resetTargetId, setResetTargetId] = useState<number | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetting, setResetting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  // SMTP Settings
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('');
  const [hasSmtpPass, setHasSmtpPass] = useState(false);
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [smtpLocked, setSmtpLocked] = useState(true);

  const loadUsers = useCallback(async () => {
    const res = await fetch('/api/admin/users', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { users: User[] };
      setUsers(data.users);
    }
  }, []);

  const loadSmtp = useCallback(async () => {
    const res = await fetch('/api/admin/smtp', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as {
        settings: {
          host: string;
          port: number;
          secure: boolean;
          user: string;
          fromEmail: string;
          hasPassword: boolean;
        };
      };
      setSmtpHost(data.settings.host);
      setSmtpPort(String(data.settings.port || 587));
      setSmtpSecure(data.settings.secure);
      setSmtpUser(data.settings.user);
      setSmtpFrom(data.settings.fromEmail);
      setHasSmtpPass(data.settings.hasPassword);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        await Promise.all([loadUsers(), loadSmtp()]);
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadUsers, loadSmtp]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.designation.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, search]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          role: newRole,
          designation: newDesignation,
          department: newDepartment,
          password: newPassword,
        }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || 'Failed to add account.');
        return;
      }
      setUsers((prev) => [...prev, data.user!]);
      setNewName('');
      setNewEmail('');
      setNewDesignation('');
      setNewDepartment('');
      setNewPassword('');
      setShowAddForm(false);
      setNotice(`Added ${data.user.name} (${ROLE_META[data.user.role].shortLabel}).`);
    } catch {
      setError('Connection failed while adding account.');
    } finally {
      setCreating(false);
    }
  };

  const handleResetPassword = async (id: number) => {
    setError(null);
    setNotice(null);
    if (resetPasswordValue.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setResetting(true);
    try {
      const res = await fetch(`/api/admin/users/${id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: resetPasswordValue }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Failed to reset password.');
        return;
      }
      setResetTargetId(null);
      setResetPasswordValue('');
      setNotice('Password has been reset.');
    } catch {
      setError('Connection failed while resetting password.');
    } finally {
      setResetting(false);
    }
  };

  const handleDeleteUser = async (id: number) => {
    setError(null);
    setNotice(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Failed to remove account.');
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setConfirmDeleteId(null);
      setNotice('Account removed.');
    } catch {
      setError('Connection failed while removing account.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSavingSmtp(true);
    try {
      const res = await fetch('/api/admin/smtp', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: smtpHost,
          port: Number(smtpPort) || 587,
          secure: smtpSecure,
          user: smtpUser,
          pass: smtpPass,
          fromEmail: smtpFrom,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Failed to save SMTP settings.');
        return;
      }
      setSmtpPass('');
      setHasSmtpPass(true);
      setSmtpLocked(true);
      setNotice('SMTP settings saved and locked.');
    } catch {
      setError('Connection failed while saving SMTP settings.');
    } finally {
      setSavingSmtp(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#FBFBFA]">
      <header className="sticky top-0 z-30 backdrop-blur-sm bg-[#FBFBFA]/90 border-b border-[#EAEAEA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-[6px] bg-[#111111] text-[#FFFFFF] flex items-center justify-center font-mono font-semibold text-xs">
              GU
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-[#111111]">
                Geeta University
              </span>
              <span className="hidden sm:inline text-xs text-[#787774]">
                / Admin Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F3437] hover:text-[#111111] bg-[#FFFFFF] hover:bg-[#F7F6F3] border border-[#EAEAEA] px-3 py-1.5 rounded-[6px] transition-colors"
            >
              <IconArrowLeft className="w-3.5 h-3.5" />
              Event Portal
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F3437] hover:text-[#111111] bg-[#FFFFFF] hover:bg-[#F7F6F3] border border-[#EAEAEA] px-3 py-1.5 rounded-[6px] transition-colors cursor-pointer"
            >
              <IconLogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-12 space-y-8 animate-enter">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#787774] mb-1.5">
              Administration • {currentUser.name}
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#111111]">
              Heads &amp; Portal Access
            </h1>
            <p className="text-sm text-[#787774] mt-1.5">
              Add or remove approval heads, reset credentials, and configure SMTP for OTP delivery.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setNotice(null);
                setTab('ACCOUNTS');
              }}
              className={`px-3.5 py-2 rounded-[6px] text-xs font-medium transition-colors cursor-pointer ${
                tab === 'ACCOUNTS'
                  ? 'bg-[#111111] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#2F3437] border border-[#EAEAEA] hover:bg-[#F7F6F3]'
              }`}
            >
              Accounts ({users.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setNotice(null);
                setTab('SMTP');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] text-xs font-medium transition-colors cursor-pointer ${
                tab === 'SMTP'
                  ? 'bg-[#111111] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#2F3437] border border-[#EAEAEA] hover:bg-[#F7F6F3]'
              }`}
            >
              <IconSettings className="w-3.5 h-3.5" />
              SMTP Settings
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-[#FDEBEC] border border-[#F6D2D4] text-[#9F2F2D] text-xs font-medium rounded-[6px] px-4 py-3">
            {error}
          </div>
        )}

        {notice && (
          <div className="bg-[#EDF3EC] border border-[#D4E5D2] text-[#346538] text-xs font-medium rounded-[6px] px-4 py-3">
            {notice}
          </div>
        )}

        {tab === 'ACCOUNTS' && (
          <div className="space-y-6">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-64">
                  <IconSearch className="w-3.5 h-3.5 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, email, department..."
                    className="w-full rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] pl-8 pr-3 py-1.5 text-xs text-[#111111] placeholder:text-[#A3A29E] focus:outline-none focus:border-[#111111]"
                  />
                </div>

                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as Role | 'ALL')}
                  className="rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] px-3 py-1.5 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  <option value="ALL">All roles</option>
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center gap-1.5 bg-[#111111] hover:bg-[#2F3437] active:scale-[0.98] text-[#FFFFFF] text-xs font-medium px-3.5 py-2 rounded-[6px] transition cursor-pointer"
              >
                <IconUserPlus className="w-3.5 h-3.5" />
                {showAddForm ? 'Close form' : 'Add head / account'}
              </button>
            </div>

            {/* Add Account Form */}
            {showAddForm && (
              <form
                onSubmit={handleCreateUser}
                className="bg-[#FFFFFF] border border-[#EAEAEA] rounded-[8px] p-6 space-y-4"
              >
                <div className="text-sm font-semibold text-[#111111]">
                  New Authority / Head Account
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Full name *</label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Dr. Meera Nair"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>University email *</label>
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="meera.nair@geeta.edu.in"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Role *</label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as Role)}
                      className={inputClass}
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_META[r].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Designation *</label>
                    <input
                      type="text"
                      required
                      value={newDesignation}
                      onChange={(e) => setNewDesignation(e.target.value)}
                      placeholder="Head of School"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Department / School *</label>
                    <input
                      type="text"
                      required
                      value={newDepartment}
                      onChange={(e) => setNewDepartment(e.target.value)}
                      placeholder="School of Management"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Initial password *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-3.5 py-2 rounded-[6px] border border-[#EAEAEA] text-xs font-medium text-[#2F3437] hover:bg-[#F7F6F3] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-1.5 bg-[#111111] hover:bg-[#2F3437] disabled:opacity-50 text-[#FFFFFF] text-xs font-medium px-4 py-2 rounded-[6px] cursor-pointer"
                  >
                    <IconCheck className="w-3.5 h-3.5" />
                    {creating ? 'Adding...' : 'Create account'}
                  </button>
                </div>
              </form>
            )}

            {/* Accounts List */}
            {loading ? (
              <div className="bg-[#FFFFFF] border border-[#EAEAEA] rounded-[8px] p-12 text-center text-xs text-[#787774]">
                Loading accounts...
              </div>
            ) : (
              <div className="bg-[#FFFFFF] border border-[#EAEAEA] rounded-[8px] divide-y divide-[#EAEAEA]">
                {filteredUsers.length === 0 ? (
                  <div className="p-12 text-center text-xs text-[#787774]">
                    No accounts match your filter.
                  </div>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = u.id === currentUser.id;
                    const isResettingThis = resetTargetId === u.id;
                    const isConfirmingDelete = confirmDeleteId === u.id;

                    return (
                      <div key={u.id} className="p-4 sm:p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[#111111]">
                                {u.name}
                              </span>
                              <span className="text-[10px] uppercase tracking-[0.06em] font-semibold px-2 py-0.5 rounded-full bg-[#F7F6F3] text-[#2F3437] border border-[#EAEAEA]">
                                {ROLE_META[u.role].shortLabel}
                              </span>
                              {isSelf && (
                                <span className="text-[10px] font-medium text-[#787774]">
                                  (You)
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#787774] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                              <span className="font-mono text-[#2F3437]">{u.email}</span>
                              <span>•</span>
                              <span>{u.designation}</span>
                              <span>•</span>
                              <span>{u.department}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setResetPasswordValue('');
                                setResetTargetId(isResettingThis ? null : u.id);
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F3437] hover:text-[#111111] bg-[#FFFFFF] hover:bg-[#F7F6F3] border border-[#EAEAEA] px-3 py-1.5 rounded-[6px] transition-colors cursor-pointer"
                            >
                              <IconKey className="w-3.5 h-3.5" />
                              Reset password
                            </button>

                            {!isSelf && !isConfirmingDelete && (
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTargetId(null);
                                  setConfirmDeleteId(u.id);
                                }}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9F2F2D] bg-[#FDEBEC] hover:bg-[#FADADB] border border-[#F6D2D4] px-3 py-1.5 rounded-[6px] transition-colors cursor-pointer"
                              >
                                <IconTrash className="w-3.5 h-3.5" />
                                Remove
                              </button>
                            )}

                            {!isSelf && isConfirmingDelete && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={deleting}
                                  onClick={() => void handleDeleteUser(u.id)}
                                  className="text-xs font-medium text-[#FFFFFF] bg-[#9F2F2D] hover:bg-[#842523] px-3 py-1.5 rounded-[6px] cursor-pointer"
                                >
                                  {deleting ? 'Removing...' : 'Confirm remove'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-xs font-medium text-[#2F3437] bg-[#FFFFFF] border border-[#EAEAEA] px-2.5 py-1.5 rounded-[6px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {isResettingThis && (
                          <div className="pt-3 border-t border-[#EAEAEA] flex flex-wrap items-center gap-2.5">
                            <input
                              type="password"
                              minLength={6}
                              value={resetPasswordValue}
                              onChange={(e) => setResetPasswordValue(e.target.value)}
                              placeholder="Enter new password (min 6 chars)"
                              className="w-full sm:w-72 rounded-[6px] bg-[#FBFBFA] border border-[#EAEAEA] px-3 py-1.5 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                            />
                            <button
                              type="button"
                              disabled={resetting}
                              onClick={() => void handleResetPassword(u.id)}
                              className="bg-[#111111] hover:bg-[#2F3437] disabled:opacity-50 text-[#FFFFFF] text-xs font-medium px-3.5 py-1.5 rounded-[6px] cursor-pointer"
                            >
                              {resetting ? 'Saving...' : 'Save password'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetId(null);
                                setResetPasswordValue('');
                              }}
                              className="text-xs text-[#787774] hover:text-[#111111] px-2 py-1.5 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'SMTP' && (
          <form
            onSubmit={handleSaveSmtp}
            className="bg-[#FFFFFF] border border-[#EAEAEA] rounded-[8px] p-6 sm:p-8 max-w-2xl space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[#111111]">
                  SMTP Configuration for OTP Emails
                </h2>
                <p className="text-xs text-[#787774] mt-1 leading-relaxed">
                  Used to deliver 6-digit verification codes when users click Forgot Password. Unlock to edit.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setSmtpLocked((prev) => !prev);
                }}
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-[6px] border transition-colors cursor-pointer shrink-0 ${
                  smtpLocked
                    ? 'bg-[#F7F6F3] text-[#111111] border-[#EAEAEA] hover:bg-[#EFEFED]'
                    : 'bg-[#FBF3DB] text-[#956400] border-[#EFE3BE] hover:bg-[#F5E9C3]'
                }`}
              >
                <IconLock className="w-3.5 h-3.5" />
                {smtpLocked ? 'Unlock to edit' : 'Lock'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>SMTP host *</label>
                <input
                  type="text"
                  required
                  disabled={smtpLocked}
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  placeholder="smtp.gmail.com"
                  className={`${inputClass} disabled:bg-[#F7F6F3] disabled:text-[#787774] disabled:cursor-not-allowed`}
                />
              </div>
              <div>
                <label className={labelClass}>Port *</label>
                <input
                  type="number"
                  required
                  disabled={smtpLocked}
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(e.target.value)}
                  placeholder="587"
                  className={`${inputClass} disabled:bg-[#F7F6F3] disabled:text-[#787774] disabled:cursor-not-allowed`}
                />
              </div>
              <div>
                <label className={labelClass}>SMTP username *</label>
                <input
                  type="text"
                  required
                  disabled={smtpLocked}
                  value={smtpUser}
                  onChange={(e) => setSmtpUser(e.target.value)}
                  placeholder="himangshu.intern@geetauniversity.edu.in"
                  className={`${inputClass} disabled:bg-[#F7F6F3] disabled:text-[#787774] disabled:cursor-not-allowed`}
                />
              </div>
              <div>
                <label className={labelClass}>
                  SMTP password {hasSmtpPass ? '(saved • leave blank to keep)' : '*'}
                </label>
                <input
                  type="password"
                  required={!hasSmtpPass}
                  disabled={smtpLocked}
                  value={smtpPass}
                  onChange={(e) => setSmtpPass(e.target.value)}
                  placeholder={hasSmtpPass ? '••••••••••••••••' : 'App password'}
                  className={`${inputClass} disabled:bg-[#F7F6F3] disabled:text-[#787774] disabled:cursor-not-allowed`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>From email address</label>
                <input
                  type="email"
                  disabled={smtpLocked}
                  value={smtpFrom}
                  onChange={(e) => setSmtpFrom(e.target.value)}
                  placeholder="himangshu.intern@geetauniversity.edu.in"
                  className={`${inputClass} disabled:bg-[#F7F6F3] disabled:text-[#787774] disabled:cursor-not-allowed`}
                />
              </div>
            </div>

            <label
              className={`inline-flex items-center gap-2 text-xs text-[#2F3437] ${
                smtpLocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                disabled={smtpLocked}
                checked={smtpSecure}
                onChange={(e) => setSmtpSecure(e.target.checked)}
                className="rounded border-[#EAEAEA]"
              />
              Use implicit TLS/SSL (typically port 465)
            </label>

            {!smtpLocked && (
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingSmtp}
                  className="inline-flex items-center gap-1.5 bg-[#111111] hover:bg-[#2F3437] active:scale-[0.98] disabled:opacity-50 text-[#FFFFFF] text-xs font-medium px-4 py-2.5 rounded-[6px] transition cursor-pointer"
                >
                  <IconCheck className="w-3.5 h-3.5" />
                  {savingSmtp ? 'Saving...' : 'Save SMTP settings'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSmtpLocked(true);
                    void loadSmtp();
                  }}
                  className="px-3.5 py-2.5 rounded-[6px] border border-[#EAEAEA] text-xs font-medium text-[#2F3437] hover:bg-[#F7F6F3] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        )}
      </main>
    </div>
  );
}
