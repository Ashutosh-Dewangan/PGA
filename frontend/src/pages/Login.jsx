import { useState } from 'react';
import {
  Sparkles,
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  Sun,
  Moon,
  Info,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useAuth, useRouter, useTheme } from '../hooks/useAppContexts';
import AuthVisualPanel from '../components/common/AuthVisualPanel';
import GoogleAuthButton from '../components/common/GoogleAuthButton';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';

export function Login() {
  const {
    login,
    loginWithGoogle,
    resendVerificationEmail,
    sendPasswordReset,
    updatePassword,
    isPasswordRecovery,
    authNotice,
    clearAuthNotice,
  } = useAuth();
  const { navigate } = useRouter();
  const { dark, toggleTheme } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendStatus, setResendStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSending, setResetSending] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySaving, setRecoverySaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsVerification(false);
    setResendStatus('');
    clearAuthNotice();

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login({ email, password });
      if (!res.ok) {
        setError(res.error);
        setNeedsVerification(Boolean(res.needsVerification));
        return;
      }
      navigate('/dashboard', null, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setNeedsVerification(false);
    setResendStatus('');
    clearAuthNotice();
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setError(res.error);
        setGoogleLoading(false);
      }
    } catch {
      setError('Unable to start Google sign-in. Please try again.');
      setGoogleLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim()) return;
    setResending(true);
    setResendStatus('');
    try {
      const res = await resendVerificationEmail(email);
      if (!res.ok) {
        setError(res.error);
      } else {
        setResendStatus(`Verification email sent to ${email.trim()}. Please check your inbox.`);
      }
    } finally {
      setResending(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setResetNotice('');
    setResetError('');

    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setResetError('Please enter a valid email address.');
      return;
    }

    setResetSending(true);
    try {
      const res = await sendPasswordReset(resetEmail);
      if (!res.ok) {
        setResetError(res.error);
        return;
      }
      setResetNotice(
        `If an account exists for ${resetEmail.trim()}, a password reset link has been sent to your inbox.`
      );
    } finally {
      setResetSending(false);
    }
  };

  const handlePasswordRecoverySubmit = async (e) => {
    e.preventDefault();
    setRecoveryError('');

    if (newPassword.length < 6) {
      setRecoveryError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setRecoveryError('Passwords do not match.');
      return;
    }

    setRecoverySaving(true);
    try {
      const res = await updatePassword(newPassword);
      if (!res.ok) {
        setRecoveryError(res.error);
        return;
      }
      navigate('/dashboard', null, { replace: true });
    } finally {
      setRecoverySaving(false);
    }
  };

  return (
    <div
      className={`${
        dark
          ? 'dark bg-[#201B2B] text-[#F4E7F8]'
          : 'bg-gradient-to-br from-[#F4E7F8] via-[#F2DDDC] to-[#C3C7F4] text-[#483957]'
      } min-h-screen p-4 sm:p-8 flex items-center justify-center transition-colors duration-300`}
    >
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Form Side */}
        <div className="rounded-3xl bg-white/85 dark:bg-[#2B2338]/95 border border-white/80 dark:border-[#C8A8E9]/20 shadow-[0_12px_32px_rgba(91,65,112,0.1)] p-6 sm:p-10 flex flex-col justify-between backdrop-blur-md">
          <div>
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C3C7F4] to-[#C8A8E9] text-white flex items-center justify-center shadow-sm">
                  <Sparkles size={20} />
                </div>
                <div>
                  <span className="block text-base font-extrabold tracking-tight">
                    PGA (PGuidesA)
                  </span>
                  <span className="block text-[11px] text-[#8E7E98] dark:text-[#C3B3CD]">
                    Personal Guidance &amp; Well-being
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="p-2.5 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] border border-[#C8A8E9]/30 text-[#483957] dark:text-[#F4E7F8]"
              >
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>

            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-extrabold mb-1.5">
                Welcome back
              </h1>
              <p className="text-sm text-[#8E7E98] dark:text-[#C3B3CD] m-0">
                Sign in to continue your reflection, goals, and guided routines.
              </p>
            </div>

            {authNotice && (
              <div
                role="status"
                className="mb-5 p-3 rounded-2xl bg-[#F4E7F8]/80 dark:bg-[#3A2F4B]/80 border border-[#C8A8E9]/35 flex items-start gap-2.5 text-xs text-[#5E4B70] dark:text-[#E6D6F3]"
              >
                <Info
                  size={16}
                  className="shrink-0 mt-0.5 text-[#76569A] dark:text-[#E3AADD]"
                />
                <span>{authNotice}</span>
              </div>
            )}

            {resendStatus && (
              <div
                role="status"
                className="mb-4 p-3 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] border border-[#C8A8E9]/40 text-xs font-semibold text-[#483957] dark:text-[#F4E7F8] flex items-start gap-2"
              >
                <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-[#76569A] dark:text-[#E3AADD]" />
                <span>{resendStatus}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-[#F6BCBA]/35 border border-[#F6BCBA] text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5] space-y-2"
              >
                <div>{error}</div>
                {needsVerification && (
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resending}
                    className="inline-flex items-center gap-1.5 font-extrabold underline bg-transparent border-0 text-inherit p-0"
                  >
                    {resending ? 'Sending verification email...' : 'Resend verification email'}
                  </button>
                )}
              </div>
            )}

            <GoogleAuthButton
              onClick={handleGoogleSignIn}
              loading={googleLoading}
              disabled={submitting}
            />

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7E98]"
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none focus:border-[#C8A8E9]"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7E98]"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none focus:border-[#C8A8E9]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E7E98] hover:text-[#483957] dark:hover:text-white bg-transparent border-0"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="accent-[#C8A8E9] w-4 h-4 rounded"
                  />
                  <span>Keep me signed in</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setResetNotice('');
                    setResetError('');
                    setResetEmail(email);
                    setForgotOpen(true);
                  }}
                  className="font-bold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
                >
                  Forgot password?
                </button>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="w-full"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Signing In...
                    </>
                  ) : (
                    <>
                      Sign In <ArrowRight size={16} />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>

          <p className="text-xs text-center text-[#8E7E98] dark:text-[#C3B3CD] mt-8 mb-0">
            New to PGA?{' '}
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="font-extrabold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
            >
              Create an account
            </button>
          </p>
        </div>

        {/* Visual Side */}
        <AuthVisualPanel />
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        maxWidth="max-w-md"
      >
        <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] mb-4">
          Enter your account email address and we will send you a password reset link.
        </p>
        <form onSubmit={handleForgotSubmit} className="space-y-3">
          <input
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none"
          />
          {resetError && (
            <div className="p-3 rounded-xl bg-[#F6BCBA]/35 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]">
              {resetError}
            </div>
          )}
          {resetNotice && (
            <div className="p-3 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs">
              {resetNotice}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setForgotOpen(false)}>
              Close
            </Button>
            <Button type="submit" disabled={resetSending}>
              {resetSending ? 'Sending...' : 'Send Reset Link'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isPasswordRecovery}
        onClose={() => {}}
        title="Set a New Password"
        maxWidth="max-w-md"
      >
        <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] mb-4">
          Enter a new password for your PGA account to finish resetting your access.
        </p>
        <form onSubmit={handlePasswordRecoverySubmit} className="space-y-3">
          {recoveryError && (
            <div className="p-3 rounded-xl bg-[#F6BCBA]/35 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]">
              {recoveryError}
            </div>
          )}
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none"
          />
          <input
            type="password"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
            placeholder="Confirm new password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none"
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={recoverySaving}>
              {recoverySaving ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Login;
