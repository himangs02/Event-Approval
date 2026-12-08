'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { User } from '@/lib/types';
import { IconArrowLeft, IconArrowRight, IconLock, IconMail } from './Icons';

interface LoginViewProps {
  onLoggedIn: (user: User) => void;
  heading?: string;
  subheading?: string;
  showAdminLink?: boolean;
}

type AuthMode = 'SIGN_IN' | 'FORGOT_REQUEST' | 'FORGOT_VERIFY';

const inputClass =
  'w-full rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] pl-9 pr-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#A3A29E] focus:outline-none focus:border-[#111111] transition-colors';

export default function LoginView({
  onLoggedIn,
  heading = 'Sign in',
  subheading = 'Enter your university credentials to submit or review event proformas.',
  showAdminLink = true,
}: LoginViewProps) {
  const [mode, setMode] = useState<AuthMode>('SIGN_IN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || 'Invalid email or password.');
        return;
      }
      onLoggedIn(data.user);
    } catch {
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to send verification code.');
        return;
      }
      setNotice(data.message || 'Verification code sent to your email.');
      setMode('FORGOT_VERIFY');
    } catch {
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to reset password.');
        return;
      }
      setPassword('');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice(data.message || 'Password updated. Sign in with your new password.');
      setMode('SIGN_IN');
    } catch {
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#FBFBFA] flex flex-col justify-between px-4 py-8 sm:px-8">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-[6px] bg-[#111111] text-[#FFFFFF] flex items-center justify-center font-mono text-xs font-semibold tracking-tight">
            GU
          </div>
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#787774]">
              Geeta University
            </div>
            <div className="text-xs font-semibold text-[#111111]">
              Event Approval Portal
            </div>
          </div>
        </Link>

        {showAdminLink && (
          <Link
            href="/admin"
            className="text-xs font-medium text-[#787774] hover:text-[#111111] transition-colors"
          >
            Admin Portal
          </Link>
        )}
      </div>

      <main className="w-full max-w-md mx-auto my-auto py-10 animate-enter">
        <div className="bg-[#FFFFFF] border border-[#EAEAEA] rounded-[10px] p-7 sm:p-9">
          {mode === 'SIGN_IN' && (
            <>
              <h1 className="font-editorial text-3xl text-[#111111] font-medium">
                {heading}
              </h1>
              <p className="text-sm text-[#787774] mt-2 mb-7 leading-relaxed">
                {subheading}
              </p>

              {error && (
                <div className="mb-5 bg-[#FDEBEC] border border-[#F6D2D4] text-[#9F2F2D] text-xs font-medium rounded-[6px] px-3.5 py-2.5">
                  {error}
                </div>
              )}

              {notice && (
                <div className="mb-5 bg-[#EDF3EC] border border-[#D4E5D2] text-[#346538] text-xs font-medium rounded-[6px] px-3.5 py-2.5">
                  {notice}
                </div>
              )}

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#2F3437] mb-1.5">
                    University email
                  </label>
                  <div className="relative">
                    <IconMail className="w-4 h-4 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@geeta.edu.in"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-[#2F3437]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        setMode('FORGOT_REQUEST');
                      }}
                      className="text-xs font-medium text-[#787774] hover:text-[#111111] transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <IconLock className="w-4 h-4 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={inputClass}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#111111] hover:bg-[#2F3437] active:scale-[0.98] disabled:opacity-50 text-[#FFFFFF] text-sm font-medium py-2.5 rounded-[6px] transition cursor-pointer mt-2"
                >
                  {loading ? 'Signing in...' : 'Continue'}
                  <IconArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}

          {mode === 'FORGOT_REQUEST' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setMode('SIGN_IN');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#787774] hover:text-[#111111] mb-5 cursor-pointer transition-colors"
              >
                <IconArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>

              <h1 className="font-editorial text-3xl text-[#111111] font-medium">
                Reset password
              </h1>
              <p className="text-sm text-[#787774] mt-2 mb-7 leading-relaxed">
                Enter your registered university email. We will send a 6-digit OTP via SMTP.
              </p>

              {error && (
                <div className="mb-5 bg-[#FDEBEC] border border-[#F6D2D4] text-[#9F2F2D] text-xs font-medium rounded-[6px] px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#2F3437] mb-1.5">
                    University email
                  </label>
                  <div className="relative">
                    <IconMail className="w-4 h-4 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@geeta.edu.in"
                      className={inputClass}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#111111] hover:bg-[#2F3437] active:scale-[0.98] disabled:opacity-50 text-[#FFFFFF] text-sm font-medium py-2.5 rounded-[6px] transition cursor-pointer"
                >
                  {loading ? 'Sending OTP...' : 'Send verification code'}
                  <IconArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}

          {mode === 'FORGOT_VERIFY' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setMode('FORGOT_REQUEST');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#787774] hover:text-[#111111] mb-5 cursor-pointer transition-colors"
              >
                <IconArrowLeft className="w-3.5 h-3.5" />
                Change email
              </button>

              <h1 className="font-editorial text-3xl text-[#111111] font-medium">
                Verify OTP
              </h1>
              <p className="text-sm text-[#787774] mt-2 mb-6 leading-relaxed">
                Enter the 6-digit code sent to <span className="text-[#111111] font-medium">{email}</span> and choose a new password.
              </p>

              {error && (
                <div className="mb-5 bg-[#FDEBEC] border border-[#F6D2D4] text-[#9F2F2D] text-xs font-medium rounded-[6px] px-3.5 py-2.5">
                  {error}
                </div>
              )}

              {notice && (
                <div className="mb-5 bg-[#EDF3EC] border border-[#D4E5D2] text-[#346538] text-xs font-medium rounded-[6px] px-3.5 py-2.5">
                  {notice}
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#2F3437] mb-1.5">
                    6-digit verification code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] px-3.5 py-2.5 text-center font-mono text-base tracking-[0.3em] text-[#111111] placeholder:text-[#D1D0CC] focus:outline-none focus:border-[#111111] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#2F3437] mb-1.5">
                    New password
                  </label>
                  <div className="relative">
                    <IconLock className="w-4 h-4 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2" />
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

                <div>
                  <label className="block text-xs font-medium text-[#2F3437] mb-1.5">
                    Confirm password
                  </label>
                  <div className="relative">
                    <IconLock className="w-4 h-4 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className={inputClass}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#111111] hover:bg-[#2F3437] active:scale-[0.98] disabled:opacity-50 text-[#FFFFFF] text-sm font-medium py-2.5 rounded-[6px] transition cursor-pointer"
                >
                  {loading ? 'Updating password...' : 'Reset password'}
                  <IconArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </main>

      <footer className="max-w-md w-full mx-auto pb-2 flex items-center justify-between text-[11px] text-[#787774]">
        <span>Convener → HOS → IIC → IQAC → PVC → VC</span>
        <span>Geeta University</span>
      </footer>
    </div>
  );
}
