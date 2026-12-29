import { useState } from 'react';
import Modal from '../../components/Modal';
import { IconCheck, IconEye, IconEyeOff, IconLoader } from '../../components/Icons';
import { supabase } from '../../lib/supabase';
import { getPasswordStrength } from '../../lib/security';

export default function PasswordResetModal({ onClose }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (strength.score < 2) {
      setError('Password is too weak. Add uppercase letters, numbers, or symbols.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { error: updErr } = await supabase.auth.updateUser({ password });
      if (updErr) throw updErr;
      setDone(true);
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} labelledBy="reset-pwd-title" closedBy="closerequest" className="w-full max-w-md">
      <div className="bg-white rounded-3xl shadow-2xl p-8">
        {done ? (
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
              <IconCheck className="w-8 h-8" />
            </div>
            <h1 id="reset-pwd-title" className="text-[20px] font-bold text-slate-900 mb-2">
              Password Updated!
            </h1>
            <p className="text-[13px] text-slate-500 mb-6">
              Your password has been updated. You can continue using Eqovely right away.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl"
            >
              Continue
            </button>
          </div>
        ) : (
          <>
            <h1 id="reset-pwd-title" className="text-[22px] font-bold text-slate-900 mb-1">
              Set New Password
            </h1>
            <p className="text-[13px] text-slate-500 mb-5">Choose a strong password for your account.</p>

            {error && (
              <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-[13px] text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reset-pwd" className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                  New Password *
                </label>
                <div className="relative">
                  <input
                    id="reset-pwd"
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    autoComplete="new-password"
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[14px] pr-11 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    aria-pressed={showPwd}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-500"
                  >
                    {showPwd ? <IconEyeOff /> : <IconEye />}
                  </button>
                </div>
                {password && (
                  <div className="mt-2" aria-live="polite">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className={`h-1 flex-1 rounded-full ${i <= strength.score ? strength.color : 'bg-slate-200'}`} />
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">Strength: {strength.label}</p>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="reset-confirm" className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                  Confirm Password *
                </label>
                <input
                  id="reset-confirm"
                  type={showPwd ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl text-[14px]"
              >
                {loading ? (
                  <>
                    <IconLoader /> Updating…
                  </>
                ) : (
                  'Set New Password'
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </Modal>
  );
}
