import { useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  Briefcase,
  Camera,
  Check,
  GraduationCap,
  Mail,
  Phone,
  Save,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import FormInput from '../../components/common/FormInput';
import SelectField from '../../components/common/SelectField';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardAnalytics } from '../../services/interviewService';
import { EXPERIENCE_LEVELS, JOB_ROLES, SKILL_LIBRARY } from '../../data/interviewOptions';
import { formatDate } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  phone: '',
  education: '',
  currentRole: '',
  experienceLevel: 'Fresher',
  skills: [],
  avatar: null,
};

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM, ...(user || {}) });
  const [skillDraft, setSkillDraft] = useState('');
  const [errors, setErrors] = useState({});
  const [stats, setStats] = useState({ total: 0, completed: 0, averageScore: 0 });

  useEffect(() => {
    if (user) setForm({ ...EMPTY_FORM, ...user });
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return undefined;
    getDashboardAnalytics()
      .then((data) => {
        if (!active || !data) return;
        setStats({
          total: data.total_interviews ?? 0,
          completed: data.completed_interviews ?? 0,
          averageScore: Math.round(data.average_score ?? 0),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const addSkill = (skill) => {
    const value = skill.trim();
    if (!value) return;
    if (form.skills.some((item) => item.toLowerCase() === value.toLowerCase())) {
      setSkillDraft('');
      return;
    }
    setForm((current) => ({ ...current, skills: [...current.skills, value] }));
    setSkillDraft('');
  };

  const removeSkill = (skill) => {
    setForm((current) => ({ ...current, skills: current.skills.filter((item) => item !== skill) }));
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file.', 'error');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Please choose an image smaller than 1.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, avatar: reader.result }));
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleSave = async () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Full name is required.';
    if (form.phone && form.phone.replace(/\D/g, '').length < 7) nextErrors.phone = 'Enter a valid phone number.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      showToast('Please fix the highlighted fields.', 'error');
      return;
    }

    setSaving(true);
    const result = await updateUser({
      name: form.name.trim(),
      phone: form.phone.trim(),
      education: form.education.trim(),
      currentRole: form.currentRole,
      experienceLevel: form.experienceLevel,
      skills: form.skills,
      avatar: form.avatar,
    });
    setSaving(false);

    if (result.error) {
      showToast(result.error, 'error');
      return;
    }

    setEditing(false);
    showToast('Profile updated and saved to your account.', 'success');
  };

  const handleCancel = () => {
    setForm({ ...EMPTY_FORM, ...user });
    setErrors({});
    setEditing(false);
  };

  const suggestions = SKILL_LIBRARY.filter(
    (skill) => !form.skills.some((item) => item.toLowerCase() === skill.toLowerCase()),
  ).slice(0, 4);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Your profile</h2>
          <p className="mt-1 text-sm text-muted">
            Keep your details current so interview setups can be tailored around you.
          </p>
        </div>
        {!editing ? (
          <PrimaryButton icon={User} size="sm" onClick={() => setEditing(true)}>
            Edit Profile
          </PrimaryButton>
        ) : (
          <div className="flex gap-2">
            <SecondaryButton size="sm" onClick={handleCancel}>
              Cancel
            </SecondaryButton>
            <PrimaryButton size="sm" icon={Save} onClick={handleSave} loading={saving}>
              Save Changes
            </PrimaryButton>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="card p-6 text-center">
            <div className="relative mx-auto w-fit">
              <Avatar name={form.name || 'User'} src={form.avatar} size="xl" />
              {editing && (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-card text-primary shadow-sm transition hover:bg-primary hover:text-white"
                    aria-label="Upload profile picture"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFile}
                    className="hidden"
                    aria-label="Profile picture file"
                  />
                </>
              )}
            </div>

            <h3 className="mt-4 text-base font-semibold text-ink">{form.name || 'Your name'}</h3>
            <p className="text-xs text-muted">{form.currentRole || 'Add your current role'}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              <Badge variant="primary">{form.experienceLevel}</Badge>
              <Badge>{user?.email}</Badge>
            </div>

            {editing && (
              <div className="mt-3 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Upload photo
                </button>
                {form.avatar && (
                  <button
                    type="button"
                    onClick={() => setForm((current) => ({ ...current, avatar: null }))}
                    className="text-xs font-medium text-muted hover:text-danger"
                  >
                    Remove
                  </button>
                )}
              </div>
            )}

            <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-4 text-left">
              <div>
                <dt className="text-[11px] text-muted">Interviews</dt>
                <dd className="text-lg font-semibold tabular-nums text-ink">{stats.total}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted">Average score</dt>
                <dd className="text-lg font-semibold tabular-nums text-ink">{stats.completed ? stats.averageScore : '—'}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] text-muted">
              Member since {user?.createdAt ? formatDate(user.createdAt) : 'today'}
            </p>
          </div>

          <div className="card p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-primary" /> Account sync
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Your profile fields and skills are saved on the InterviewAI backend and used to personalise your
              sessions.
            </p>
          </div>
        </aside>

        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-ink">Personal information</h3>
            <p className="mt-0.5 text-xs text-muted">This is how you appear across your workspace.</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormInput
                label="Full name"
                value={form.name}
                onChange={update('name')}
                error={errors.name}
                disabled={!editing}
                icon={User}
                required
              />
              <FormInput
                label="Email address"
                value={user?.email || ''}
                icon={Mail}
                disabled
                hint="Your sign-in email address."
              />
              <FormInput
                label="Phone number"
                value={form.phone}
                onChange={update('phone')}
                error={errors.phone}
                disabled={!editing}
                placeholder="+91 98765 43210"
                icon={Phone}
              />
              <FormInput
                label="Education"
                value={form.education}
                onChange={update('education')}
                disabled={!editing}
                placeholder="B.E. Computer Science"
                icon={GraduationCap}
              />
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-ink">Professional details</h3>
            <p className="mt-0.5 text-xs text-muted">Used to suggest interview defaults.</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Current job role"
                placeholder="Select your role"
                value={form.currentRole}
                onChange={update('currentRole')}
                disabled={!editing}
                options={JOB_ROLES.filter((role) => role !== 'Custom Role').map((role) => ({ value: role, label: role }))}
              />
              <SelectField
                label="Experience level"
                value={form.experienceLevel}
                onChange={update('experienceLevel')}
                disabled={!editing}
                options={EXPERIENCE_LEVELS.map((level) => ({ value: level, label: level }))}
              />
            </div>

            <div className="mt-5">
              <p className="label">Skills</p>
              <div className="flex flex-wrap gap-2">
                {form.skills.length === 0 && (
                  <p className="text-xs text-muted">No skills added yet. Add a few to personalise your practice.</p>
                )}
                {form.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                  >
                    {skill}
                    {editing && (
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="rounded p-0.5 transition hover:bg-primary/20"
                        aria-label={`Remove ${skill}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              {editing && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <FormInput
                    className="flex-1"
                    placeholder="Add a skill and press Enter"
                    value={skillDraft}
                    onChange={(event) => setSkillDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addSkill(skillDraft);
                      }
                    }}
                    icon={BookMarked}
                    aria-label="New skill"
                  />
                  <SecondaryButton size="md" icon={Check} onClick={() => addSkill(skillDraft)} className="sm:w-auto">
                    Add
                  </SecondaryButton>
                </div>
              )}

              {editing && suggestions.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted">Suggestions:</span>
                  {suggestions.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => addSkill(skill)}
                      className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted transition hover:border-primary/40 hover:text-primary"
                    >
                      + {skill}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {editing && (
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <SecondaryButton onClick={handleCancel}>Discard changes</SecondaryButton>
              <PrimaryButton icon={Save} onClick={handleSave} loading={saving}>
                Save Changes
              </PrimaryButton>
            </div>
          )}

          <p className="flex items-center gap-1.5 text-[11px] text-muted">
            <Briefcase className="h-3 w-3" /> Profile data is synced with your InterviewAI account.
          </p>
        </div>
      </div>
    </div>
  );
}
