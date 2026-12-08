import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BrainCircuit,
  Briefcase,
  Clock,
  Code2,
  Database,
  GraduationCap,
  Languages,
  LayoutTemplate,
  ListChecks,
  Palette,
  Play,
  Server,
  ShieldQuestion,
  Sparkles,
  Terminal,
  Users,
  Wand2,
} from 'lucide-react';
import OptionGroup from '../../components/interview/OptionGroup';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import FormInput from '../../components/common/FormInput';
import Badge from '../../components/common/Badge';
import { useInterview } from '../../context/InterviewContext';
import { useToast } from '../../context/ToastContext';
import { createInterview, startInterview } from '../../services/interviewService';
import {
  DIFFICULTIES,
  DURATIONS,
  EXPERIENCE_LEVELS,
  INTERVIEW_TYPES,
  JOB_ROLES,
  LANGUAGES,
  QUESTION_COUNTS,
  findInterviewType,
} from '../../data/interviewOptions';

const ROLE_ICONS = {
  'Frontend Developer': LayoutTemplate,
  'Backend Developer': Server,
  'Full Stack Developer': Code2,
  'Python Developer': Terminal,
  'Java Developer': Code2,
  'AI Engineer': BrainCircuit,
  'Machine Learning Engineer': BrainCircuit,
  'Data Analyst': Database,
  'UI/UX Designer': Palette,
  'Custom Role': Wand2,
};

const TYPE_ICONS = {
  technical: Code2,
  hr: Users,
  behavioral: ShieldQuestion,
  mixed: Sparkles,
};

