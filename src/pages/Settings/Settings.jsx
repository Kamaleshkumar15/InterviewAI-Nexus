import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  Check,
  Database,
  KeyRound,
  Languages,
  LogOut,
  Mic,
  Moon,
  Palette,
  Save,
  ShieldCheck,
  Sliders,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import FormInput from '../../components/common/FormInput';
import SelectField from '../../components/common/SelectField';
import Badge from '../../components/common/Badge';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import { useAuth } from '../../context/AuthContext';
import { useInterview } from '../../context/InterviewContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { changePassword } from '../../services/authService';
import { clearInterviews } from '../../services/interviewService';
import { clearAppStorage } from '../../services/storage';
import {
  DIFFICULTIES,
  DURATIONS,
  JOB_ROLES,
  LANGUAGES,
} from '../../data/interviewOptions';
import { cn } from '../../utils/cn';

const PERMISSION_LABELS = {
  granted: 'Allowed',
  denied: 'Blocked',
  prompt: 'Not requested yet',
  unknown: 'Unknown',
  unsupported: 'Not supported',
};

function SectionCard({ icon: Icon, title, description, children, footer }) {
  return (
    <section className="card overflow-hidden">
      <header className="flex items-start gap-3 border-b border-line px-5 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>}
        </div>
      </header>
      <div className="px-5 py-5">{children}</div>
      {footer && <div className="border-t border-line bg-surface/50 px-5 py-3">{footer}</div>}
    </section>
  );
}

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const { settings, updateSettings } = useInterview();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [account, setAccount] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [accountErrors, setAccountErrors] = useState({});
  const [savingAccount, setSavingAccount] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);
  const [prefs, setPrefs] = useState({
    language: settings.language,
    difficulty: settings.difficulty,
    duration: settings.duration,
    preferredRoles: settings.preferredRoles || [],
  });
  const [permissions, setPermissions] = useState({ camera: 'unknown', microphone: 'unknown' });
  const [requestingMedia, setRequestingMedia] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    if (user) setAccount({ name: user.name, phone: user.phone || '' });
  }, [user]);

  useEffect(() => {
    if (!navigator.permissions?.query) {
      setPermissions({ camera: 'unsupported', microphone: 'unsupported' });
      return;
    }
    let active = true;
    Promise.allSettled([
      navigator.permissions.query({ name: 'camera' }),
      navigator.permissions.query({ name: 'microphone' }),
    ]).then(([camera, microphone]) => {
      if (!active) return;
      setPermissions({
        camera: camera.status === 'fulfilled' ? camera.value.state : 'unsupported',
        microphone: microphone.status === 'fulfilled' ? microphone.value.state : 'unsupported',
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleRole = (role) => {
    setPrefs((current) => {
      const exists = current.preferredRoles.includes(role);
      const next = exists
        ? current.preferredRoles.filter((item) => item !== role)
        : [...current.preferredRoles, role];
      return { ...current, preferredRoles: next.length ? next : current.preferredRoles };
    });
  };

  const saveAccount = async () => {
    const nextErrors = {};
    if (!account.name.trim()) nextErrors.name = 'Full name is required.';
    if (account.phone && account.phone.replace(/\D/g, '').length < 7) nextErrors.phone = 'Enter a valid phone number.';
    setAccountErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSavingAccount(true);
    const result = await updateUser({ name: account.name.trim(), phone: account.phone.trim() });
    setSavingAccount(false);
    if (result.error) {
      showToast(result.error, 'error');
      return;
    }
    showToast('Account information updated.', 'success');
  };

  const savePassword = async () => {
    const nextErrors = {};
    if (!passwords.current) nextErrors.current = 'Enter your current password.';
    if (!passwords.next) nextErrors.next = 'Enter a new password.';
    else if (passwords.next.length < 6) nextErrors.next = 'Use at least 6 characters.';
    if (passwords.next !== passwords.confirm) nextErrors.confirm = 'Passwords do not match.';
    setPasswordErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSavingPassword(true);
    const result = await changePassword(passwords.current, passwords.next);
    setSavingPassword(false);
    if (result.error) {
      setPasswordErrors({ current: result.error });
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    showToast('Password updated on your account.', 'success');
  };

  const savePreferences = () => {
    updateSettings({
      language: prefs.language,
      difficulty: prefs.difficulty,
      duration: Number(prefs.duration),
      preferredRoles: prefs.preferredRoles,
    });
    showToast('Interview preferences saved.', 'success');
  };

  const handleTheme = (next) => {
    setTheme(next);
    updateSettings({ theme: next });
    showToast(`${next === 'dark' ? 'Dark' : 'Light'} appearance enabled.`, 'info');
  };

  const requestMediaPermissions = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('This browser does not expose media permissions.', 'error');
      return;
    }
    setRequestingMedia(true);
    let timerId;
    try {
      const stream = await Promise.race([
        navigator.mediaDevices.getUserMedia({ video: true, audio: true }),
        new Promise((_, reject) => {
          timerId = setTimeout(() => {
            const err = new Error('Media permission request timed out');
            err.name = 'TimeoutError';
            reject(err);
          }, 12000);
        }),
      ]);
      stream.getTracks().forEach((track) => track.stop());
      setPermissions({ camera: 'granted', microphone: 'granted' });
      showToast('Camera and microphone access granted.', 'success');
    } catch (error) {
      setPermissions((current) => ({
        camera: error?.name === 'NotAllowedError' ? 'denied' : current.camera,
        microphone: error?.name === 'NotAllowedError' ? 'denied' : current.microphone,
      }));
      showToast(
        error?.name === 'TimeoutError'
          ? 'Camera check timed out. Open http://127.0.0.1:5173 in Chrome or Edge to grant hardware permissions.'
          : 'Access was not granted. You can allow it from your browser settings.',
        'error',
      );
    } finally {
      clearTimeout(timerId);
      setRequestingMedia(false);
    }
  };

  const handleConfirm = async () => {
    if (dialog === 'history') {
      setClearingHistory(true);
      try {
        await clearInterviews();
        showToast('Interview history cleared.', 'success');
      } catch (error) {
        showToast(error.message || 'Could not clear interview history.', 'error');
      } finally {
        setClearingHistory(false);
      }
    }
    if (dialog === 'reset') {
      clearAppStorage();
      logout();
      showToast('Local preferences cleared and signed out.', 'info', 4200);
      navigate('/login', { replace: true });
    }
    setDialog(null);
  };

  const roles = useMemo(() => JOB_ROLES.filter((role) => role !== 'Custom Role'), []);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Settings</h2>
        <p className="mt-1 text-sm text-muted">
          Manage your account, interview defaults, appearance and media permissions.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/[0.05] px-4 py-3 text-xs leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          Account details, passwords and interview records are synced with the InterviewAI backend. Theme and UI
          preferences are saved locally on this device.
        </p>
      </div>

      <SectionCard
        icon={User}
        title="Account settings"
        description="Update the personal information attached to your profile."
        footer={
          <div className="flex justify-end">
            <PrimaryButton size="sm" icon={Save} onClick={saveAccount} loading={savingAccount}>
              Save changes
            </PrimaryButton>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Full name"
            value={account.name}
            onChange={(event) => {
              setAccount((current) => ({ ...current, name: event.target.value }));
              setAccountErrors((current) => ({ ...current, name: undefined }));
            }}
            error={accountErrors.name}
            icon={User}
            required
          />
          <FormInput
            label="Email address"
            value={user?.email || ''}
            disabled
            hint="Your account sign-in email."
          />
          <FormInput
            label="Phone number"
            value={account.phone}
            onChange={(event) => {
              setAccount((current) => ({ ...current, phone: event.target.value }));
              setAccountErrors((current) => ({ ...current, phone: undefined }));
            }}
            error={accountErrors.phone}
            placeholder="+91 98765 43210"
          />
        </div>
      </SectionCard>

      <SectionCard
        icon={KeyRound}
        title="Change password"
        description="Update your account password (hashed with bcrypt on the backend)."
        footer={
          <div className="flex justify-end">
            <PrimaryButton size="sm" icon={KeyRound} onClick={savePassword} loading={savingPassword}>
              Update password
            </PrimaryButton>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <FormInput
            label="Current password"
            type="password"
            value={passwords.current}
            onChange={(event) => {
              setPasswords((current) => ({ ...current, current: event.target.value }));
              setPasswordErrors((current) => ({ ...current, current: undefined }));
            }}
            error={passwordErrors.current}
            autoComplete="current-password"
          />
          <FormInput
            label="New password"
            type="password"
            value={passwords.next}
            onChange={(event) => {
              setPasswords((current) => ({ ...current, next: event.target.value }));
              setPasswordErrors((current) => ({ ...current, next: undefined }));
            }}
            error={passwordErrors.next}
            autoComplete="new-password"
          />
          <FormInput
            label="Confirm new password"
            type="password"
            value={passwords.confirm}
            onChange={(event) => {
              setPasswords((current) => ({ ...current, confirm: event.target.value }));
              setPasswordErrors((current) => ({ ...current, confirm: undefined }));
            }}
            error={passwordErrors.confirm}
            autoComplete="new-password"
          />
        </div>
      </SectionCard>

      <SectionCard
        icon={Sliders}
        title="Interview preferences"
        description="Defaults applied when you start a new interview setup."
        footer={
          <div className="flex justify-end">
            <PrimaryButton size="sm" icon={Save} onClick={savePreferences}>
              Save preferences
            </PrimaryButton>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField
            label="Default language"
            value={prefs.language}
            onChange={(event) => setPrefs((current) => ({ ...current, language: event.target.value }))}
            options={LANGUAGES.map((value) => ({ value, label: value }))}
          />
          <SelectField
            label="Default difficulty"
            value={prefs.difficulty}
            onChange={(event) => setPrefs((current) => ({ ...current, difficulty: event.target.value }))}
            options={DIFFICULTIES.map((item) => ({ value: item.id, label: item.id }))}
          />
          <SelectField
            label="Default duration"
            value={String(prefs.duration)}
            onChange={(event) => setPrefs((current) => ({ ...current, duration: Number(event.target.value) }))}
            options={DURATIONS.map((value) => ({ value: String(value), label: `${value} minutes` }))}
          />
        </div>

        <div className="mt-5">
          <p className="label flex items-center gap-1.5">
            <Languages className="h-3.5 w-3.5" /> Preferred job roles
          </p>
          <p className="mb-2.5 text-xs text-muted">Selected roles appear as quick picks when you start a session.</p>
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => {
              const active = prefs.preferredRoles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition',
                    active
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-line bg-card text-muted hover:border-primary/30 hover:text-ink',
                  )}
                >
                  {active && <Check className="h-3 w-3" />}
                  {role}
                </button>
              );
            })}
          </div>
        </div>
      </SectionCard>

      <SectionCard icon={Palette} title="Appearance" description="Choose how InterviewAI looks on this device.">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { id: 'light', label: 'Light mode', icon: Sun, preview: 'bg-stone-100 border-stone-200', bar: 'bg-white' },
            { id: 'dark', label: 'Dark mode', icon: Moon, preview: 'bg-stone-900 border-stone-700', bar: 'bg-stone-800' },
          ].map((option) => {
            const active = theme === option.id;
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => handleTheme(option.id)}
                aria-pressed={active}
                className={cn(
                  'flex items-center gap-3 rounded-xl border p-3 text-left transition',
                  active ? 'border-primary bg-primary/[0.05]' : 'border-line hover:border-primary/30',
                )}
              >
                <span className={cn('flex h-14 w-20 shrink-0 flex-col justify-between rounded-lg border p-2', option.preview)}>
                  <span className={cn('h-2 w-8 rounded-sm', option.bar)} />
                  <span className={cn('h-6 w-full rounded-sm', option.bar)} />
                </span>
                <span className="flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
                    <Icon className="h-4 w-4" /> {option.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {option.id === 'light' ? 'Bright surfaces with slate text' : 'Low-light surfaces with soft contrast'}
                  </span>
                </span>
                {active && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        icon={ShieldCheck}
        title="Privacy"
        description="Camera and microphone access is requested only when you enable it during an interview."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { key: 'camera', label: 'Camera permission', icon: Camera },
            { key: 'microphone', label: 'Microphone permission', icon: Mic },
          ].map((item) => {
            const state = permissions[item.key];
            const Icon = item.icon;
            return (
              <div key={item.key} className="rounded-xl border border-line p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    <Icon className="h-4 w-4 text-muted" /> {item.label}
                  </p>
                  <Badge
                    variant={state === 'granted' ? 'success' : state === 'denied' ? 'danger' : 'neutral'}
                  >
                    {PERMISSION_LABELS[state] || state}
                  </Badge>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  {state === 'denied'
                    ? 'Blocked in your browser. Re-enable it from the site settings icon in the address bar.'
                    : 'Nothing is recorded, stored or uploaded. Video and audio stay on this device.'}
                </p>
              </div>
            );
          })}
        </div>

        <SecondaryButton
          size="sm"
          icon={Camera}
          className="mt-4"
          onClick={requestMediaPermissions}
          disabled={requestingMedia}
        >
          {requestingMedia ? 'Requesting…' : 'Check camera & microphone access'}
        </SecondaryButton>

        <div className="mt-6 rounded-xl border border-line bg-surface/60 p-4">
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
            <Database className="h-4 w-4 text-primary" /> Data management
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Clear your saved interviews from the server or reset local browser preferences.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <SecondaryButton
              size="sm"
              icon={Trash2}
              onClick={() => setDialog('history')}
              disabled={clearingHistory}
              className="hover:border-danger/40 hover:bg-danger/5 hover:text-danger"
            >
              Clear interview history
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              icon={LogOut}
              onClick={() => setDialog('reset')}
              className="hover:border-danger/40 hover:bg-danger/5 hover:text-danger"
            >
              Reset local preferences & sign out
            </SecondaryButton>
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            Clearing interview history permanently deletes all your interview sessions and reports.
          </p>
        </div>
      </SectionCard>

      <ConfirmationDialog
        open={dialog === 'history'}
        onClose={() => !clearingHistory && setDialog(null)}
        onConfirm={handleConfirm}
        title="Clear interview history?"
        description="All saved interviews and reports on your account will be permanently deleted. Your profile and preferences stay intact."
        confirmLabel={clearingHistory ? 'Clearing…' : 'Clear history'}
        danger
      />

      <ConfirmationDialog
        open={dialog === 'reset'}
        onClose={() => setDialog(null)}
        onConfirm={handleConfirm}
        title="Reset local preferences & sign out?"
        description="Your local theme, interview defaults and session token in this browser will be cleared and you will be signed out."
        confirmLabel="Reset & sign out"
        danger
      />
    </div>
  );
}
