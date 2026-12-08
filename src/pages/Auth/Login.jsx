import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, LogIn, Mail, Sparkles } from 'lucide-react';
import AuthLayout from './AuthLayout';
import FormInput from '../../components/common/FormInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isValidEmail } from '../../utils/format';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from || '/dashboard';

  const update = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = 'Email is required.';
    else if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    else if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const result = await login({ email: form.email, password: form.password, remember: form.remember });
    setSubmitting(false);

    if (result.error) {
      setFormError(result.error);
      return;
    }

    showToast(`Welcome back, ${result.user.name.split(' ')[0]}!`, 'success');
    navigate(redirectTo, { replace: true });
  };

  const useDemoAccount = () => {
    setForm({ email: 'demo@interviewai.dev', password: 'demo1234', remember: true });
    setErrors({});
    setFormError('');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your workspace to continue practising and review your latest feedback."
      badge={
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
          <Sparkles className="h-3 w-3" /> InterviewAI Workspace
        </span>
      }
      footer={
        <>
          New to InterviewAI?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-danger/25 bg-danger/5 px-3.5 py-2.5 text-sm text-danger" role="alert">
            {formError}
          </div>
        )}

        <FormInput
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          icon={Mail}
          value={form.email}
          onChange={update('email')}
          error={errors.email}
          required
        />

        <FormInput
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="At least 6 characters"
          icon={Lock}
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          required
        />

        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={form.remember}
              onChange={update('remember')}
              className="h-4 w-4 rounded border-line text-primary focus:ring-primary/30"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>

        <PrimaryButton type="submit" size="lg" className="w-full" icon={LogIn} loading={submitting}>
          Sign In
        </PrimaryButton>

        <button
          type="button"
          onClick={useDemoAccount}
          className="w-full rounded-xl border border-dashed border-line px-4 py-2.5 text-xs font-medium text-muted transition hover:border-primary/40 hover:text-primary"
        >
          Fill demo credentials — demo@interviewai.dev / demo1234
        </button>
      </form>
    </AuthLayout>
  );
}
