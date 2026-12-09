import { useState } from 'react';
import {
  Sparkles,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sun,
  Moon,
  Loader2,
  MailCheck,
} from 'lucide-react';
import { useAuth, useRouter, useTheme } from '../hooks/useAppContexts';
import AuthVisualPanel from '../components/common/AuthVisualPanel';
import GoogleAuthButton from '../components/common/GoogleAuthButton';
import Button from '../components/common/Button';

export function Signup() {
  const { signup, loginWithGoogle, resendVerificationEmail } = useAuth();
  const { navigate } = useRouter();
  const { dark, toggleTheme } = useTheme();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('');
  const [resendMessage, setResendMessage] = useState('');
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the terms & privacy notice to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signup({ name, email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }

      if (res.requiresEmailVerification) {
        setPendingVerificationEmail(res.email);
        return;
      }

      navigate('/dashboard', null, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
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

  const handleResend = async () => {
    if (!pendingVerificationEmail) return;
    setResending(true);
    setResendMessage('');
    try {
      const res = await resendVerificationEmail(pendingVerificationEmail);
      if (!res.ok) {
        setResendMessage(res.error);
      } else {
        setResendMessage('A fresh verification link has been sent to your inbox.');
      }
    } finally {
      setResending(false);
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
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C3C7F4] to-[#C8A8E9] text-white flex items-center justify-center shadow-sm">
                  <Sparkles size={20} />
                </div>
                <div>
                  <span className="block text-base font-extrabold tracking-tight">
                    PGA (PGuidesA)
                  </span>
                  <span className="block text-[11px] text-[#8E7E98] dark:text-[#C3B3CD]">
                    Create Your Personal Space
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

            {pendingVerificationEmail ? (
              <div className="py-6 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#76569A] dark:text-[#E3AADD] flex items-center justify-center">
                  <MailCheck size={24} />
                </div>
                <h1 className="text-2xl font-extrabold m-0">
                  Verify your email
                </h1>
                <p className="text-sm text-[#6E5C7E] dark:text-[#C3B3CD] leading-relaxed m-0">
                  We sent a verification link to{' '}
                  <strong className="text-[#483957] dark:text-[#F4E7F8]">
                    {pendingVerificationEmail}
                  </strong>
                  . Please open the link in your inbox to activate your PGA account.
                </p>

                {resendMessage && (
                  <div className="p-3 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs font-semibold">
                    {resendMessage}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <Button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="flex-1"
                  >
                    Go to Sign In <ArrowRight size={16} />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={resending}
                    onClick={handleResend}
                    className="flex-1"
                  >
                    {resending ? 'Resending...' : 'Resend Verification Email'}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-5">
                  <h1 className="text-2xl sm:text-3xl font-extrabold mb-1.5">
                    Start your PGA journey
                  </h1>
                  <p className="text-sm text-[#8E7E98] dark:text-[#C3B3CD] m-0">
                    Create your account to save goals, reflections, and progress securely.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 p-3 rounded-xl bg-[#F6BCBA]/35 border border-[#F6BCBA] text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]"
                  >
                    {error}
                  </div>
                )}

                <GoogleAuthButton
                  onClick={handleGoogleSignUp}
                  loading={googleLoading}
                  disabled={submitting}
                />

                <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                  <div>
                    <label htmlFor="signup-name" className="block text-xs font-bold mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <User
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7E98]"
                      />
                      <input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Aarav Sharma"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none focus:border-[#C8A8E9]"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signup-email" className="block text-xs font-bold mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7E98]"
                      />
                      <input
                        id="signup-email"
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="signup-password"
                        className="block text-xs font-bold mb-1"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock
                          size={16}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7E98]"
                        />
                        <input
                          id="signup-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none focus:border-[#C8A8E9]"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E7E98] bg-transparent border-0"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-confirm"
                        className="block text-xs font-bold mb-1"
                      >
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock
                          size={16}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7E98]"
                        />
                        <input
                          id="signup-confirm"
                          type={showConfirm ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat password"
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none focus:border-[#C8A8E9]"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((s) => !s)}
                          aria-label={
                            showConfirm ? 'Hide confirm password' : 'Show confirm password'
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E7E98] bg-transparent border-0"
                        >
                          {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="accent-[#C8A8E9] w-4 h-4 mt-0.5 rounded"
                    />
                    <span className="text-[#6E5C7E] dark:text-[#C3B3CD]">
                      I agree to the PGA terms and understand PGA is a personal guidance platform — not a medical or emergency service.
                    </span>
                  </label>

                  <Button
                    type="submit"
                    size="lg"
                    disabled={submitting}
                    className="w-full mt-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Creating Account...
                      </>
                    ) : (
                      <>
                        Create Account <ArrowRight size={16} />
                      </>
                    )}
                  </Button>
                </form>
              </>
            )}
          </div>

          <p className="text-xs text-center text-[#8E7E98] dark:text-[#C3B3CD] mt-6 mb-0">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="font-extrabold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
            >
              Sign in
            </button>
          </p>
        </div>

        {/* Visual Side */}
        <AuthVisualPanel />
      </div>
    </div>
  );
}

export default Signup;
