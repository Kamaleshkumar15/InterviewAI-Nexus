import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Lightbulb,
  TrendingDown,
  TrendingUp,
  Video,
} from 'lucide-react';
import ChartCard from '../../components/common/ChartCard';
import ScoreTrendChart from '../../components/analytics/ScoreTrendChart';
import SkillsBarChart from '../../components/analytics/SkillsBarChart';
import CategoryPieChart from '../../components/analytics/CategoryPieChart';
import WeeklyActivityChart from '../../components/analytics/WeeklyActivityChart';
import ProgressBar from '../../components/common/ProgressBar';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import LoadingState from '../../components/common/LoadingState';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useToast } from '../../context/ToastContext';
import { getDashboardAnalytics, getInterviews, getPerformanceAnalytics } from '../../services/interviewService';
import { formatShortDate } from '../../utils/format';

const TYPE_LABELS = {
  technical: 'Technical',
  hr: 'HR',
  behavioral: 'Behavioral',
  mixed: 'Mixed',
};

export default function Analytics() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [interviews, setInterviews] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getDashboardAnalytics(), getPerformanceAnalytics(), getInterviews({ limit: 100 })])
      .then(([dash, perf, list]) => {
        if (!active) return;
        setDashboard(dash);
        setPerformance(perf);
        setInterviews(list);
      })
      .catch((error) => {
        if (active) showToast(error.message || 'Could not load analytics.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const completed = useMemo(() => interviews.filter((item) => item.status === 'completed'), [interviews]);

  const completionData = useMemo(() => {
    const months = Array.from({ length: 6 }).map((_, index) => {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - (5 - index));
      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString('en-GB', { month: 'short' }),
      };
    });

    return months.map((month) => ({
      day: month.label,
      interviews: completed.filter((item) => {
        const date = new Date(item.date);
        return `${date.getFullYear()}-${date.getMonth()}` === month.key;
      }).length,
    }));
  }, [completed]);

  if (loading) {
    return <LoadingState label="Loading analytics…" />;
  }

  const completedCount = dashboard?.completed_interviews ?? 0;
  const totalCount = dashboard?.total_interviews ?? 0;

  if (!completedCount) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <div className="card">
          <EmptyState
            icon={BarChart3}
            title="No analytics yet"
            description="Complete at least one interview to unlock score trends, skill breakdowns and activity insights."
            action={<PrimaryButton to="/interview/setup">Start your first interview</PrimaryButton>}
          />
        </div>
      </div>
    );
  }

  const averageScore = Math.round(dashboard?.average_score ?? 0);
  const bestScore = completed.length ? Math.max(...completed.map((item) => item.score)) : averageScore;
  const totalMinutes = dashboard?.practice_minutes ?? 0;
  const completionRate = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const trendData = (performance?.score_trend || []).map((point) => ({
    label: point.label,
    score: Math.round(point.score),
  }));

  const skills = (performance?.skill_breakdown || []).map((item) => ({
    skill: item.skill,
    score: Math.round(item.score),
  }));

  const sortedSkills = [...skills].sort((a, b) => b.score - a.score);
  const strengths = sortedSkills.slice(0, 2);
  const weaknesses = sortedSkills.slice(-2).reverse();

  const categoryData = (performance?.category_distribution || []).map((item) => ({
    name: TYPE_LABELS[item.category] || item.category,
    value: item.count,
  }));

  const activityData = (performance?.activity || []).map((item) => ({
    day: formatShortDate(item.date),
    interviews: item.interviews,
  }));

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Performance analytics</h2>
          <p className="mt-1 text-sm text-muted">
            Built from {completedCount} completed {completedCount === 1 ? 'session' : 'sessions'} ·{' '}
            {performance?.total_answered_questions ?? 0} answered questions.
          </p>
        </div>
        <Badge variant="primary">Live analytics</Badge>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card relative overflow-hidden p-5">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16, 185, 129,0.16),transparent_60%)]" />
          <div className="relative">
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <Award className="h-3.5 w-3.5 text-primary" /> Overall performance
            </p>
            <div className="mt-2 flex items-end gap-1">
              <span className="text-3xl font-bold tabular-nums text-ink">{averageScore}</span>
              <span className="pb-1 text-xs text-muted">/ 100</span>
            </div>
            <ProgressBar value={averageScore} className="mt-3" size="sm" />
            <p className="mt-2 text-[11px] text-muted">Average across all completed interviews</p>
          </div>
        </div>

        {[
          { label: 'Best score', value: `${bestScore}/100`, icon: TrendingUp, note: 'Highest session result' },
          { label: 'Completion rate', value: `${completionRate}%`, icon: CheckCircle2, note: `${completedCount} of ${totalCount} sessions` },
          { label: 'Time practised', value: `${totalMinutes} min`, icon: Clock, note: 'Total interview time' },
        ].map(({ label, value, icon: Icon, note }) => (
          <div key={label} className="card p-5">
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <Icon className="h-3.5 w-3.5 text-primary" /> {label}
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-ink">{value}</p>
            <p className="mt-2 text-[11px] text-muted">{note}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Score improvement"
          description="Completed sessions, oldest to newest"
          action={<Badge variant="success" icon={TrendingUp}>{trendData.length} sessions</Badge>}
        >
          <ScoreTrendChart data={trendData} />
        </ChartCard>

        <ChartCard
          title="Skill-wise performance"
          description="Average score per competency"
          action={
            <Link to="/interview/setup" className="text-xs font-semibold text-primary hover:underline">
              Practise weak skills
            </Link>
          }
        >
          <SkillsBarChart data={skills} layout="vertical" />
        </ChartCard>

        <ChartCard title="Interview completion" description="Completed sessions per month, last six months">
          <WeeklyActivityChart data={completionData} height={240} />
        </ChartCard>

        <ChartCard title="Interview category distribution" description="Where your practice time goes">
          <CategoryPieChart data={categoryData} />
        </ChartCard>

        <ChartCard title="Recent 14-day activity" description="Sessions started per day">
          <WeeklyActivityChart data={activityData} height={250} />
        </ChartCard>

        <ChartCard title="Strengths & weaknesses" description="Based on your average competency scores">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-success/20 bg-success/[0.04] p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-success">
                <TrendingUp className="h-3.5 w-3.5" /> Strengths
              </h3>
              <ul className="mt-3 space-y-3">
                {strengths.map((item) => (
                  <li key={item.skill}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{item.skill}</span>
                      <span className="tabular-nums text-muted">{item.score}</span>
                    </div>
                    <ProgressBar value={item.score} size="sm" tone="success" className="mt-1.5" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-warning/20 bg-warning/[0.05] p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-warning">
                <TrendingDown className="h-3.5 w-3.5" /> Focus areas
              </h3>
              <ul className="mt-3 space-y-3">
                {weaknesses.map((item) => (
                  <li key={item.skill}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{item.skill}</span>
                      <span className="tabular-nums text-muted">{item.score}</span>
                    </div>
                    <ProgressBar value={item.score} size="sm" tone="warning" className="mt-1.5" />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {weaknesses.map((item) => (
              <div key={item.skill} className="flex items-start gap-2 rounded-xl bg-surface/70 p-3 text-xs leading-relaxed text-muted">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                <p>
                  <span className="font-semibold text-ink">{item.skill}:</span> practise timed questions on this area
                  and review the feedback in your latest report.
                </p>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <section className="card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Video className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink">Turn weak spots into a practice plan</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Set up a focused session and target one skill at a time.
            </p>
          </div>
        </div>
        <PrimaryButton to="/interview/setup" size="sm">
          Start a session
        </PrimaryButton>
      </section>
    </div>
  );
}
