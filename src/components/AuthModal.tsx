import React, { useState } from 'react';
import { CheckCircle2, Mail, X } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase.ts';
import type { CustomerProfile, RegistrationField } from '../shared/types.ts';

interface AuthModalProps {
  initialMode?: 'login' | 'register';
  reasonMessage?: string;
  registrationFields: RegistrationField[];
  onClose: () => void;
  onAuthenticated: (payload: { token: string; user: CustomerProfile; isFirebase: boolean }) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode = 'register',
  reasonMessage,
  registrationFields,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(null);
  const [previewNote, setPreviewNote] = useState<string | null>(null);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithGoogle();
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'গুগল লগইন সম্পন্ন হয়নি।');
      onAuthenticated({ token: idToken, user: data.user, isFirebase: true });
      onClose();
    } catch (err) {
      console.error('Google sign in error:', err);
      setError('গুগল লগইন সম্পন্ন করা যায়নি। চাইলে ইমেইল OTP দিয়ে রেজিস্ট্রেশন করুন।');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('আগে আপনার ইমেইল ঠিকানা লিখুন।');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), purpose: 'register' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'OTP পাঠানো যায়নি।');
      setOtpSent(true);
      setInfo(data.message);
      setDevPreviewOtp(data.devPreviewOtp || null);
      setPreviewNote(data.previewNote || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP পাঠাতে সমস্যা হয়েছে।');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'লগইন হয়নি।');
      onAuthenticated({ token: data.token, user: data.user, isFirebase: false });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লগইন করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!otpSent) {
      setError('প্রথমে "OTP পাঠান" বাটনে ক্লিক করে ইমেইল ভেরিফিকেশন কোড নিন।');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          otp: otp.trim(),
          customFields: customValues,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'রেজিস্ট্রেশন হয়নি।');
      onAuthenticated({ token: data.token, user: data.user, isFirebase: false });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'রেজিস্ট্রেশন করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 overflow-hidden my-6">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {mode === 'register' ? 'নতুন অ্যাকাউন্ট খুলুন' : 'অ্যাকাউন্টে লগইন করুন'}
            </h2>
            {reasonMessage && (
              <p className="text-xs text-emerald-700 mt-0.5">{reasonMessage}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              রেজিস্ট্রেশন (OTP)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              লগইন করুন
            </button>
          </div>

          {/* Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <span className="font-display font-bold text-emerald-700">G</span>
            গুগল অ্যাকাউন্ট দিয়ে দ্রুত চালিয়ে যান
          </button>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>অথবা ইমেইল ব্যবহার করুন</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          {info && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{info}</span>
              </div>
              {devPreviewOtp && (
                <div className="pt-1">
                  প্রিভিউ OTP কোড:{' '}
                  <span className="font-mono font-bold text-sm tracking-widest text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">
                    {devPreviewOtp}
                  </span>
                </div>
              )}
              {previewNote && <p className="text-[11px] text-emerald-700/80">{previewNote}</p>}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">ইমেইল</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">পাসওয়ার্ড</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? 'লগইন হচ্ছে...' : 'লগইন করুন'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              {/* Email + OTP Sender */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ইমেইল ঠিকানা <span className="text-rose-600">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={sendingOtp}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {sendingOtp ? 'পাঠানো হচ্ছে...' : otpSent ? 'পুনরায় পাঠান' : 'OTP পাঠান'}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ৬-ডিজিট ইমেইল OTP কোড <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50/40 font-mono tracking-[0.4em] text-center text-base font-bold focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="নতুন পাসওয়ার্ড দিন"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>

              {/* Admin-Customizable Dynamic Registration Fields */}
              <div className="pt-2 border-t border-slate-100 space-y-3.5">
                {registrationFields.map((field) => (
                  <div key={field.id}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {field.labelBn}{' '}
                      {field.required && <span className="text-rose-600">*</span>}
                    </label>
                    {field.fieldType === 'textarea' ? (
                      <textarea
                        rows={2}
                        required={field.required}
                        placeholder={field.placeholderBn}
                        value={customValues[field.fieldKey] || ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                      />
                    ) : field.fieldType === 'select' ? (
                      <select
                        required={field.required}
                        value={customValues[field.fieldKey] || ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                      >
                        <option value="">{field.placeholderBn || 'নির্বাচন করুন'}</option>
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.fieldType}
                        required={field.required}
                        placeholder={field.placeholderBn}
                        value={customValues[field.fieldKey] || ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? 'রেজিস্ট্রেশন সম্পন্ন হচ্ছে...' : 'ভেরিফাই ও রেজিস্ট্রেশন সম্পন্ন করুন'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
