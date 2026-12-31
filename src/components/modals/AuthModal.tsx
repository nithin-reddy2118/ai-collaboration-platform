import React, { useState } from 'react';
import { User, X, Check, Sparkles, LogIn, UserPlus } from 'lucide-react';
import type { User as UserType } from '../../types/index.ts';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: UserType[];
  currentUser: UserType | null;
  onSwitchUser: (userId: string) => Promise<void>;
  onLoginCustom: (email: string) => Promise<void>;
  onSignupCustom: (name: string, email: string) => Promise<void>;
  onRequestOtp: (email: string) => Promise<{ success: boolean; status: 'OTP_SENT'; expiresAt: string }>;
  onVerifyOtp: (email: string, otp: string, name?: string) => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  users,
  currentUser,
  onSwitchUser,
  onRequestOtp,
  onVerifyOtp,
}) => {
  const [tab, setTab] = useState<'demo' | 'custom'>('demo');
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [otpStep, setOtpStep] = useState<'email' | 'verify'>('email');
  const [otpCode, setOtpCode] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const resetOtpFlow = () => {
    setOtpStep('email');
    setOtpCode('');
    setStatusMessage('');
    setErrorMessage('');
  };

  const handleClose = () => {
    resetOtpFlow();
    onClose();
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = customEmail.trim();
    if (!email) return;
    setIsSubmitting(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await onRequestOtp(email);
      setOtpStep('verify');
      setOtpCode('');
      setStatusMessage('OTP sent to your Gmail. Enter the 6-digit code below (expires in 5 minutes).');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = customEmail.trim();
    const code = otpCode.trim();
    if (!email || !code) return;
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await onVerifyOtp(email, code, customName.trim() || undefined);
      resetOtpFlow();
      setCustomName('');
      setCustomEmail('');
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Invalid OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl light:border-slate-300 light:bg-white space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 light:border-slate-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-400" />
            <h3 className="text-base font-bold text-white light:text-slate-900">
              User Account & Demo Profiles
            </h3>
          </div>
          <button onClick={handleClose} className="rounded p-1 text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs font-semibold light:border-slate-200 light:bg-slate-100">
          <button
            onClick={() => setTab('demo')}
            className={`flex-1 py-1.5 rounded-lg transition-colors ${
              tab === 'demo' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white light:text-slate-600'
            }`}
          >
            1-Click Demo Profiles
          </button>
          <button
            onClick={() => setTab('custom')}
            className={`flex-1 py-1.5 rounded-lg transition-colors ${
              tab === 'custom' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white light:text-slate-600'
            }`}
          >
            Gmail OTP Sign In
          </button>
        </div>

        {tab === 'demo' && (
          <div className="space-y-2.5">
            <p className="text-xs text-slate-400">
              Select any pre-configured persona to test different permissions and room roles:
            </p>
            {users.map((u) => {
              const isCurrent = currentUser?.id === u.id;
              return (
                <button
                  key={u.id}
                  onClick={async () => {
                    await onSwitchUser(u.id);
                    handleClose();
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-xs transition-colors ${
                    isCurrent
                      ? 'border-blue-500 bg-blue-600/15 text-blue-300'
                      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 light:border-slate-200 light:bg-slate-50 light:text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 font-bold text-white text-xs">
                      {u.initials}
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-slate-100 light:text-slate-900">{u.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono capitalize">
                        {u.role} · {u.email}
                      </p>
                    </div>
                  </div>
                  {isCurrent && <Check className="h-4 w-4 text-blue-400" />}
                </button>
              );
            })}
          </div>
        )}

        {tab === 'custom' && otpStep === 'email' && (
          <form onSubmit={handleSendOtp} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 light:text-slate-700">
                Full Name (Optional)
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Jordan Smith"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-100 focus:outline-hidden focus:border-blue-500 light:border-slate-300 light:bg-slate-50 light:text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 light:text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-100 focus:outline-hidden focus:border-blue-500 light:border-slate-300 light:bg-slate-50 light:text-slate-900"
              />
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300 light:text-red-700">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !customEmail.trim()}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {isSubmitting ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        )}

        {tab === 'custom' && otpStep === 'verify' && (
          <form onSubmit={handleVerifySubmit} className="space-y-3.5">
            {statusMessage && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 light:text-emerald-700">
                {statusMessage}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 light:text-slate-700">
                6-Digit OTP for <span className="font-mono">{customEmail}</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-center font-mono text-sm tracking-[0.4em] text-slate-100 focus:outline-hidden focus:border-blue-500 light:border-slate-300 light:bg-slate-50 light:text-slate-900"
              />
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300 light:text-red-700">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || otpCode.length !== 6}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {isSubmitting ? 'Verifying...' : 'Verify & Login'}
            </button>

            <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={resetOtpFlow}
                disabled={isSubmitting}
                className="hover:text-white light:hover:text-slate-900"
              >
                Change email
              </button>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={isSubmitting}
                className="text-blue-400 hover:text-blue-300 light:text-blue-600"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
