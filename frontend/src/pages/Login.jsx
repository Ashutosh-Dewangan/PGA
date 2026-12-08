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
} from 'lucide-react';
import { useAuth, useRouter, useTheme } from '../hooks/useAppContexts';
import AuthVisualPanel from '../components/common/AuthVisualPanel';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';

export function Login() {
  const { login, loginDemo } = useAuth();
  const { navigate } = useRouter();
  const { dark, toggleTheme } = useTheme();

  const [email, setEmail] = useState('ashu@pguidesa.demo');
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNotice, setResetNotice] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const res = login({ email, password, remember });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/dashboard', null, { replace: true });
  };

  const handleDemoLogin = () => {
    loginDemo();
    navigate('/dashboard', null, { replace: true });
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setResetNotice('Please enter a valid email address.');
      return;
    }
    setResetNotice(
      `Prototype Demo Notice: No email was sent to ${resetEmail}. In this localStorage demo, you can sign in anytime using ashu@pguidesa.demo / demo1234 or create a new demo account.`
    );
  };

  return (
    <div
      className={`${
        dark ? 'dark bg-[#201B2B] text-[#F4E7F8]' : 'bg-gradient-to-br from-[#F4E7F8] via-[#F2DDDC] to-[#C3C7F4] text-[#483957]'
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
                    Personal Guidance & Well-being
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

            <div className="mb-5 p-3 rounded-2xl bg-[#F4E7F8]/80 dark:bg-[#3A2F4B]/80 border border-[#C8A8E9]/35 flex items-start gap-2.5 text-xs text-[#5E4B70] dark:text-[#E6D6F3]">
              <Info size={16} className="shrink-0 mt-0.5 text-[#76569A] dark:text-[#E3AADD]" />
              <div>
                <strong>Prototype Demo Auth:</strong> Uses browser{' '}
                <code>localStorage</code> for preview purposes only (not secure
                production auth; structured for future Supabase integration).
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-[#F6BCBA]/35 border border-[#F6BCBA] text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]"
              >
                {error}
              </div>
            )}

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
                  <span>Remember me on this browser</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setResetNotice('');
                    setResetEmail(email);
                    setForgotOpen(true);
                  }}
                  className="font-bold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
                >
                  Forgot password?
                </button>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <Button type="submit" size="lg" className="flex-1">
                  Sign In <ArrowRight size={16} />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={handleDemoLogin}
                  className="flex-1"
                >
                  Demo Sign In (Ashu)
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
              Create a demo account
            </button>
          </p>
        </div>

        {/* Visual Side */}
        <AuthVisualPanel />
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password (Demo Preview)"
        maxWidth="max-w-md"
      >
        <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] mb-4">
          Password reset emails will be handled via Supabase Auth after backend
          integration. Enter an email below to preview the reset flow:
        </p>
        <form onSubmit={handleForgotSubmit} className="space-y-3">
          <input
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none"
          />
          {resetNotice && (
            <div className="p-3 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs">
              {resetNotice}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setForgotOpen(false)}>
              Close
            </Button>
            <Button type="submit">Preview Reset</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Login;
