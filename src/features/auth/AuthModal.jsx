import { useEffect, useRef, useState } from 'react';
import Modal from '../../components/Modal';
import BrandLogo from '../../components/BrandLogo';
import { IconArrow, IconCheck, IconEye, IconEyeOff, IconLoader, IconX } from '../../components/Icons';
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
  const [signupStep, setSignupStep] = useState(1); // 1: Account basics | 2: Profile & agreements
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
  const usernameCheckSeq = useRef(0);
  const mountedRef = useRef(true);
  const showToast = useToast();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimeout(usernameDebounce.current);
    };
  }, []);

  const isInstitutionalRecipient = form.account_type === 'School/Non-Profit Recipient';
  const isOrgAccount = ORG_ACCOUNT_TYPES.includes(form.account_type);
  const isIndividualAccount = ['Individual Donor', 'Individual Recipient'].includes(form.account_type);
  const taxIdCfg = getTaxIdConfig(form.dialCode);
  const pwdStrength = getPasswordStrength(form.password);

  const checkUsername = (rawVal) => {
    const clean = sanitizeUsername(rawVal);
    clearTimeout(usernameDebounce.current);
    const seq = ++usernameCheckSeq.current;
    if (clean.length < 3) {
      setIsUsernameTaken(false);
      setCheckingUsername(false);
      return;
    }
    setCheckingUsername(true);
    usernameDebounce.current = setTimeout(async () => {
      try {
        const available = await checkUsernameAvailable(clean);
        if (!mountedRef.current || seq !== usernameCheckSeq.current) return;
        setIsUsernameTaken(!available);
      } catch {
        if (!mountedRef.current || seq !== usernameCheckSeq.current) return;
        setIsUsernameTaken(false);
      } finally {
        if (mountedRef.current && seq === usernameCheckSeq.current) {
          setCheckingUsername(false);
        }
      }
    }, 400);
  };

  const validateStep1 = (f = form) => {
    const errs = {};
    const recipient = f.account_type === 'School/Non-Profit Recipient';
    const strength = getPasswordStrength(f.password);

    if (!f.account_type) errs.account_type = 'Select your account type.';

    if (f.username.trim().length < 3) errs.username = 'Username must be at least 3 characters.';
    else if (/[^a-zA-Z0-9_]/.test(f.username)) errs.username = 'Letters, numbers, and underscores only.';
    else if (isUsernameTaken) errs.username = 'This username is already taken.';

    if (!isValidEmail(f.email)) {
      errs.email = 'Enter a valid email address.';
    } else if (recipient) {
      const domain = f.email.split('@')[1] || '';
      if (!INSTITUTIONAL_DOMAINS.test(domain)) {
        errs.email = 'Institutional recipients must use an official .edu, .org, .gov, or school email.';
      }
    }

    if (!f.password) {
      errs.password = 'Password is required.';
    } else if (f.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    } else if (strength.score < 2) {
      errs.password = 'Password is too weak. Add uppercase, numbers, or symbols.';
    }

    return errs;
  };

  const validateStep2 = (f = form) => {
    const errs = {};
    const recipient = f.account_type === 'School/Non-Profit Recipient';
    const orgReq = ORG_ACCOUNT_TYPES.includes(f.account_type);
    const taxCfg = getTaxIdConfig(f.dialCode);

    if (orgReq && !f.org_name.trim()) errs.org_name = 'Organization name is required.';
    if (!f.region.trim()) errs.region = 'City, neighborhood, or region is required.';
    if (f.phone.trim() && !validatePhone(f.dialCode, f.phone)) {
      errs.phone = 'Enter a valid phone number (7–15 digits) or leave blank.';
    }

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

    return errs;
  };

  const validateLogin = (f = form) => {
    const errs = {};
    if (!isValidEmail(f.email)) errs.email = 'Enter a valid email address.';
    if (!f.password) errs.password = 'Password is required.';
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
    const errs = signupStep === 1 ? validateStep1(form) : validateStep2(form);
    if (errs[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: errs[name] }));
    }
  };

  const handleNextStep = () => {
    const errs = validateStep1(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError('Please complete the highlighted fields to continue.');
      return;
    }
    if (checkingUsername) {
      setError('Checking username availability… please wait a moment.');
      return;
    }
    setError(null);
    setFieldErrors({});
    setSignupStep(2);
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
      setMode('forgot-sent');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === 'signup' && signupStep === 1) {
      handleNextStep();
      return;
    }

    const errs =
      mode === 'login'
        ? validateLogin(form)
        : { ...validateStep1(form), ...validateStep2(form) };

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
        const cleanPhoneDigits = form.phone.replace(/[\s\-().]/g, '');
        const metadata = {
          username: sanitizeUsername(form.username.trim()),
          org_name: cleanText(form.org_name, 120),
          phone: cleanPhoneDigits ? `${form.dialCode}${cleanPhoneDigits}` : '',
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
          setSignupStep(1);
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
    return `w-full bg-[#F9FAFB] border rounded-lg px-3 py-2 text-[14px] text-[#111827] placeholder-[#9CA3AF] focus:outline-none transition-colors ${
      hasErr ? 'border-red-500 bg-red-50/40' : 'border-[#D1D5DB] focus:border-[#111827] focus:bg-white'
    }`;
  };
  const labelClass = 'block text-[12px] font-semibold text-[#111827] mb-1';

  const renderFieldError = (field) =>
    fieldErrors[field] ? (
      <p role="alert" id={`err-${field}`} className="text-[11.5px] text-rose-700 mt-1">
        {fieldErrors[field]}
      </p>
    ) : null;

  const modalTitle =
    mode === 'login'
      ? 'Welcome back'
      : mode === 'signup'
      ? 'Create free account'
      : mode === 'forgot'
      ? 'Reset password'
      : 'Check your email';

  return (
    <>
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
      {showPrivacy && <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />}

      <Modal open onClose={onClose} labelledBy="auth-modal-title" className="w-full max-w-md">
        <div className="relative bg-white rounded-2xl border border-[#DCE3DF] shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col">
          <div className="px-5 py-3.5 bg-[#F9FAFB] border-b border-[#E5E7EB] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <BrandLogo size={26} />
              <span className="font-display font-bold text-[#111827] text-[15px]">Eqovely</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              <IconX />
            </button>
          </div>

          <div className="p-6 overflow-y-auto">
            <h1 id="auth-modal-title" className="font-display text-[21px] font-bold text-[#10201B] mb-1">
              {modalTitle}
            </h1>

            {mode === 'forgot-sent' && (
              <div className="py-3">
                <p className="text-[13.5px] text-[#465B54] leading-relaxed mb-5">
                  If an account exists for <strong className="text-[#10201B]">{forgotEmail}</strong>, a password
                  reset link is on its way.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="w-full py-2.5 bg-[#111827] hover:bg-[#1F2937] text-white font-semibold rounded-lg text-[13.5px]"
                >
                  Back to Sign In
                </button>
              </div>
            )}

            {mode === 'forgot' && (
              <div>
                <p className="text-[13px] text-[#465B54] mb-4">
                  Enter your email and we&apos;ll send a secure reset link.
                </p>
                {error && (
                  <div role="alert" className="mb-4 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 text-[12.5px] text-rose-800">
                    {error}
                  </div>
                )}
                <form onSubmit={handleForgotPassword} className="space-y-3.5">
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
                    className="w-full flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg text-[13.5px]"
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
                    className="w-full text-[13px] text-[#6B7280] hover:text-[#111827] py-1.5 font-medium"
                  >
                    ← Back to Sign In
                  </button>
                </form>
              </div>
            )}

            {(mode === 'login' || mode === 'signup') && (
              <>
                <p className="text-[13px] text-[#6B7280] mb-4">
                  {mode === 'login'
                    ? 'Sign in to browse, bookmark, claim, or coordinate surplus.'
                    : signupStep === 1
                    ? 'Step 1 of 2 — Choose your role and login details.'
                    : 'Step 2 of 2 — Complete your profile and safety agreements.'}
                </p>

                <div className="flex bg-[#F3F4F6] rounded-xl p-1 mb-4" role="tablist">
                  {['login', 'signup'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      onClick={() => {
                        setMode(m);
                        setSignupStep(1);
                        setError(null);
                        setFieldErrors({});
                      }}
                      className={`flex-1 py-1.5 text-[13px] font-semibold rounded-lg ${
                        mode === m
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#6B7280] hover:text-[#111827]'
                      }`}
                    >
                      {m === 'login' ? 'Sign In' : 'Sign Up'}
                    </button>
                  ))}
                </div>

                {mode === 'signup' && (
                  <div className="flex items-center gap-2 mb-4" aria-label={`Sign up step ${signupStep} of 2`}>
                    <div className={`h-1.5 flex-1 rounded-full ${signupStep >= 1 ? 'bg-[#111827]' : 'bg-[#E5E7EB]'}`} />
                    <div className={`h-1.5 flex-1 rounded-full ${signupStep >= 2 ? 'bg-[#111827]' : 'bg-[#E5E7EB]'}`} />
                  </div>
                )}

                {error && (
                  <div role="alert" className="mb-4 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 text-[12.5px] text-rose-800">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                  {/* LOGIN OR SIGNUP STEP 1 */}
                  {(mode === 'login' || signupStep === 1) && (
                    <>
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
                            <p className="text-[11px] text-[#6B7280] mt-1">
                              Every account can both post free items and claim items from others.
                            </p>
                            {renderFieldError('account_type')}
                          </div>

                          <div>
                            <label htmlFor="auth-username" className={labelClass}>
                              Username * <span className="text-[#465B54] font-normal">(3–25 chars)</span>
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
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#465B54]">
                                  <IconLoader />
                                </span>
                              )}
                              {!checkingUsername && form.username.length >= 3 && !isUsernameTaken && !fieldErrors.username && (
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-700 font-bold text-[12px]" aria-label="Username available">
                                  ✓
                                </span>
                              )}
                            </div>
                            {isUsernameTaken && !fieldErrors.username && (
                              <p role="alert" className="text-[11.5px] text-rose-700 mt-1">
                                This username is already taken.
                              </p>
                            )}
                            {renderFieldError('username')}
                          </div>
                        </>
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
                        <div className="flex items-center justify-between mb-1">
                          <label htmlFor="auth-password" className="text-[12px] font-semibold text-[#10201B]">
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
                              className="text-[11.5px] text-[#111827] hover:underline font-semibold"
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
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#465B54] hover:text-[#10201B]"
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
                                    i <= pwdStrength.score ? pwdStrength.color : 'bg-[#DCE3DF]'
                                  }`}
                                />
                              ))}
                            </div>
                            <p className="text-[11px] text-[#465B54]">
                              Strength: <span className="font-semibold text-[#10201B]">{pwdStrength.label}</span>
                            </p>
                          </div>
                        )}
                        {renderFieldError('password')}
                      </div>
                    </>
                  )}

                  {/* SIGNUP STEP 2 */}
                  {mode === 'signup' && signupStep === 2 && (
                    <>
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
                          City, neighborhood, or region *
                        </label>
                        <input
                          id="auth-region"
                          name="region"
                          value={form.region}
                          onChange={handleFieldChange}
                          onBlur={() => handleFieldBlur('region')}
                          placeholder="e.g. Brooklyn, Austin, Campus Dorm, or London"
                          autoComplete="country-name"
                          aria-invalid={Boolean(fieldErrors.region)}
                          className={inputClass('region')}
                        />
                        {renderFieldError('region')}
                      </div>

                      <div>
                        <label htmlFor="auth-phone" className={labelClass}>
                          Phone Number <span className="text-[#6B7280] font-normal">(optional · never shown publicly)</span>
                        </label>
                        <div className="flex gap-2">
                          <select
                            aria-label="Country dial code"
                            name="dialCode"
                            value={form.dialCode}
                            onChange={handleFieldChange}
                            className="bg-[#F9FAFB] border border-[#D1D5DB] focus:border-[#111827] focus:bg-white rounded-lg px-2 py-2.5 text-[13px] w-26 shrink-0 focus:outline-none text-[#111827]"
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
                            placeholder="Optional"
                            aria-invalid={Boolean(fieldErrors.phone)}
                            className={inputClass('phone')}
                          />
                        </div>
                        {renderFieldError('phone')}
                      </div>

                      {isInstitutionalRecipient && (
                        <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-3.5 space-y-3">
                          <p className="text-[12px] font-bold text-[#111827]">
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

                      <div className="space-y-2 pt-1">
                        <div className="flex items-start gap-2.5">
                          <input
                            id="agree-terms"
                            type="checkbox"
                            checked={termsAgreed}
                            onChange={(e) => setTermsAgreed(e.target.checked)}
                            className="mt-0.5 w-4 h-4 accent-[#111827] rounded shrink-0 cursor-pointer"
                          />
                          <span className="text-[12px] text-[#465B54] leading-snug">
                            <label htmlFor="agree-terms" className="cursor-pointer">
                              I agree to the Terms of Service
                            </label>{' '}
                            (
                            <button
                              type="button"
                              onClick={() => setShowTerms(true)}
                              className="text-[#111827] font-semibold underline"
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
                            className="mt-0.5 w-4 h-4 accent-[#111827] rounded shrink-0 cursor-pointer"
                          />
                          <span className="text-[12px] text-[#465B54] leading-snug">
                            <label htmlFor="agree-privacy" className="cursor-pointer">
                              I agree to the Privacy Policy
                            </label>{' '}
                            (
                            <button
                              type="button"
                              onClick={() => setShowPrivacy(true)}
                              className="text-[#111827] font-semibold underline"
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
                              className="mt-0.5 w-4 h-4 accent-[#111827] rounded shrink-0 cursor-pointer"
                            />
                            <label htmlFor="confirm-age" className="text-[12px] text-[#465B54] leading-snug cursor-pointer">
                              I confirm I am 13 years of age or older
                            </label>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {mode === 'signup' && signupStep === 1 ? (
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] text-white font-semibold py-2.5 rounded-lg transition-colors text-[13.5px]"
                    >
                      Continue <IconArrow className="w-4 h-4" />
                    </button>
                  ) : mode === 'signup' && signupStep === 2 ? (
                    <div className="flex gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSignupStep(1);
                          setError(null);
                        }}
                        className="px-4 py-2.5 text-[13px] font-semibold text-[#111827] bg-[#F3F4F6] hover:bg-[#E5E7EB] border border-[#D1D5DB] rounded-lg"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg transition-colors text-[13.5px]"
                      >
                        {loading ? (
                          <>
                            <IconLoader /> Creating…
                          </>
                        ) : (
                          <>
                            <IconCheck /> Create Account
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 bg-[#111827] hover:bg-[#1F2937] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-lg transition-colors text-[13.5px]"
                    >
                      {loading ? (
                        <>
                          <IconLoader /> Signing in…
                        </>
                      ) : (
                        <>
                          <IconCheck /> Sign In
                        </>
                      )}
                    </button>
                  )}
                </form>
              </>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
