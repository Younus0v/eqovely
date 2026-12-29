import { useRef, useState } from 'react';
import Modal from '../../components/Modal';
import { IconCheck, IconEye, IconEyeOff, IconLoader, IconX } from '../../components/Icons';
import { PrivacyPolicyModal, TermsModal } from '../../components/LegalModals';
import { supabase } from '../../lib/supabase';
import { checkUsernameAvailable } from '../../lib/api';
import {
  ACCOUNT_TYPES,
  COUNTRY_CODES,
  INSTITUTIONAL_DOMAINS,
  ORG_ACCOUNT_TYPES,
  getTaxIdConfig,
} from '../../lib/constants';
import {
  cleanText,
  getPasswordStrength,
  isValidDomain,
  isValidEmail,
  sanitizeUsername,
  validatePhone,
} from '../../lib/security';
import { useToast } from '../../contexts/ToastContext';
import { trackEvent } from '../../lib/analytics';

const INITIAL_FORM = {
  email: '',
  password: '',
  username: '',
  org_name: '',
  region: '',
  phone: '',
  dialCode: '+1',
  account_type: '',
  institution_domain: '',
  tax_id: '',
};

export default function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState('login'); // login | signup | forgot | forgot-sent
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [isUsernameTaken, setIsUsernameTaken] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const usernameDebounce = useRef(null);
  const showToast = useToast();

  const isInstitutionalRecipient = form.account_type === 'School/Non-Profit Recipient';
  const isOrgAccount = ORG_ACCOUNT_TYPES.includes(form.account_type);
  const isIndividualAccount = ['Individual Donor', 'Individual Recipient'].includes(form.account_type);
  const taxIdCfg = getTaxIdConfig(form.dialCode);
  const pwdStrength = getPasswordStrength(form.password);

  const checkUsername = (rawVal) => {
    const clean = sanitizeUsername(rawVal);
    clearTimeout(usernameDebounce.current);
    if (clean.length < 3) {
      setIsUsernameTaken(false);
      setCheckingUsername(false);
      return;
    }
    setCheckingUsername(true);
    usernameDebounce.current = setTimeout(async () => {
      try {
        const available = await checkUsernameAvailable(clean);
        setIsUsernameTaken(!available);
      } catch {
        setIsUsernameTaken(false);
      } finally {
        setCheckingUsername(false);
      }
    }, 400);
  };

  const validateAll = (f = form) => {
    const errs = {};
    const recipient = f.account_type === 'School/Non-Profit Recipient';
    const orgReq = ORG_ACCOUNT_TYPES.includes(f.account_type);
    const taxCfg = getTaxIdConfig(f.dialCode);
    const strength = getPasswordStrength(f.password);

    if (!isValidEmail(f.email)) {
      errs.email = 'Enter a valid email address.';
    } else if (mode === 'signup' && recipient) {
      const domain = f.email.split('@')[1] || '';
      if (!INSTITUTIONAL_DOMAINS.test(domain)) {
        errs.email = 'Institutional recipients must use an official .edu, .org, .gov, or school email.';
      }
    }

    if (!f.password) {
      errs.password = 'Password is required.';
    } else if (mode === 'signup') {
      if (f.password.length < 8) errs.password = 'Password must be at least 8 characters.';
      else if (strength.score < 2) errs.password = 'Password is too weak. Add uppercase, numbers, or symbols.';
    }

    if (mode === 'signup') {
      if (f.username.trim().length < 3) errs.username = 'Username must be at least 3 characters.';
      else if (/[^a-zA-Z0-9_]/.test(f.username)) errs.username = 'Letters, numbers, and underscores only.';
      else if (isUsernameTaken) errs.username = 'This username is already taken.';

      if (!f.account_type) errs.account_type = 'Select your account type.';
      if (orgReq && !f.org_name.trim()) errs.org_name = 'Organization name is required.';
      if (!f.region.trim()) errs.region = 'Region or country is required.';
      if (!validatePhone(f.dialCode, f.phone)) errs.phone = 'Enter a valid phone number (7–15 digits).';

      if (recipient) {
        if (!f.institution_domain.trim() || !isValidDomain(f.institution_domain)) {
          errs.institution_domain = 'Enter a valid institutional website (e.g. lincoln.edu).';
        }
        if (taxCfg.required && !f.tax_id.trim()) {
          errs.tax_id = `${taxCfg.label} is required for institutional recipients.`;
        }
      }

      if (!termsAgreed || !privacyAgreed) {
        errs.agreements = 'Please agree to the Terms of Service and Privacy Policy.';
      } else if (['Individual Donor', 'Individual Recipient'].includes(f.account_type) && !ageConfirmed) {
        errs.agreements = 'Please confirm you are 13 years of age or older.';
      }
    }

    return errs;
  };

  const handleFieldChange = (e) => {
    const { name } = e.target;
    let val = e.target.value;
    if (name === 'username') {
      val = sanitizeUsername(val);
      checkUsername(val);
    }
    setForm((prev) => ({ ...prev, [name]: val }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (error) setError(null);
  };

  const handleFieldBlur = (name) => {
    if (mode !== 'signup') return;
    const errs = validateAll(form);
    if (errs[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: errs[name] }));
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!isValidEmail(forgotEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setForgotLoading(true);
    setError(null);
    try {
      await supabase.auth.resetPasswordForEmail(forgotEmail.trim(), {
        redirectTo: window.location.origin,
      });
      setMode('forgot-sent');
    } catch {
      // Never disclose whether an email exists
      setMode('forgot-sent');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateAll(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(errs.agreements || 'Please fix the highlighted fields above.');
      return;
    }
    if (mode === 'signup' && checkingUsername) {
      setError('Checking username availability… please wait a moment.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (mode === 'signup') {
        const metadata = {
          username: sanitizeUsername(form.username.trim()),
          org_name: cleanText(form.org_name, 120),
          phone: `${form.dialCode}${form.phone.replace(/[\s\-().]/g, '')}`,
          region: cleanText(form.region, 80),
          account_type: form.account_type,
          institution_domain: cleanText(form.institution_domain, 120),
          tax_id: cleanText(form.tax_id, 80),
          avatar_url: '',
        };

        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            data: metadata,
            emailRedirectTo: window.location.origin,
          },
        });
        if (signUpErr) throw signUpErr;

        trackEvent('auth_signup', { account_type: form.account_type || 'unknown' });

        if (data?.session) {
          showToast('Welcome to Eqovely! Your account is ready.', 'success');
          if (onSuccess) onSuccess(data.user);
        } else {
          setMode('login');
          setForm((prev) => ({ ...prev, password: '' }));
          showToast('Account created! Check your email to confirm before signing in.', 'success');
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (signInErr) {
          if (/confirm/i.test(signInErr.message)) {
            throw new Error('Please confirm your email address before signing in. Check your inbox.');
          }
          throw new Error('Email or password is incorrect. Please try again.');
        }
        showToast('Signed in successfully!', 'success');
        if (onSuccess) onSuccess(data.user);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (field) => {
    const hasErr = fieldErrors[field] || (field === 'username' && isUsernameTaken);
    return `w-full bg-[#F8F9FA] border rounded-lg px-3.5 py-2.5 text-[16px] sm:text-[14px] text-[#141619] placeholder-[#94A3B8] focus:outline-none transition-colors ${
      hasErr ? 'border-[#DC2626]' : 'border-[#DDE2E7] focus:border-[#141619]'
    }`;
  };
  const labelClass = 'block text-[12px] font-semibold text-[#141619] mb-1.5';

  const renderFieldError = (field) =>
    fieldErrors[field] ? (
      <p role="alert" id={`err-${field}`} className="text-[11px] text-red-600 mt-1">
        {fieldErrors[field]}
      </p>
    ) : null;

  const modalTitle =
    mode === 'login'
      ? 'Welcome back'
      : mode === 'signup'
      ? 'Join Eqovely'
      : mode === 'forgot'
      ? 'Reset your password'
      : 'Check your email';

  return (
    <>
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
      {showPrivacy && <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />}

      <Modal open onClose={onClose} labelledBy="auth-modal-title" className="w-full max-w-lg">
        <div className="relative bg-white rounded-2xl border border-[#DDE2E7] shadow-2xl p-6 sm:p-8 max-h-[90dvh] overflow-y-auto">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-lg text-[#596470] hover:bg-[#EEF1F4]"
          >
            <IconX />
          </button>

          <div className="flex items-center gap-2 mb-4">
            <img src="/eqovely.png" alt="Eqovely" className="h-7 w-auto" />
            <span className="font-semibold text-slate-900">Eqovely</span>
          </div>

          <h1 id="auth-modal-title" className="text-2xl font-bold text-slate-900 mb-1">
            {modalTitle}
          </h1>

          {mode === 'forgot-sent' && (
            <div className="py-4 text-center">
              <p className="text-[14px] text-slate-600 leading-relaxed mb-6">
                If an account exists for <strong>{forgotEmail}</strong>, a password reset link is on its way.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="w-full py-2.5 bg-[#141619] hover:bg-[#272B30] text-white font-semibold rounded-lg text-[14px]"
              >
                Back to Sign In
              </button>
            </div>
          )}

          {mode === 'forgot' && (
            <div>
              <p className="text-[13px] text-slate-500 mb-5">
                Enter your email and we&apos;ll send a secure reset link.
              </p>
              {error && (
                <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-[13px] text-red-700">
                  {error}
                </div>
              )}
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label htmlFor="forgot-email" className={labelClass}>
                    Email address *
                  </label>
                  <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    className={inputClass('email')}
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full flex items-center justify-center gap-2 bg-[#141619] hover:bg-[#272B30] disabled:bg-[#94A3B8] text-white font-semibold py-2.5 rounded-lg text-[14px]"
                >
                  {forgotLoading ? (
                    <>
                      <IconLoader /> Sending…
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="w-full text-[13px] text-slate-500 hover:text-slate-700 py-2"
                >
                  ← Back to Sign In
                </button>
              </form>
            </div>
          )}

          {(mode === 'login' || mode === 'signup') && (
            <>
              <p className="text-[13px] text-slate-500 mb-5">
                {mode === 'login'
                  ? 'Sign in to access the surplus marketplace.'
                  : 'Create your free account to list or claim resources.'}
              </p>

              <div className="flex bg-slate-100 rounded-xl p-1 mb-5" role="tablist">
                {['login', 'signup'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => {
                      setMode(m);
                      setError(null);
                      setFieldErrors({});
                    }}
                    className={`flex-1 py-2 text-[13px] font-semibold rounded-lg transition-all ${
                      mode === m
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {m === 'login' ? 'Sign In' : 'Sign Up'}
                  </button>
                ))}
              </div>

              {error && (
                <div role="alert" className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-[13px] text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-username" className={labelClass}>
                      Username * <span className="text-slate-400 font-normal normal-case">(3–25 chars)</span>
                    </label>
                    <div className="relative">
                      <input
                        id="auth-username"
                        name="username"
                        value={form.username}
                        onChange={handleFieldChange}
                        onBlur={() => handleFieldBlur('username')}
                        placeholder="e.g. younus_a"
                        maxLength={25}
                        autoComplete="username"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        aria-invalid={Boolean(fieldErrors.username || isUsernameTaken)}
                        aria-describedby={fieldErrors.username ? 'err-username' : undefined}
                        className={`${inputClass('username')} pr-9`}
                      />
                      {checkingUsername && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                          <IconLoader />
                        </span>
                      )}
                      {!checkingUsername && form.username.length >= 3 && !isUsernameTaken && !fieldErrors.username && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-green-600 font-bold text-[12px]" aria-label="Username available">
                          ✓
                        </span>
                      )}
                    </div>
                    {isUsernameTaken && !fieldErrors.username && (
                      <p role="alert" className="text-[11px] text-red-600 mt-1">
                        This username is already taken.
                      </p>
                    )}
                    {renderFieldError('username')}
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className={labelClass}>
                    Email *
                  </label>
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleFieldChange}
                    onBlur={() => handleFieldBlur('email')}
                    placeholder={isInstitutionalRecipient ? 'name@school.edu' : 'you@example.com'}
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'err-email' : undefined}
                    className={inputClass('email')}
                  />
                  {renderFieldError('email')}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-password" className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                      Password *
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setForgotEmail(form.email);
                          setError(null);
                        }}
                        className="text-[11.5px] text-[#141619] hover:text-[#DC2626] underline font-medium"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={handleFieldChange}
                      onBlur={() => handleFieldBlur('password')}
                      placeholder={mode === 'signup' ? 'Min. 8 characters' : 'Your password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'err-password' : undefined}
                      className={`${inputClass('password')} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700"
                    >
                      {showPassword ? <IconEyeOff /> : <IconEye />}
                    </button>
                  </div>
                  {mode === 'signup' && form.password && (
                    <div className="mt-2" aria-live="polite">
                      <div className="flex gap-1 mb-1">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={`h-1 flex-1 rounded-full transition-all ${
                              i <= pwdStrength.score ? pwdStrength.color : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Strength: <span className="font-semibold text-slate-700">{pwdStrength.label}</span>
                      </p>
                    </div>
                  )}
                  {renderFieldError('password')}
                </div>

                {mode === 'signup' && (
                  <>
                    <div>
                      <label htmlFor="auth-account-type" className={labelClass}>
                        Account Type *
                      </label>
                      <select
                        id="auth-account-type"
                        name="account_type"
                        value={form.account_type}
                        onChange={handleFieldChange}
                        onBlur={() => handleFieldBlur('account_type')}
                        required
                        aria-invalid={Boolean(fieldErrors.account_type)}
                        className={inputClass('account_type')}
                      >
                        <option value="">Select your role</option>
                        {ACCOUNT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      {renderFieldError('account_type')}
                    </div>

                    {isOrgAccount && (
                      <div>
                        <label htmlFor="auth-org-name" className={labelClass}>
                          Organization Name *
                        </label>
                        <input
                          id="auth-org-name"
                          name="org_name"
                          value={form.org_name}
                          onChange={handleFieldChange}
                          onBlur={() => handleFieldBlur('org_name')}
                          placeholder="e.g. Lincoln High School / Acme Corp"
                          autoComplete="organization"
                          aria-invalid={Boolean(fieldErrors.org_name)}
                          className={inputClass('org_name')}
                        />
                        {renderFieldError('org_name')}
                      </div>
                    )}

                    <div>
                      <label htmlFor="auth-region" className={labelClass}>
                        Region / Country *
                      </label>
                      <input
                        id="auth-region"
                        name="region"
                        value={form.region}
                        onChange={handleFieldChange}
                        onBlur={() => handleFieldBlur('region')}
                        placeholder="e.g. North America, Kenya, Germany"
                        autoComplete="country-name"
                        aria-invalid={Boolean(fieldErrors.region)}
                        className={inputClass('region')}
                      />
                      {renderFieldError('region')}
                    </div>

                    <div>
                      <label htmlFor="auth-phone" className={labelClass}>
                        Phone Number *
                      </label>
                      <div className="flex gap-2">
                        <select
                          aria-label="Country dial code"
                          name="dialCode"
                          value={form.dialCode}
                          onChange={handleFieldChange}
                          className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-3 text-[13px] w-28 shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={`${c.code}-${c.country}`} value={c.code}>
                              {c.flag} {c.code}
                            </option>
                          ))}
                        </select>
                        <input
                          id="auth-phone"
                          name="phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel-national"
                          value={form.phone}
                          onChange={handleFieldChange}
                          onBlur={() => handleFieldBlur('phone')}
                          placeholder="Phone number"
                          aria-invalid={Boolean(fieldErrors.phone)}
                          className={inputClass('phone')}
                        />
                      </div>
                      {renderFieldError('phone')}
                    </div>

                    {isInstitutionalRecipient && (
                      <div className="bg-[#F8F9FA] border border-[#DDE2E7] rounded-xl p-4 space-y-3">
                        <p className="text-[12.5px] font-semibold text-[#141619]">
                          Institutional Verification Details
                        </p>
                        <div>
                          <label htmlFor="auth-institution" className={labelClass}>
                            Institution Website *
                          </label>
                          <input
                            id="auth-institution"
                            name="institution_domain"
                            value={form.institution_domain}
                            onChange={handleFieldChange}
                            onBlur={() => handleFieldBlur('institution_domain')}
                            placeholder="e.g. lincoln.edu"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            aria-invalid={Boolean(fieldErrors.institution_domain)}
                            className={inputClass('institution_domain')}
                          />
                          {renderFieldError('institution_domain')}
                        </div>
                        {taxIdCfg.show && (
                          <div>
                            <label htmlFor="auth-tax-id" className={labelClass}>
                              {taxIdCfg.label} {taxIdCfg.required ? '*' : '(optional)'}
                            </label>
                            <input
                              id="auth-tax-id"
                              name="tax_id"
                              value={form.tax_id}
                              onChange={handleFieldChange}
                              onBlur={() => handleFieldBlur('tax_id')}
                              placeholder={taxIdCfg.placeholder}
                              autoCorrect="off"
                              autoCapitalize="none"
                              spellCheck={false}
                              required={taxIdCfg.required}
                              aria-invalid={Boolean(fieldErrors.tax_id)}
                              className={inputClass('tax_id')}
                            />
                            {renderFieldError('tax_id')}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-2.5 pt-1">
                      <div className="flex items-start gap-2.5">
                        <input
                          id="agree-terms"
                          type="checkbox"
                          checked={termsAgreed}
                          onChange={(e) => setTermsAgreed(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#141619] rounded shrink-0 cursor-pointer"
                        />
                        <span className="text-[12px] text-slate-600 leading-snug">
                          <label htmlFor="agree-terms" className="cursor-pointer">
                            I agree to the Terms of Service
                          </label>{' '}
                          (
                          <button
                            type="button"
                            onClick={() => setShowTerms(true)}
                            className="text-[#141619] font-semibold underline hover:text-[#DC2626]"
                          >
                            read
                          </button>
                          )
                        </span>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <input
                          id="agree-privacy"
                          type="checkbox"
                          checked={privacyAgreed}
                          onChange={(e) => setPrivacyAgreed(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#141619] rounded shrink-0 cursor-pointer"
                        />
                        <span className="text-[12px] text-slate-600 leading-snug">
                          <label htmlFor="agree-privacy" className="cursor-pointer">
                            I agree to the Privacy Policy
                          </label>{' '}
                          (
                          <button
                            type="button"
                            onClick={() => setShowPrivacy(true)}
                            className="text-[#141619] font-semibold underline hover:text-[#DC2626]"
                          >
                            read
                          </button>
                          )
                        </span>
                      </div>

                      {isIndividualAccount && (
                        <div className="flex items-start gap-2.5">
                          <input
                            id="confirm-age"
                            type="checkbox"
                            checked={ageConfirmed}
                            onChange={(e) => setAgeConfirmed(e.target.checked)}
                            className="mt-0.5 w-4 h-4 accent-[#141619] rounded shrink-0 cursor-pointer"
                          />
                          <label htmlFor="confirm-age" className="text-[12px] text-slate-600 leading-snug cursor-pointer">
                            I confirm I am 13 years of age or older
                          </label>
                        </div>
                      )}
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-[#141619] hover:bg-[#272B30] disabled:bg-[#94A3B8] text-white font-semibold py-3 rounded-lg transition-colors text-[14px]"
                >
                  {loading ? (
                    <>
                      <IconLoader /> {mode === 'login' ? 'Signing in…' : 'Creating account…'}
                    </>
                  ) : (
                    <>
                      <IconCheck /> {mode === 'login' ? 'Sign In' : 'Create Account'}
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
