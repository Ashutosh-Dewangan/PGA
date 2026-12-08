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
  Info,
} from 'lucide-react';
import { useAuth, useRouter, useTheme } from '../hooks/useAppContexts';
import AuthVisualPanel from '../components/common/AuthVisualPanel';
import Button from '../components/common/Button';

export function Signup() {
  const { signup } = useAuth();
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

  const handleSubmit = (e) => {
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
      setError('Please accept the prototype terms & privacy notice to continue.');
      return;
    }

    const res = signup({ name, email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/dashboard', null, { replace: true });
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

            <div className="mb-5">
              <h1 className="text-2xl sm:text-3xl font-extrabold mb-1.5">
                Start your PGA journey
              </h1>
              <p className="text-sm text-[#8E7E98] dark:text-[#C3B3CD] m-0">
                Set up a local demo profile to save your goals, reflections, and progress.
              </p>
            </div>

            <div className="mb-5 p-3 rounded-2xl bg-[#F4E7F8]/80 dark:bg-[#3A2F4B]/80 border border-[#C8A8E9]/35 flex items-start gap-2.5 text-xs text-[#5E4B70] dark:text-[#E6D6F3]">
              <Info size={16} className="shrink-0 mt-0.5 text-[#76569A] dark:text-[#E3AADD]" />
              <div>
                <strong>Demo Signup:</strong> Stored only in your browser&apos;s{' '}
                <code>localStorage</code> for prototype testing; Supabase Auth will
                power production accounts.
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
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#C8A8E9]/35 bg-white dark:bg-[#201B2B] text-sm outline-none focus:border-[#C8A8E9]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((s) => !s)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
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
                  I understand this is a local prototype using browser{' '}
                  <code>localStorage</code>, and PGA is a personal guidance platform
                  — not a medical or emergency service.
                </span>
              </label>

              <Button type="submit" size="lg" className="w-full mt-2">
                Create Demo Account <ArrowRight size={16} />
              </Button>
            </form>
          </div>

          <p className="text-xs text-center text-[#8E7E98] dark:text-[#C3B3CD] mt-6 mb-0">
            Already have a demo account?{' '}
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
