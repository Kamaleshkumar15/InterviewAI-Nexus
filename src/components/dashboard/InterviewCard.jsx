import { ArrowRight, Briefcase, CalendarDays, Clock, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import ProgressBar from '../common/ProgressBar';
import { formatDate } from '../../utils/format';

export default function InterviewCard({ interview, actions = true }) {
  const completed = interview.status === 'completed';
  const statusLabel =
    interview.status === 'completed'
      ? 'Completed'
      : interview.status === 'in_progress'
        ? 'In progress'
        : interview.status === 'cancelled'
          ? 'Cancelled'
          : 'Pending';

  return (
    <article className="card p-4 transition hover:border-primary/25 hover:shadow-lift sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Briefcase className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-ink">{interview.jobRole}</h3>
              <p className="mt-0.5 text-xs text-muted">
                {interview.interviewTypeLabel || interview.interviewType} · {interview.difficulty}
              </p>
            </div>
            <Badge variant={completed ? 'success' : 'warning'}>{statusLabel}</Badge>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" /> {formatDate(interview.date)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {interview.duration} min
            </span>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <ProgressBar value={interview.score ?? 0} size="sm" className="flex-1" />
            <span className="text-sm font-semibold tabular-nums text-ink">
              {completed ? `${interview.score ?? 0}/100` : '—'}
            </span>
          </div>
        </div>
      </div>

      {actions && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-sm">
          {completed ? (
            <Link
              to={`/interview/results/${interview.id}`}
              className="inline-flex items-center gap-1 font-semibold text-primary transition hover:gap-1.5"
            >
              View Report <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link
              to={`/interview/live/${interview.id}`}
              className="inline-flex items-center gap-1 font-semibold text-primary transition hover:gap-1.5"
            >
              Resume Interview <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <Link
            to="/interview/setup"
            className="inline-flex items-center gap-1 font-medium text-muted transition hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Practice Again
          </Link>
        </div>
      )}
    </article>
  );
}