export default function InterviewSetup() {
  const { setup, setSetup, setActiveSession, settings } = useInterview();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const initialRole = JOB_ROLES.includes(setup.jobRole) ? setup.jobRole : setup.jobRole ? 'Custom Role' : '';
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [customRole, setCustomRole] = useState(JOB_ROLES.includes(setup.jobRole) ? '' : setup.jobRole || '');
  const [interviewType, setInterviewType] = useState(setup.interviewType || 'technical');
  const [difficulty, setDifficulty] = useState(setup.difficulty || settings.difficulty);
  const [experienceLevel, setExperienceLevel] = useState(setup.experienceLevel || 'Fresher');
  const [duration, setDuration] = useState(setup.duration || settings.duration);
  const [questionCount, setQuestionCount] = useState(setup.questionCount || 10);
  const [language, setLanguage] = useState(setup.language || settings.language);
  const [errors, setErrors] = useState({});
  const [starting, setStarting] = useState(false);

  const roleOptions = useMemo(
    () =>
      JOB_ROLES.map((role) => ({
        value: role,
        label: role,
        icon: ROLE_ICONS[role],
      })),
    [],
  );

  const typeOptions = useMemo(
    () =>
      INTERVIEW_TYPES.map((type) => ({
        value: type.id,
        label: type.label,
        description: type.description,
        icon: TYPE_ICONS[type.id],
      })),
    [],
  );

  const finalRole = selectedRole === 'Custom Role' ? customRole.trim() : selectedRole;
  const typeMeta = findInterviewType(interviewType);

  const handleStart = async () => {
    if (starting) return;
    const nextErrors = {};
    if (!selectedRole) nextErrors.role = 'Select the job role you want to practise for.';
    if (selectedRole === 'Custom Role' && customRole.trim().length < 2) {
      nextErrors.customRole = 'Enter the custom role name (at least 2 characters).';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      showToast('Please complete the required fields before starting.', 'error');
      return;
    }

    const nextConfig = {
      jobRole: finalRole,
      interviewType,
      interviewTypeLabel: typeMeta.label,
      difficulty,
      experienceLevel,
      duration: Number(duration),
      questionCount: Number(questionCount),
      language,
    };
    setSetup(nextConfig);

    setStarting(true);
    try {
      const created = await createInterview(nextConfig);
      const started = await startInterview(created.id);
      setActiveSession(started);
      showToast('Interview started. Entering the live room…', 'success');
      navigate(`/interview/live/${started.id}`);
    } catch (error) {
      showToast(error.message || 'Could not start the interview.', 'error');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Configure your interview</h2>
            <Badge variant="primary">Step 1 of 2</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            Tell us what you want to practise. Everything is saved locally so you can pick up where you left off.
          </p>
        </div>
        <SecondaryButton to="/dashboard" size="sm">
          Back to dashboard
        </SecondaryButton>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Briefcase className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">Job role</h3>
                <p className="text-xs text-muted">Questions are tailored to the role you select.</p>
              </div>
            </div>

            <OptionGroup
              label="Which role are you preparing for?"
              options={roleOptions}
              value={selectedRole}
              onChange={(value) => {
                setSelectedRole(value);
                setErrors((current) => ({ ...current, role: undefined, customRole: undefined }));
              }}
              error={errors.role}
            >
              {selectedRole === 'Custom Role' && (
                <div className="mt-3">
                  <FormInput
                    label="Custom role name"
                    placeholder="e.g. Site Reliability Engineer"
                    value={customRole}
                    onChange={(event) => {
                      setCustomRole(event.target.value);
                      setErrors((current) => ({ ...current, customRole: undefined }));
                    }}
                    error={errors.customRole}
                    icon={Wand2}
                    maxLength={60}
                  />
                </div>
              )}
            </OptionGroup>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ListChecks className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">Format & difficulty</h3>
                <p className="text-xs text-muted">Choose the style of interview and how hard it should be.</p>
              </div>
            </div>

            <div className="space-y-6">
              <OptionGroup
                label="Interview type"
                options={typeOptions}
                value={interviewType}
                onChange={setInterviewType}
                columns={2}
              />

              <OptionGroup
                label="Difficulty"
                options={DIFFICULTIES.map((item) => ({
                  value: item.id,
                  label: item.id,
                  description: item.description,
                  icon: GraduationCap,
                }))}
                value={difficulty}
                onChange={setDifficulty}
                columns={3}
              />

              <OptionGroup
                label="Experience level"
                options={EXPERIENCE_LEVELS.map((level) => ({ value: level, label: level }))}
                value={experienceLevel}
                onChange={setExperienceLevel}
                columns={3}
              />
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">Session length</h3>
                <p className="text-xs text-muted">Duration, number of questions and interview language.</p>
              </div>
            </div>

            <div className="space-y-6">
              <OptionGroup
                label="Interview duration"
                options={DURATIONS.map((value) => ({ value: String(value), label: `${value} Minutes` }))}
                value={String(duration)}
                onChange={(value) => setDuration(Number(value))}
                columns={3}
              />

              <OptionGroup
                label="Number of questions"
                options={QUESTION_COUNTS.map((value) => ({
                  value: String(value),
                  label: `${value} Questions`,
                }))}
                value={String(questionCount)}
                onChange={(value) => setQuestionCount(Number(value))}
                columns={3}
              />

              <OptionGroup
                label="Interview language"
                hint="Select your preferred interview language."
                options={LANGUAGES.map((value) => ({
                  value,
                  label: value,
                  icon: Languages,
                }))}
                value={language}
                onChange={setLanguage}
                columns={2}
              />
            </div>
          </section>

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <SecondaryButton to="/dashboard">Cancel</SecondaryButton>
            <PrimaryButton icon={Play} onClick={handleStart} size="lg" loading={starting}>
              Start Interview
            </PrimaryButton>
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <div className="border-b border-line bg-surface/60 px-5 py-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-ink">Interview summary</h3>
              </div>
              <p className="mt-1 text-xs text-muted">Review the configuration before you begin.</p>
            </div>

            <dl className="divide-y divide-line">
              {[
                { label: 'Job role', value: finalRole || 'Not selected' },
                { label: 'Interview type', value: typeMeta.label },
                { label: 'Difficulty', value: difficulty },
                { label: 'Experience', value: experienceLevel },
                { label: 'Duration', value: `${duration} minutes` },
                { label: 'Questions', value: `${questionCount} questions` },
                { label: 'Language', value: language },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3 px-5 py-3">
                  <dt className="text-xs text-muted">{item.label}</dt>
                  <dd className="text-right text-xs font-semibold text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>

            <div className="space-y-3 border-t border-line px-5 py-4">
              <div className="rounded-xl bg-primary/[0.06] p-3">
                <p className="text-[11px] leading-relaxed text-muted">
                  <span className="font-semibold text-primary">Live AI evaluation:</span> questions are tailored to
                  your role, answers are scored in real time, and a full report is saved to your account.
                </p>
              </div>
              <PrimaryButton className="w-full" icon={Play} onClick={handleStart} loading={starting}>
                Start Interview
              </PrimaryButton>
              <p className="text-center text-[11px] text-muted">Camera and microphone are optional.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
