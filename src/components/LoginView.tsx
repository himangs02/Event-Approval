'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import type { User } from '@/lib/types';
import { IconArrowLeft, IconArrowRight, IconEye, IconEyeOff, IconLock, IconMail } from './Icons';

interface LoginViewProps {
  onLoggedIn: (user: User) => void;
  heading?: string;
  subheading?: string;
}

type AuthMode = 'SIGN_IN' | 'FORGOT_REQUEST' | 'FORGOT_VERIFY';

const inputClass =
  'w-full rounded-[6px] bg-[#FFFFFF] border border-[#EAEAEA] pl-9 pr-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#A3A29E] focus:outline-none focus:border-[#111111] transition-colors';

const WORKFLOW_STAGES = [
  { step: '01', role: 'Convener', detail: 'Drafts & submits event proforma' },
  { step: '02', role: 'HOS', detail: 'Parallel review (any order)' },
  { step: '03', role: 'IIC', detail: 'Parallel review (any order)' },
  { step: '04', role: 'IQAC', detail: 'Parallel review (any order)' },
  { step: '05', role: 'PVC', detail: 'Approves after HOS, IIC & IQAC' },
  { step: '06', role: 'VC', detail: 'Final sign-off after PVC' },
];

export default function LoginView({
  onLoggedIn,
  heading = 'Sign in',
  subheading = 'Enter your university credentials to submit or review event proformas.',
}: LoginViewProps) {
  const [mode, setMode] = useState<AuthMode>('SIGN_IN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [hoveredStage, setHoveredStage] = useState<number | null>(null);

  useEffect(() => {
    if (hoveredStage !== null) return;
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % WORKFLOW_STAGES.length);
    }, 2400);
    return () => clearInterval(timer);
  }, [hoveredStage]);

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
    <div className="min-h-dvh w-full bg-[#FBFBFA] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Overview Panel */}
      <section className="hidden lg:flex lg:col-span-7 flex-col justify-between bg-[#F7F6F3] border-r border-[#EAEAEA] p-10 xl:p-16 relative overflow-hidden">
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, -56], y: [0, -56] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute -inset-[56px] opacity-75 bg-[linear-gradient(to_right,#dcdad2_1px,transparent_1px),linear-gradient(to_bottom,#dcdad2_1px,transparent_1px)] bg-[size:56px_56px]"
        />
        {/* Continuous horizontal & vertical grid beams */}
        <motion.div
          aria-hidden="true"
          initial={{ x: '-15vw' }}
          animate={{ x: '65vw' }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
          style={{ top: '168px' }}
          className="pointer-events-none absolute left-0 h-[1px] w-44 bg-gradient-to-r from-transparent via-[#111111]/40 to-transparent"
        />
        <motion.div
          aria-hidden="true"
          initial={{ x: '65vw' }}
          animate={{ x: '-15vw' }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear', delay: 1.5 }}
          style={{ top: '392px' }}
          className="pointer-events-none absolute left-0 h-[1px] w-52 bg-gradient-to-r from-transparent via-[#111111]/35 to-transparent"
        />
        <motion.div
          aria-hidden="true"
          initial={{ x: '-15vw' }}
          animate={{ x: '65vw' }}
          transition={{ duration: 6.2, repeat: Infinity, ease: 'linear', delay: 3 }}
          style={{ top: '616px' }}
          className="pointer-events-none absolute left-0 h-[1px] w-40 bg-gradient-to-r from-transparent via-[#111111]/35 to-transparent"
        />
        <motion.div
          aria-hidden="true"
          initial={{ y: '-20vh' }}
          animate={{ y: '110vh' }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear', delay: 0.8 }}
          style={{ left: '168px' }}
          className="pointer-events-none absolute top-0 w-[1px] h-44 bg-gradient-to-b from-transparent via-[#111111]/40 to-transparent"
        />
        <motion.div
          aria-hidden="true"
          initial={{ y: '110vh' }}
          animate={{ y: '-20vh' }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'linear', delay: 2.2 }}
          style={{ left: '448px' }}
          className="pointer-events-none absolute top-0 w-[1px] h-48 bg-gradient-to-b from-transparent via-[#111111]/35 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_45%,transparent_35%,#F7F6F3_96%)]"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[6px] bg-[#111111] text-[#FFFFFF] flex items-center justify-center font-mono text-xs font-semibold tracking-tight">
              GU
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#787774]">
                Geeta University
              </div>
              <div className="text-sm font-semibold text-[#111111]">
                Event Approval Portal
              </div>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-8 my-auto py-10 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3"
          >
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#787774]">
              Institutional Governance
            </div>
            <h2 className="font-editorial text-4xl xl:text-5xl font-medium text-[#111111] leading-[1.08]">
              Structured event approval from proposal to final sign-off.
            </h2>
            <p className="text-sm text-[#787774] leading-relaxed max-w-xl">
              Submit event proformas, track multi-stage endorsements, manage revisions, and print official approval dossiers in one place.
            </p>
          </motion.div>

          <div
            onMouseLeave={() => setHoveredStage(null)}
            className="grid grid-cols-2 xl:grid-cols-3 gap-3"
          >
            {WORKFLOW_STAGES.map((stage, idx) => {
              const isHighlighted =
                hoveredStage !== null ? hoveredStage === idx : activeStage === idx;
              return (
                <motion.div
                  key={stage.step}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: 0.08 + idx * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -2 }}
                  onMouseEnter={() => setHoveredStage(idx)}
                  className={`relative rounded-[8px] border p-4 space-y-1.5 transition-colors duration-300 ${
                    isHighlighted
                      ? 'bg-[#FFFFFF] border-[#111111]'
                      : 'bg-[#FFFFFF]/85 border-[#EAEAEA]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-[11px] transition-colors ${
                        isHighlighted ? 'text-[#111111] font-semibold' : 'text-[#787774]'
                      }`}
                    >
                      {stage.step}
                    </span>
                    <span className="text-xs font-semibold text-[#111111]">
                      {stage.role}
                    </span>
                  </div>
                  <div className="text-xs text-[#787774] leading-snug">
                    {stage.detail}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-[11px] text-[#787774] pt-4 border-t border-[#EAEAEA]">
          <span>Geeta University • Event Approval Proforma</span>
          <span>Encrypted Storage</span>
        </div>
      </section>

      {/* Right Sign-In Panel */}
      <section className="lg:col-span-5 bg-[#FFFFFF] flex flex-col justify-between p-6 sm:p-10 xl:p-14">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex lg:hidden items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[#111111] text-[#FFFFFF] flex items-center justify-center font-mono text-xs font-semibold">
              GU
            </div>
            <span className="text-xs font-semibold text-[#111111]">
              Geeta University
            </span>
          </Link>

          <div className="hidden lg:block text-[11px] font-medium uppercase tracking-[0.12em] text-[#787774]">
            Portal Access
          </div>
        </div>

        <main className="w-full max-w-md mx-auto my-auto py-10 animate-enter">
          {mode === 'SIGN_IN' && (
            <>
              <h1 className="font-editorial text-3xl sm:text-4xl text-[#111111] font-medium">
                {heading}
              </h1>
              <p className="text-sm text-[#787774] mt-2 mb-8 leading-relaxed">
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
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#787774] hover:text-[#111111] transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <IconEyeOff className="w-4 h-4" />
                      ) : (
                        <IconEye className="w-4 h-4" />
                      )}
                    </button>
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
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#787774] hover:text-[#111111] transition-colors cursor-pointer"
                    >
                      {showNewPassword ? (
                        <IconEyeOff className="w-4 h-4" />
                      ) : (
                        <IconEye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#2F3437] mb-1.5">
                    Confirm password
                  </label>
                  <div className="relative">
                    <IconLock className="w-4 h-4 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#787774] hover:text-[#111111] transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <IconEyeOff className="w-4 h-4" />
                      ) : (
                        <IconEye className="w-4 h-4" />
                      )}
                    </button>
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
        </main>

        <footer className="flex items-center justify-between text-[11px] text-[#787774] pt-4 border-t border-[#EAEAEA]">
          <span>Need access? Contact Portal Administrator</span>
          <span>Geeta University</span>
        </footer>
      </section>
    </div>
  );
}
