import { useState } from 'react';
import Modal from '../../components/Modal';
import {
  IconCheck,
  IconDownload,
  IconLoader,
  IconLock,
  IconUpload,
  IconX,
} from '../../components/Icons';
import { supabase } from '../../lib/supabase';
import {
  deleteAccountPermanently,
  exportUserData,
  uploadProfileAvatar,
} from '../../lib/api';
import { MAX_UPLOAD_BYTES, ORG_ACCOUNT_TYPES } from '../../lib/constants';
import {
  cleanText,
  getPasswordStrength,
  sanitizeUsername,
  toSafeImageUrl,
} from '../../lib/security';
import { useToast } from '../../contexts/ToastContext';

function ChangePasswordModal({ onClose }) {
  const [nextPwd, setNextPwd] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (nextPwd.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (getPasswordStrength(nextPwd).score < 2) {
      setError('Password is too weak. Add uppercase letters, numbers, or symbols.');
      return;
    }
    if (nextPwd !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const { error: updErr } = await supabase.auth.updateUser({ password: nextPwd });
      if (updErr) throw updErr;
      setSuccess('Password updated successfully!');
      setNextPwd('');
      setConfirm('');
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} labelledBy="change-pwd-title" className="w-full max-w-sm">
      <div className="relative bg-white rounded-3xl shadow-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close change password dialog"
          className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
        >
          <IconX />
        </button>
        <h1 id="change-pwd-title" className="text-[17px] font-bold text-slate-900 mb-5">
          Change Password
        </h1>
        {error && <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-[13px] text-red-700">{error}</div>}
        {success && <div role="status" className="mb-4 bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-[13px] text-green-700">{success}</div>}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="new-pwd" className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase">
              New Password
            </label>
            <input
              id="new-pwd"
              type="password"
              autoComplete="new-password"
              value={nextPwd}
              onChange={(e) => setNextPwd(e.target.value)}
              placeholder="Min. 8 characters"
              required
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[14px]"
            />
          </div>
          <div>
            <label htmlFor="confirm-pwd" className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase">
              Confirm Password
            </label>
            <input
              id="confirm-pwd"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat password"
              required
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[14px]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold py-3 rounded-xl text-[14px]"
          >
            {saving ? <><IconLoader /> Updating…</> : <><IconCheck /> Update Password</>}
          </button>
        </form>
      </div>
    </Modal>
  );
}

export default function SettingsView({ user, onProfileUpdated, onAccountDeleted }) {
  const [username, setUsername] = useState(user?.username || '');
  const [orgName, setOrgName] = useState(user?.org_name || '');
  const [region, setRegion] = useState(user?.region || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const showToast = useToast();

  const isOrg = ORG_ACCOUNT_TYPES.includes(user?.account_type || '');
  const safeAvatar = toSafeImageUrl(avatarUrl, { allowBlob: true });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const cleanUser = sanitizeUsername(username.trim());
    if (cleanUser.length < 3) {
      showToast('Username must be at least 3 characters (letters, numbers, underscore).', 'error');
      return;
    }
    setSaving(true);
    try {
      const patch = {
        username: cleanUser,
        org_name: cleanText(orgName, 120) || null,
        region: cleanText(region, 80) || null,
      };
      const { error: profErr } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', user.id);
      if (profErr) throw profErr;

      await supabase.auth.updateUser({ data: patch });
      onProfileUpdated?.(patch);
      showToast('Profile saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file.', 'error');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast('Image must be under 5 MB.', 'error');
      return;
    }

    const previousUrl = avatarUrl;
    const previewUrl = URL.createObjectURL(file);
    setAvatarUrl(previewUrl);
    setAvatarUploading(true);

    try {
      const resizedBlob = await new Promise((resolve, reject) => {
        const img = new Image();
        const obj = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(obj);
          const MAX = 400;
          const scale = Math.min(MAX / img.width, MAX / img.height, 1);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Image resize failed.'))),
            'image/jpeg',
            0.88
          );
        };
        img.onerror = () => {
          URL.revokeObjectURL(obj);
          reject(new Error('Could not read image.'));
        };
        img.src = obj;
      });

      const publicUrl = await uploadProfileAvatar(user.id, resizedBlob, previousUrl);
      await Promise.all([
        supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id),
        supabase.auth.updateUser({ data: { avatar_url: publicUrl } }),
      ]);
      setAvatarUrl(publicUrl);
      onProfileUpdated?.({ avatar_url: publicUrl });
      showToast('Profile photo updated!', 'success');
    } catch (err) {
      setAvatarUrl(previousUrl);
      showToast(err.message || 'Photo upload failed.', 'error');
    } finally {
      setAvatarUploading(false);
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleExport = async () => {
    try {
      const payload = await exportUserData(user);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `eqovely-data-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Your GDPR data archive has been downloaded.', 'success');
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccountPermanently();
      await supabase.auth.signOut();
      showToast('Your account and all data have been permanently deleted.', 'info');
      onAccountDeleted?.();
    } catch (err) {
      showToast(err.message || 'Account deletion failed.', 'error');
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <h1 className="text-[22px] font-bold text-slate-900 mb-4">Settings</h1>

      {showChangePwd && <ChangePasswordModal onClose={() => setShowChangePwd(false)} />}

      {/* Profile */}
      <form onSubmit={handleSaveProfile} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-[15px] font-bold text-slate-800">Profile</h2>

        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            {safeAvatar ? (
              <img
                src={safeAvatar}
                alt="Profile"
                className="w-20 h-20 rounded-full object-cover border-2 border-slate-200"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-[24px]">
                {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
              </div>
            )}
            {avatarUploading && (
              <div className="absolute inset-0 rounded-full bg-black/45 flex items-center justify-center text-white">
                <IconLoader />
              </div>
            )}
          </div>
          <div>
            <label className="cursor-pointer inline-flex items-center gap-2 text-[13px] font-semibold text-blue-600 hover:text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl transition-all">
              <IconUpload className="w-4 h-4" />
              {avatarUploading ? 'Uploading…' : 'Change Photo'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={avatarUploading}
                onChange={(e) => {
                  if (e.target.files?.[0]) handleAvatarUpload(e.target.files[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <p className="text-[11px] text-slate-400 mt-1">JPG, PNG, or WEBP · Max 5 MB</p>
          </div>
        </div>

        <div>
          <label htmlFor="settings-username" className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase">
            Username
          </label>
          <input
            id="settings-username"
            value={username}
            onChange={(e) => setUsername(sanitizeUsername(e.target.value))}
            maxLength={25}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[14px]"
          />
        </div>

        {isOrg && (
          <div>
            <label htmlFor="settings-org" className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase">
              Organization Name
            </label>
            <input
              id="settings-org"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              maxLength={120}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[14px]"
            />
          </div>
        )}

        <div>
          <label htmlFor="settings-region" className="block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase">
            Region / Country
          </label>
          <input
            id="settings-region"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            maxLength={80}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-[14px]"
          />
        </div>

        <div className="bg-slate-50 rounded-xl p-4 space-y-1 text-[12px] text-slate-600">
          <p><strong className="text-slate-800">Email:</strong> {user?.email}</p>
          <p><strong className="text-slate-800">Account type:</strong> {user?.account_type || 'Member'}</p>
          {user?.is_verified && (
            <p className="text-green-700 font-semibold">✓ Verified Institution</p>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold py-3 rounded-xl text-[14px]"
        >
          {saving ? <><IconLoader /> Saving…</> : <><IconCheck /> Save Changes</>}
        </button>
      </form>

      {/* Security */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
        <h2 className="text-[15px] font-bold text-slate-800 mb-3">Security</h2>
        <button
          type="button"
          onClick={() => setShowChangePwd(true)}
          className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-xl text-[13px] font-semibold text-slate-700 hover:text-blue-700"
        >
          <IconLock /> Change Password
        </button>
      </div>

      {/* Data & Privacy (GDPR) */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
        <h2 className="text-[15px] font-bold text-slate-800 mb-1">Data &amp; Privacy (GDPR)</h2>
        <p className="text-[12px] text-slate-500 mb-4">
          Download a complete JSON export of your profile, listings, claims, messages, and notifications.
        </p>
        <button
          type="button"
          onClick={handleExport}
          className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-xl text-[13px] font-semibold text-slate-700 hover:text-blue-700"
        >
          <IconDownload /> Download My Data (JSON)
        </button>
      </div>

      {/* Danger Zone — Real Permanent Account Erasure */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6">
        <h2 className="text-[15px] font-bold text-red-800 mb-1">Danger Zone</h2>
        <p className="text-[12px] text-red-700 mb-4 leading-relaxed">
          Permanently deletes your login account, profile, listings, uploaded photos, messages, and notifications.
          Pending claims on other donors&apos; listings will be automatically released. This cannot be undone.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="w-full py-2.5 text-[13px] font-semibold text-red-700 border border-red-300 hover:bg-red-100 rounded-xl"
          >
            Delete My Account Permanently
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-[13px] font-bold text-red-800 text-center">
              Are you absolutely sure? This erases your account permanently.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="flex-1 py-2.5 text-[13px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="flex-1 py-2.5 text-[13px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl disabled:bg-red-300"
              >
                {deleting ? 'Deleting…' : 'Yes, Delete Everything'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
