import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Video,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../../components/dashboard/StatCard';
import InterviewCard from '../../components/dashboard/InterviewCard';
import EmptyState from '../../components/common/EmptyState';
import LoadingState from '../../components/common/LoadingState';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import Badge from '../../components/common/Badge';
import ProgressBar from '../../components/common/ProgressBar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardAnalytics, getInterviews, getPerformanceAnalytics } from '../../services/interviewService';
import { CHART_COLORS, tooltipStyle } from '../../components/analytics/chartTheme';
import { greeting } from '../../utils/format';

const PRACTICE_PLANS = [
  {
    icon: Video,
    title: '20-minute technical mock',
    description: 'Frontend · Intermediate · 10 questions',
    tag: 'Recommended',
  },
  {
    icon: Target,
    title: 'Behavioural deep dive',
    description: 'Mixed · Beginner · 5 questions',
    tag: 'Quick session',
  },
  {
    icon: BookOpen,
    title: 'System design warm-up',
    description: 'AI Engineer · Advanced · 5 questions',
    tag: 'Stretch',
  },
];

function skillNote(score, label) {
  if (!score) return `Complete an interview to measure your ${label.toLowerCase()}.`;
  if (score >= 80) return 'Strong consistency across your completed sessions.';
  if (score >= 65) return 'Solid foundation — add concrete metrics and edge cases.';
  return 'Priority area to focus on in your next practice session.';
}

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [trend, setTrend] = useState([]);
  const [recentInterviews, setRecentInterviews] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getDashboardAnalytics(),
      getPerformanceAnalytics(),
      getInterviews({ limit: 5 }),
    ])
      .then(([dashData, perfData, list]) => {
        if (!active) return;
        setDashboard(dashData);
        setTrend((perfData?.score_trend || []).slice(-6).map((point) => ({
          label: point.label,
          score: Math.round(point.score),
        })));
        setRecentInterviews(list.slice(0, 3));
      })
      .catch((error) => {
        if (active) showToast(error.message || 'Could not load dashboard metrics.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, showToast]);

  if (loading) {
    return <LoadingState label="Loading your dashboard…" />;
  }

  const totalInterviews = dashboard?.total_interviews ?? 0;
  const completedCount = dashboard?.completed_interviews ?? 0;
  const averageScore = Math.round(dashboard?.average_score ?? 0);
  const improvement = Math.round(dashboard?.improvement_percentage ?? 0);
  const skillFocus = (dashboard?.skill_scores || []).slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {greeting()}, {user?.name?.split(' ')[0] || 'there'}
            </h2>
            <span aria-hidden="true">👋</span>
          </div>
          <p className="mt-1 text-sm text-muted">
            You have completed {completedCount} {completedCount === 1 ? 'interview' : 'interviews'} so far. Keep the momentum going.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SecondaryButton to="/analytics" size="sm" icon={BarChart3}>
            Analytics
          </SecondaryButton>
          <PrimaryButton to="/interview/setup" size="sm" icon={Plus}>
            New Interview
          </PrimaryButton>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Interviews" value={totalInterviews} icon={Video} hint="all saved sessions" />
        <StatCard
          label="Completed Interviews"
          value={completedCount}
          icon={CheckCircle2}
          hint="reports generated"
          tone="success"
        />
        <StatCard label="Average Score" value={`${averageScore}`} icon={Award} hint="out of 100" tone="secondary" />
        <StatCard
          label="Improvement Progress"
          value={`${improvement > 0 ? '+' : ''}${improvement}%`}
          icon={TrendingUp}
          delta={improvement}
          hint="first vs latest score"
          tone="warning"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-700 via-primary-600 to-secondary p-6 shadow-lift sm:p-7">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(4,120,87,0.35),transparent_60%)]" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-md">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white">
                  <Sparkles className="h-3 w-3" /> Ready when you are
                </span>
                <h3 className="mt-3 text-xl font-bold tracking-tight text-white">Start a new AI interview</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/85">
                  Pick your role and difficulty, then step into the interview room with Alex. Sessions take 10–30
                  minutes.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {['Frontend Developer', 'AI Engineer', 'Data Analyst'].map((role) => (
                    <span key={role} className="rounded-lg border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] text-white">
                      {role}
                    </span>
                  ))}
                </div>
              </div>
              <PrimaryButton
                to="/interview/setup"
                size="lg"
                icon={ArrowRight}
                className="shrink-0 !bg-white !text-primary-700 shadow-none hover:!bg-primary-50"
              >
                Start Interview
              </PrimaryButton>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <header className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Recent interview history</h2>
                <p className="mt-0.5 text-xs text-muted">Your latest practice sessions</p>
              </div>
              <Link to="/interviews" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </header>

            <div className="mt-4 space-y-3">
              {recentInterviews.length === 0 ? (
                <EmptyState
                  compact
                  icon={Video}
                  title="No interviews yet"
                  description="Your sessions will appear here once you start your first mock interview."
                  action={
                    <PrimaryButton to="/interview/setup" size="sm">
                      Start your first interview
                    </PrimaryButton>
                  }
                />
              ) : (
                recentInterviews.map((interview) => (
                  <InterviewCard key={interview.id} interview={interview} />
                ))
              )}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Performance overview</h2>
                <p className="mt-0.5 text-xs text-muted">Score trend, last 6 sessions</p>
              </div>
              <Badge variant="success" icon={TrendingUp}>
                {averageScore} avg
              </Badge>
            </header>

            <div className="mt-4 h-[190px] w-full text-muted">
              {trend.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 6, right: 4, left: -26, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.28} />
                        <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.16} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: 'currentColor', fontSize: 11 }} tickLine={false} axisLine={false} width={38} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}/100`, 'Score']} />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke={CHART_COLORS.primary}
                      strokeWidth={2.5}
                      fill="url(#dashScore)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-line text-xs text-muted">
                  Complete an interview to see your trend.
                </div>
              )}
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <header className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold text-ink">Skill focus</h2>
            </header>
            <div className="mt-4 space-y-4">
              {skillFocus.length ? (
                skillFocus.map((item) => {
                  const score = Math.round(item.score || 0);
                  return (
                    <div key={item.skill}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink">{item.skill}</span>
                        <span className="tabular-nums text-muted">{score}%</span>
                      </div>
                      <ProgressBar
                        value={score}
                        size="sm"
                        className="mt-1.5"
                        tone={score >= 75 ? 'primary' : score >= 65 ? 'warning' : 'danger'}
                      />
                      <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{skillNote(score, item.skill)}</p>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-muted">Complete an interview to unlock skill scores.</p>
              )}
            </div>
            <Link
              to="/analytics"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              See skill breakdown <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </div>
      </div>

      <section className="card p-5 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Suggested practice sessions</h2>
            <p className="mt-0.5 text-xs text-muted">Quick presets to jump right into practice</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Flame className="h-3.5 w-3.5 text-warning" /> {dashboard?.practice_minutes ?? 0} min practised
          </span>
        </header>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {PRACTICE_PLANS.map(({ icon: Icon, title, description, tag }) => (
            <div key={title} className="flex flex-col rounded-xl border border-line p-4 transition hover:border-primary/30">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-line/60 px-2 py-0.5 text-[10px] font-medium text-muted">{tag}</span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-muted">{description}</p>
              <Link
                to="/interview/setup"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <CalendarClock className="h-3.5 w-3.5" /> Set this up
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
