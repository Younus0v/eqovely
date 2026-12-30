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
      <div className="bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl p-7">
        {done ? (
          <div className="text-center">
            <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center mx-auto mb-4 text-emerald-700">
              <IconCheck className="w-6 h-6" />
            </div>
            <h1 id="reset-pwd-title" className="font-display text-[20px] font-bold text-[#141619] mb-2">
              Password Updated
            </h1>
            <p className="text-[13px] text-[#596470] mb-6">
              Your password has been updated. You can continue using Eqovely right away.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-[#111827] hover:bg-[#1F2937] text-white font-semibold py-2.5 rounded-lg text-[13.5px]"
            >
              Continue
            </button>
          </div>
        ) : (
          <>
            <h1 id="reset-pwd-title" className="font-display text-[22px] font-bold text-[#141619] mb-1">
              Set New Password
            </h1>
            <p className="text-[13px] text-[#596470] mb-5">Choose a strong password for your account.</p>

            {error && (
              <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 text-[13px] text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reset-pwd" className="block text-[12px] font-semibold text-[#141619] mb-1.5">
                  New password *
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
                    className="w-full bg-[#F8F9FA] border border-[#DDE2E7] focus:border-[#141619] rounded-lg px-3.5 py-2.5 text-[14px] pr-11 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    aria-pressed={showPwd}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#596470]"
                  >
                    {showPwd ? <IconEyeOff /> : <IconEye />}
                  </button>
                </div>
                {password && (
                  <div className="mt-2" aria-live="polite">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className={`h-1 flex-1 rounded-full ${i <= strength.score ? strength.color : 'bg-[#DDE2E7]'}`} />
                      ))}
                    </div>
                    <p className="text-[11px] text-[#596470]">Strength: {strength.label}</p>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="reset-confirm" className="block text-[12px] font-semibold text-[#141619] mb-1.5">
                  Confirm password *
                </label>
                <input
                  id="reset-confirm"
                  type={showPwd ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                  className="w-full bg-[#F8F9FA] border border-[#DDE2E7] focus:border-[#141619] rounded-lg px-3.5 py-2.5 text-[14px] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg text-[13.5px]"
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
