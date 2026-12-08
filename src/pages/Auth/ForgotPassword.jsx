import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, Mail } from 'lucide-react';
import AuthLayout from './AuthLayout';
import FormInput from '../../components/common/FormInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { isValidEmail } from '../../utils/format';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!email.trim()) {
      setError('Email is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <AuthLayout
      title="Password recovery"
      subtitle="Email-based password reset is not configured on this local backend."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/[0.06] p-3.5 text-xs leading-relaxed text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            If you are already signed in, you can change your password anytime from{' '}
            <strong className="text-ink">Settings → Change password</strong>. Otherwise, you can sign in with the demo
            account (<code className="text-ink">demo@interviewai.dev</code> / <code className="text-ink">demo1234</code>)
            or register a new account.
          </p>
        </div>

        {submitted ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-surface/70 p-4 text-sm">
              <p className="font-medium text-ink">No email service configured for {email}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Local development instances do not send password reset emails. Return to sign in or create a new
                account.
              </p>
            </div>
            <PrimaryButton to="/login" className="w-full">
              Return to sign in
            </PrimaryButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormInput
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              icon={Mail}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError('');
              }}
              error={error}
              required
            />
            <PrimaryButton type="submit" size="lg" className="w-full">
              Continue
            </PrimaryButton>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
