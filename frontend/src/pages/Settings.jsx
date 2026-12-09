import { useState } from 'react';
import {
  User,
  Palette,
  Bell,
  Shield,
  Globe,
  LogOut,
  Trash2,
  RotateCcw,
  Sun,
  Moon,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  useAuth,
  useTheme,
  useAppData,
  useRouter,
} from '../hooks/useAppContexts';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';

const AVATAR_SWATCHES = [
  '#C8A8E9',
  '#E3AADD',
  '#C3C7F4',
  '#F6BCBA',
  '#F2DDDC',
  '#B6D8C0',
];

function Settings() {
  const { user, updateProfile, logout } = useAuth();
  const { dark, setThemeMode } = useTheme();
  const { settings, setSettings, clearLocalData, restoreSampleData } = useAppData();
  const { navigate } = useRouter();

  const [name, setName] = useState(user?.name || '');
  const [focusArea, setFocusArea] = useState(
    user?.focusArea || 'Personal Clarity & Well-being'
  );
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || '#C8A8E9');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [dataNotice, setDataNotice] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSaved(false);
    if (!name.trim()) {
      setProfileError('Name cannot be empty.');
      return;
    }

    setProfileSaving(true);
    try {
      const res = await updateProfile({
        name: name.trim(),
        focusArea: focusArea.trim(),
        bio: bio.trim(),
        avatarColor,
      });
      if (!res?.ok) {
        setProfileError(res?.error || 'Could not update profile.');
        return;
      }
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2400);
    } finally {
      setProfileSaving(false);
    }
  };

  const toggleNotificationPref = (key) => {
    setSettings((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key],
      },
    }));
  };

  const handleConfirmClear = () => {
    clearLocalData();
    setClearModalOpen(false);
    setDataNotice('All local prototype entries have been cleared.');
    setTimeout(() => setDataNotice(''), 3000);
  };

  const handleRestoreSample = () => {
    restoreSampleData();
    setDataNotice('Sample prototype data has been restored.');
    setTimeout(() => setDataNotice(''), 3000);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (name || 'A')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Profile */}
      <Card>
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-base font-extrabold flex items-center gap-2 m-0">
            <User size={18} /> Profile &amp; Personal Preferences
          </h3>
          {profileSaved && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs font-bold text-[#4C7A57] dark:text-[#A8E6BA]">
              <Check size={14} /> Profile Saved
            </span>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          {profileError && (
            <div className="p-2.5 rounded-xl bg-[#F6BCBA]/35 text-xs font-semibold text-[#7A2828] dark:text-[#FFD6D5]">
              {profileError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pb-3 border-b border-[#C8A8E9]/20">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-extrabold text-[#3A274B] shadow-sm"
              style={{ background: avatarColor }}
            >
              {initials}
            </div>
            <div>
              <div className="text-xs font-bold mb-1.5">Avatar Accent</div>
              <div className="flex items-center gap-2">
                {AVATAR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Select avatar color ${swatch}`}
                    onClick={() => setAvatarColor(swatch)}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      avatarColor === swatch
                        ? 'border-[#483957] dark:border-white scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ background: swatch }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="settings-name" className="block text-xs font-bold mb-1">
                Display Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white/80 dark:bg-[#201B2B] text-sm outline-none"
              />
            </div>

            <div>
              <label htmlFor="settings-email" className="block text-xs font-bold mb-1">
                Email
              </label>
              <input
                id="settings-email"
                type="email"
                value={user?.email || ''}
                readOnly
                className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-[#F4E7F8]/40 dark:bg-[#201B2B]/60 text-sm outline-none opacity-80 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="settings-focus" className="block text-xs font-bold mb-1">
                Primary Focus Area
              </label>
              <input
                id="settings-focus"
                type="text"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white/80 dark:bg-[#201B2B] text-sm outline-none"
              />
            </div>

            <div>
              <label htmlFor="settings-bio" className="block text-xs font-bold mb-1">
                Personal Note / Bio
              </label>
              <input
                id="settings-bio"
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="A short intention for your space..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white/80 dark:bg-[#201B2B] text-sm outline-none"
              />
            </div>
          </div>

          <Button type="submit" disabled={profileSaving}>
            {profileSaving ? 'Saving...' : 'Save Profile Changes'}
          </Button>
        </form>
      </Card>

      {/* Appearance & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="text-base font-extrabold flex items-center gap-2 mb-3">
            <Palette size={18} /> Appearance
          </h3>
          <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] mb-3">
            Choose your preferred visual theme. Saved automatically across visits.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              className={`p-4 rounded-2xl border text-left transition ${
                !dark
                  ? 'border-[#C8A8E9] ring-2 ring-[#C8A8E9]/50 bg-gradient-to-br from-[#F4E7F8] to-[#F2DDDC]'
                  : 'border-[#C8A8E9]/25 bg-white/50 dark:bg-[#201B2B]'
              }`}
            >
              <Sun size={18} className="mb-2 text-[#76569A]" />
              <div className="text-xs font-extrabold">Light Pastel</div>
              <div className="text-[11px] text-[#8E7E98] dark:text-[#C3B3CD]">
                Soft lavender &amp; blush
              </div>
            </button>

            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              className={`p-4 rounded-2xl border text-left transition ${
                dark
                  ? 'border-[#C8A8E9] ring-2 ring-[#C8A8E9]/50 bg-[#201B2B] text-[#F4E7F8]'
                  : 'border-[#C8A8E9]/25 bg-[#201B2B]/90 text-[#F4E7F8]'
              }`}
            >
              <Moon size={18} className="mb-2 text-[#E3AADD]" />
              <div className="text-xs font-extrabold">Calm Night</div>
              <div className="text-[11px] text-[#C3B3CD]">
                Deep plum &amp; soft contrast
              </div>
            </button>
          </div>
        </Card>

        <Card>
          <h3 className="text-base font-extrabold flex items-center gap-2 mb-3">
            <Bell size={18} /> Notification &amp; Reminder Preferences
          </h3>
          <div className="space-y-2.5">
            {[
              {
                key: 'dailyCheckin',
                label: 'Daily Mood & Reflection Reminder',
                desc: 'Gentle evening prompt to check in with yourself',
              },
              {
                key: 'goalDeadlines',
                label: 'Goal Deadline Alerts',
                desc: 'Notify when an active goal deadline is within 3 days',
              },
              {
                key: 'breakReminders',
                label: 'Mindful Break Nudges',
                desc: 'Prompt to step away after focus sessions',
              },
              {
                key: 'weeklySummary',
                label: 'Weekly Progress Digest',
                desc: 'Summarize completed goals and reflection streaks',
              },
            ].map((item) => {
              const enabled = Boolean(settings.notifications?.[item.key]);
              return (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#F4E7F8]/60 dark:bg-[#201B2B]/70 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-extrabold">{item.label}</div>
                    <div className="text-[11px] text-[#8E7E98] dark:text-[#C3B3CD]">
                      {item.desc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() => toggleNotificationPref(item.key)}
                    className="accent-[#C8A8E9] w-4 h-4 shrink-0"
                  />
                </label>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Privacy & Local Data + General */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <h3 className="text-base font-extrabold flex items-center gap-2 m-0">
            <Shield size={18} /> Privacy &amp; Local Prototype Data
          </h3>
          <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] leading-relaxed m-0">
            In this frontend prototype, your journal entries, notes, reflections, goals, mood logs, and AI companion chats are stored strictly inside your browser&apos;s{' '}
            <code>localStorage</code>. Nothing is sent to an external server yet.
          </p>

          {dataNotice && (
            <div className="p-2.5 rounded-xl bg-[#C3C7F4]/40 text-xs font-bold">
              {dataNotice}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Button
              variant="danger"
              size="sm"
              onClick={() => setClearModalOpen(true)}
            >
              <Trash2 size={14} /> Clear Local Data
            </Button>
            <Button variant="secondary" size="sm" onClick={handleRestoreSample}>
              <RotateCcw size={14} /> Restore Sample Data
            </Button>
          </div>
        </Card>

        <Card className="space-y-4">
          <h3 className="text-base font-extrabold flex items-center gap-2 m-0">
            <Globe size={18} /> General &amp; Account
          </h3>

          <div>
            <label htmlFor="settings-lang" className="block text-xs font-bold mb-1">
              Language Preference
            </label>
            <select
              id="settings-lang"
              value={settings.language}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, language: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-[#C8A8E9]/35 bg-white/80 dark:bg-[#201B2B] text-xs font-semibold outline-none"
            >
              <option value="English (India)">English (India)</option>
              <option value="English (Global)">English (Global)</option>
              <option value="Hindi (Preference saved for future localisation)">
                Hindi (Preference saved for future localisation)
              </option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-[#F4E7F8]/75 dark:bg-[#201B2B]/70 border border-[#C8A8E9]/20 text-xs space-y-1">
            <div className="font-extrabold flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#76569A] dark:text-[#E3AADD]" />
              About PGA (PGuidesA)
            </div>
            <p className="text-[#6E5C7E] dark:text-[#C3B3CD] m-0">
              An Indian personal guidance platform uniting emotional clarity, daily reflection, goal tracking, and mindful breaks.
            </p>
          </div>

          <Button variant="danger" onClick={handleLogout}>
            <LogOut size={15} /> Log Out
          </Button>
        </Card>
      </div>

      <Modal
        isOpen={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title="Clear All Local PGA Data?"
        maxWidth="max-w-md"
      >
        <p className="text-xs sm:text-sm text-[#6E5C7E] dark:text-[#C3B3CD] mb-4 leading-relaxed">
          This will permanently erase your local journal entries, notes, reflections, goals, mood history, and chat conversations from this browser&apos;s{' '}
          <code>localStorage</code>. Your current signed-in session will stay active.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setClearModalOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirmClear}>
            Yes, Clear Local Data
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default Settings;
