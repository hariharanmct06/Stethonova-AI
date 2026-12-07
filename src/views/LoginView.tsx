import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FileText,
  HeartPulse,
  Loader2,
  Lock,
  Mail,
  Radio,
  User,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { MandatoryCredit } from '../components/MandatoryCredit';
import {
  AuthUser,
  sendPasswordRecovery,
  signInWithEmail,
  signUpWithEmail,
  validateEmailAddress,
  validateSignInPassword,
  validateSignUpPassword,
} from '../services/authService';
import { isSupabaseAuthConfigured } from '../services/supabaseClient';

export type LoginScreenMode = 'signin' | 'signup' | 'forgot';

interface LoginViewProps {
  initialMode?: LoginScreenMode;
  onAuthenticated: (user: AuthUser) => void;
  onContinueAsGuest: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  initialMode = 'signin',
  onAuthenticated,
  onContinueAsGuest,
}) => {
  const [mode, setMode] = useState<LoginScreenMode>(initialMode);
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formBanner, setFormBanner] = useState<{
    type: 'error' | 'success' | 'info';
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const isInitialMountRef = useRef(true);
  const authConfigured = isSupabaseAuthConfigured();

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [mode]);

  const switchMode = (nextMode: LoginScreenMode) => {
    if (isSubmitting) return;
    setMode(nextMode);
    setEmailError(null);
    setPasswordError(null);
    setConfirmError(null);
    setFormBanner(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const emailErr = validateEmailAddress(email);
    const passErr = validateSignInPassword(password);
    setEmailError(emailErr);
    setPasswordError(passErr);
    setFormBanner(null);

    if (emailErr || passErr) return;

    setIsSubmitting(true);
    try {
      const result = await signInWithEmail(email, password);
      if (result.ok && result.user) {
        onAuthenticated(result.user);
        return;
      }
      setFormBanner({
        type: 'error',
        message:
          result.errorMessage ||
          'Unable to sign in. Please verify your email and password and try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const emailErr = validateEmailAddress(email);
    const passErr = validateSignUpPassword(password, confirmPassword);
    setEmailError(emailErr);
    if (passErr === 'Passwords do not match.') {
      setPasswordError(null);
      setConfirmError(passErr);
    } else {
      setPasswordError(passErr);
      setConfirmError(null);
    }
    setFormBanner(null);

    if (emailErr || passErr) return;

    setIsSubmitting(true);
    try {
      const result = await signUpWithEmail(email, password, fullName);
      if (result.ok && result.status === 'authenticated' && result.user) {
        onAuthenticated(result.user);
        return;
      }
      if (result.ok && result.status === 'confirmation_required') {
        setFormBanner({
          type: 'success',
          message:
            'Account created. Please check your email inbox to confirm your address before signing in.',
        });
        return;
      }
      setFormBanner({
        type: 'error',
        message:
          result.errorMessage || 'Unable to create your account right now. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const emailErr = validateEmailAddress(email);
    setEmailError(emailErr);
    setFormBanner(null);
    if (emailErr) return;

    setIsSubmitting(true);
    try {
      const result = await sendPasswordRecovery(email);
      setFormBanner({
        type: result.ok ? 'success' : 'error',
        message: result.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const featureItems = [
    {
      label: 'Heart & lung sounds',
      icon: HeartPulse,
      tone: 'bg-[#EAF3FF] text-[#1677FF]',
    },
    {
      label: 'Connect your StethoNova',
      icon: Radio,
      tone: 'bg-[#E8F5EE] text-[#16845B]',
    },
    {
      label: 'Recordings & patient history',
      icon: FileText,
      tone: 'bg-[#FEF4EB] text-[#F28C28]',
    },
  ];

  const cardHeading =
    mode === 'signin'
      ? 'Welcome to StethoNova'
      : mode === 'signup'
      ? 'Create your StethoNova account'
      : 'Reset your password';

  const cardSubheading =
    mode === 'signin'
      ? 'Sign in to continue your listening journey.'
      : mode === 'signup'
      ? 'Save recordings and keep patient history synced across visits.'
      : 'Enter your email address and we will send recovery steps if an account exists.';

  return (
    <div
      data-testid="login-screen"
      className="min-h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-gradient-to-b from-white via-[#F6FAFF] to-[#EEF5FF] text-[#14243B] flex flex-col justify-between"
    >
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Desktop Branding, Tasteful Illustrative Sound Wave & Three Feature Labels */}
          <section
            aria-label="About StethoNova"
            className="hidden lg:flex lg:col-span-6 flex-col justify-center space-y-7 pr-4"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center bg-white rounded-3xl px-4 py-3 border border-[#DDE6F0] shadow-subtle">
                <BrandLogo
                  variant="full"
                  surface="white"
                  imgClassName="h-20 w-auto"
                />
              </div>

              <div className="space-y-2">
                <p className="text-lg font-extrabold text-[#1677FF] tracking-tight">
                  Listen smarter. Care better.
                </p>
                <p className="text-sm text-[#526277] leading-relaxed max-w-md">
                  An AI-assisted digital stethoscope workspace for clear cardiac and pulmonary sound capture, visualization, ESP32 pairing, and organised patient records.
                </p>
              </div>
            </div>

            {/* Subtle Decorative Stethoscope & Acoustic Wave Illustration */}
            <div
              className="bg-white/95 rounded-3xl border border-[#DDE6F0] shadow-subtle p-6 max-w-md"
              aria-hidden="true"
            >
              <div className="flex items-center justify-between gap-4">
                <svg
                  viewBox="0 0 260 88"
                  className="w-full h-20 overflow-visible"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Decorative stethoscope silhouette */}
                  <path
                    d="M28 16 C23 16 21 21 22 27 C24 41 33 49 45 49 C57 49 66 41 68 27 C69 21 67 16 62 16 M45 49 V60 C45 71 54 76 66 73 C76 70 80 61 80 51"
                    stroke="#1677FF"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="29" cy="16" r="2.5" fill="#1677FF" />
                  <circle cx="61" cy="16" r="2.5" fill="#1677FF" />
                  <circle cx="80" cy="43" r="8" stroke="#16845B" strokeWidth="2.6" fill="#FFFFFF" />
                  <circle cx="80" cy="43" r="3.4" fill="#F28C28" />

                  {/* Calm illustrative wave bars (purely decorative) */}
                  <g className="stn-login-wave">
                    <path d="M108 44 H126 L132 28 L137 60 L143 34 L148 50 L154 44 H174 L179 31 L184 56 L189 37 L194 44 H216 L221 25 L226 62 L231 35 L236 49 L242 44 H254" stroke="#1677FF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </svg>
              </div>
              <p className="text-[11px] font-medium text-[#64748B] mt-2">
                Illustrative acoustic workspace preview
              </p>
            </div>

            {/* Three Concise Feature Labels */}
            <ul className="space-y-3 max-w-md">
              {featureItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.label}
                    className="flex items-center gap-3.5 bg-white/90 border border-[#DDE6F0] rounded-2xl px-4 py-3 shadow-subtle"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-[#14243B]">{item.label}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Right Column (Full Width on Mobile): Focused Login Card */}
          <section className="lg:col-span-6 flex flex-col items-center w-full">
            {/* Mobile Compact Brand Intro */}
            <div className="lg:hidden flex flex-col items-center text-center mb-5 space-y-2">
              <div className="bg-white rounded-2xl px-3.5 py-2 border border-[#DDE6F0] shadow-subtle">
                <BrandLogo
                  variant="full"
                  surface="white"
                  imgClassName="h-16 sm:h-20 w-auto mx-auto"
                />
              </div>
              <p className="text-sm font-extrabold text-[#1677FF]">
                Listen smarter. Care better.
              </p>
              <p className="text-xs text-[#526277] max-w-xs leading-relaxed">
                Digital stethoscope auscultation, ESP32 connectivity, and patient history.
              </p>
            </div>

            {/* Login / Sign-up / Recovery Card */}
            <div className="w-full max-w-[440px] bg-white rounded-3xl border border-[#DDE6F0] shadow-card p-6 sm:p-8 space-y-5 transition-all duration-200">
              {mode !== 'signin' && (
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1677FF] hover:text-[#105EE0] min-h-[44px] -mt-2 px-1 rounded-lg transition-colors duration-200"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Sign In</span>
                </button>
              )}

              <div className="space-y-1.5">
                <h1
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl sm:text-2xl font-extrabold text-[#14243B] tracking-tight focus:outline-none"
                >
                  {cardHeading}
                </h1>
                <p className="text-sm text-[#526277] leading-relaxed">{cardSubheading}</p>
              </div>

              {/* Honest notice when client auth env vars are missing */}
              {!authConfigured && (
                <div
                  data-testid="auth-not-configured-notice"
                  className="rounded-2xl bg-[#FEF4EB] border border-[#F28C28]/40 px-3.5 py-3 text-xs text-amber-950 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-[#F28C28] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Account sign-in requires Supabase browser configuration before live accounts can authenticate. You can explore right away using <strong>Continue as Guest</strong> below.
                  </p>
                </div>
              )}

              {/* Live Error / Success Feedback Region */}
              {formBanner && (
                <div
                  data-testid="login-form-banner"
                  role="alert"
                  aria-live="polite"
                  className={`rounded-2xl px-3.5 py-3 text-xs flex items-start gap-2.5 border ${
                    formBanner.type === 'success'
                      ? 'bg-[#E8F5EE] border-[#16845B]/30 text-[#116C4A]'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {formBanner.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#16845B] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <p className="leading-relaxed font-medium">{formBanner.message}</p>
                </div>
              )}

              {/* SIGN IN FORM */}
              {mode === 'signin' && (
                <form
                  onSubmit={handleSignInSubmit}
                  noValidate
                  className="space-y-4"
                  aria-busy={isSubmitting}
                >
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-bold text-[#14243B] mb-1.5"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (emailError) setEmailError(null);
                        }}
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={emailError ? 'login-email-error' : undefined}
                        placeholder="clinician@example.com"
                        className={`w-full min-h-[46px] pl-10 pr-3.5 py-2.5 bg-[#F6F9FC] border rounded-xl text-sm text-[#14243B] placeholder:text-[#94A3B8] transition-colors duration-200 focus:outline-none focus:ring-2 ${
                          emailError
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : 'border-[#DDE6F0] focus:border-[#1677FF] focus:ring-[#1677FF]/20'
                        }`}
                      />
                    </div>
                    {emailError && (
                      <p
                        id="login-email-error"
                        data-testid="login-email-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-red-600"
                      >
                        {emailError}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-bold text-[#14243B]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        data-testid="forgot-password-link"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-semibold text-[#1677FF] hover:text-[#105EE0] hover:underline min-h-[32px] px-1 rounded transition-colors duration-200"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (passwordError) setPasswordError(null);
                        }}
                        aria-invalid={Boolean(passwordError)}
                        aria-describedby={passwordError ? 'login-password-error' : undefined}
                        placeholder="Enter your password"
                        className={`w-full min-h-[46px] pl-10 pr-12 py-2.5 bg-[#F6F9FC] border rounded-xl text-sm text-[#14243B] placeholder:text-[#94A3B8] transition-colors duration-200 focus:outline-none focus:ring-2 ${
                          passwordError
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : 'border-[#DDE6F0] focus:border-[#1677FF] focus:ring-[#1677FF]/20'
                        }`}
                      />
                      <button
                        type="button"
                        data-testid="toggle-password-visibility"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526277] hover:text-[#14243B] hover:bg-slate-200/50 transition-colors duration-200"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {passwordError && (
                      <p
                        id="login-password-error"
                        data-testid="login-password-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-red-600"
                      >
                        {passwordError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    data-testid="sign-in-submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#105EE0] disabled:opacity-65 disabled:cursor-not-allowed text-white text-sm font-bold shadow-sm transition-all duration-200 active:scale-[0.99] flex items-center justify-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
                  </button>

                  <p className="text-center text-xs text-[#526277]">
                    New to StethoNova?{' '}
                    <button
                      type="button"
                      data-testid="create-account-link"
                      onClick={() => switchMode('signup')}
                      className="font-bold text-[#1677FF] hover:text-[#105EE0] hover:underline min-h-[36px] px-1 rounded transition-colors duration-200"
                    >
                      Create an account
                    </button>
                  </p>
                </form>
              )}

              {/* CREATE ACCOUNT FORM */}
              {mode === 'signup' && (
                <form
                  onSubmit={handleSignUpSubmit}
                  noValidate
                  className="space-y-3.5"
                  aria-busy={isSubmitting}
                >
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-xs font-bold text-[#14243B] mb-1.5"
                    >
                      Full name (optional)
                    </label>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="signup-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Dr. Ananya Rao"
                        className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 bg-[#F6F9FC] border border-[#DDE6F0] rounded-xl text-sm text-[#14243B] placeholder:text-[#94A3B8] transition-colors duration-200 focus:outline-none focus:ring-2 focus:border-[#1677FF] focus:ring-[#1677FF]/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-xs font-bold text-[#14243B] mb-1.5"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="signup-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (emailError) setEmailError(null);
                        }}
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={emailError ? 'signup-email-error' : undefined}
                        placeholder="clinician@example.com"
                        className={`w-full min-h-[46px] pl-10 pr-3.5 py-2.5 bg-[#F6F9FC] border rounded-xl text-sm text-[#14243B] placeholder:text-[#94A3B8] transition-colors duration-200 focus:outline-none focus:ring-2 ${
                          emailError
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : 'border-[#DDE6F0] focus:border-[#1677FF] focus:ring-[#1677FF]/20'
                        }`}
                      />
                    </div>
                    {emailError && (
                      <p id="signup-email-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {emailError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
                      className="block text-xs font-bold text-[#14243B] mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="signup-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (passwordError) setPasswordError(null);
                        }}
                        aria-invalid={Boolean(passwordError)}
                        aria-describedby={passwordError ? 'signup-password-error' : undefined}
                        placeholder="Minimum 8 characters"
                        className={`w-full min-h-[46px] pl-10 pr-12 py-2.5 bg-[#F6F9FC] border rounded-xl text-sm text-[#14243B] placeholder:text-[#94A3B8] transition-colors duration-200 focus:outline-none focus:ring-2 ${
                          passwordError
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : 'border-[#DDE6F0] focus:border-[#1677FF] focus:ring-[#1677FF]/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526277] hover:text-[#14243B]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {passwordError && (
                      <p id="signup-password-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {passwordError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-confirm-password"
                      className="block text-xs font-bold text-[#14243B] mb-1.5"
                    >
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="signup-confirm-password"
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (confirmError) setConfirmError(null);
                        }}
                        aria-invalid={Boolean(confirmError)}
                        aria-describedby={confirmError ? 'signup-confirm-error' : undefined}
                        placeholder="Re-enter your password"
                        className={`w-full min-h-[46px] pl-10 pr-12 py-2.5 bg-[#F6F9FC] border rounded-xl text-sm text-[#14243B] placeholder:text-[#94A3B8] transition-colors duration-200 focus:outline-none focus:ring-2 ${
                          confirmError
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : 'border-[#DDE6F0] focus:border-[#1677FF] focus:ring-[#1677FF]/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        aria-pressed={showConfirmPassword}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526277] hover:text-[#14243B]"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {confirmError && (
                      <p id="signup-confirm-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {confirmError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    data-testid="signup-submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#105EE0] disabled:opacity-65 text-white text-sm font-bold shadow-sm transition-all duration-200 active:scale-[0.99] flex items-center justify-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
                  </button>
                </form>
              )}

              {/* FORGOT PASSWORD FORM */}
              {mode === 'forgot' && (
                <form
                  onSubmit={handleForgotSubmit}
                  noValidate
                  className="space-y-4"
                  aria-busy={isSubmitting}
                >
                  <div>
                    <label
                      htmlFor="recovery-email"
                      className="block text-xs font-bold text-[#14243B] mb-1.5"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="recovery-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (emailError) setEmailError(null);
                        }}
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={emailError ? 'recovery-email-error' : undefined}
                        placeholder="clinician@example.com"
                        className={`w-full min-h-[46px] pl-10 pr-3.5 py-2.5 bg-[#F6F9FC] border rounded-xl text-sm text-[#14243B] placeholder:text-[#94A3B8] transition-colors duration-200 focus:outline-none focus:ring-2 ${
                          emailError
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                            : 'border-[#DDE6F0] focus:border-[#1677FF] focus:ring-[#1677FF]/20'
                        }`}
                      />
                    </div>
                    {emailError && (
                      <p id="recovery-email-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {emailError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    data-testid="recovery-submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#105EE0] disabled:opacity-65 text-white text-sm font-bold shadow-sm transition-all duration-200 active:scale-[0.99] flex items-center justify-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmitting ? 'Sending...' : 'Send Reset Link'}</span>
                  </button>
                </form>
              )}

              {/* Subtle Divider + Deliberate Outlined Continue as Guest Entry */}
              <div className="relative flex items-center py-0.5" aria-hidden="true">
                <div className="flex-grow border-t border-[#E2E8F0]" />
                <span className="shrink-0 mx-3 text-xs font-semibold text-[#64748B]">or</span>
                <div className="flex-grow border-t border-[#E2E8F0]" />
              </div>

              <div className="space-y-2 text-center">
                <button
                  type="button"
                  data-testid="continue-as-guest-btn"
                  onClick={onContinueAsGuest}
                  disabled={isSubmitting}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#F5F9FF] border-2 border-[#CBD5E1] hover:border-[#1677FF] text-[#14243B] text-sm font-bold transition-all duration-200 active:scale-[0.99] flex items-center justify-center gap-2"
                >
                  <Compass className="w-4 h-4 text-[#1677FF] shrink-0" />
                  <span>Continue as Guest</span>
                </button>
                <p className="text-xs text-[#526277] leading-snug">
                  Explore with sample data. Sign in to save and sync.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="py-4 px-4 shrink-0">
        <MandatoryCredit />
      </footer>
    </div>
  );
};
