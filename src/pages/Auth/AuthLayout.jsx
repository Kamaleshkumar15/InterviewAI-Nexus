import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import Logo from '../../components/common/Logo';

const HIGHLIGHTS = [
  'Nine job roles plus a custom role option',
  'Technical, HR, behavioural and mixed formats',
  'Live WebSocket scoring and follow-up questions',
  'Persistent history, reports and analytics on your account',
];

export default function AuthLayout({ title, subtitle, children, footer, badge }) {
  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-stone-950 p-10 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(16, 185, 129,0.45),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(20, 184, 166,0.35),transparent_55%)]" />
        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-white/70 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to site
          </Link>
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/85">
            <Sparkles className="h-3.5 w-3.5" /> InterviewAI Workspace
          </span>
          <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-white">
            Practise the interview before it matters.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/65">
            InterviewAI gives you a realistic room, a structured report and a record of your progress — so the real
            conversation feels like the second time.
          </p>

          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-white/80">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary-300" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
          <p className="text-sm leading-relaxed text-white/80">
            “The transcript review is what changed how I answer. I could see exactly where I lost the interviewer.”
          </p>
          <p className="mt-3 text-xs text-white/50">InterviewAI practice workflow</p>
        </div>
      </aside>

      <main className="flex w-full flex-1 flex-col px-5 py-8 sm:px-8 lg:px-16">
        <div className="flex items-center justify-between lg:justify-end">
          <Logo className="lg:hidden" />
          <Link to="/" className="text-sm font-medium text-muted transition hover:text-primary">
            Back to home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-7">
            {badge && <div className="mb-4">{badge}</div>}
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
          </div>

          <div className="card p-6 sm:p-7">{children}</div>

          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </div>

        <p className="mx-auto max-w-md text-center text-[11px] leading-relaxed text-muted">
          Authenticated with JWT and bcrypt password hashing via the InterviewAI FastAPI backend.
        </p>
      </main>
    </div>
  );
}
