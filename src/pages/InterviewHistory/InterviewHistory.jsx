import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Download,
  FilterX,
  History,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import LoadingState from '../../components/common/LoadingState';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import FormInput from '../../components/common/FormInput';
import SelectField from '../../components/common/SelectField';
import { useToast } from '../../context/ToastContext';
import { deleteInterview, getInterviews } from '../../services/interviewService';
import { INTERVIEW_TYPES } from '../../data/interviewOptions';
import { average, formatDate } from '../../utils/format';
import { cn } from '../../utils/cn';

const STATUS_BADGES = {
  completed: { label: 'Completed', variant: 'success' },
  in_progress: { label: 'In progress', variant: 'warning' },
  pending: { label: 'Pending', variant: 'neutral' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

export default function InterviewHistory() {
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('date-desc');
  const [pendingDelete, setPendingDelete] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getInterviews({ limit: 100 })
      .then((items) => {
        if (active) setRecords(items);
      })
      .catch((error) => {
        if (active) showToast(error.message || 'Could not load interview history.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const roles = useMemo(() => [...new Set(records.map((item) => item.jobRole))].sort(), [records]);
  const completed = records.filter((item) => item.status === 'completed');
  const averageScore = average(completed.map((item) => item.score));
  const bestScore = completed.length ? Math.max(...completed.map((item) => item.score)) : 0;
  const hasFilters = search || role !== 'all' || type !== 'all' || status !== 'all' || sort !== 'date-desc';

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = records.filter((item) => {
      const matchesQuery =
        !query ||
        item.jobRole.toLowerCase().includes(query) ||
        (item.interviewTypeLabel || item.interviewType).toLowerCase().includes(query) ||
        formatDate(item.date).toLowerCase().includes(query);
      const matchesRole = role === 'all' || item.jobRole === role;
      const matchesType = type === 'all' || item.interviewType === type;
      const matchesStatus = status === 'all' || item.status === status;
      return matchesQuery && matchesRole && matchesType && matchesStatus;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'date-asc') return new Date(a.date) - new Date(b.date);
      if (sort === 'score-desc') return (b.score ?? 0) - (a.score ?? 0);
      if (sort === 'score-asc') return (a.score ?? 0) - (b.score ?? 0);
      return new Date(b.date) - new Date(a.date);
    });
  }, [records, search, role, type, status, sort]);

  const clearFilters = () => {
    setSearch('');
    setRole('all');
    setType('all');
    setStatus('all');
    setSort('date-desc');
  };

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteInterview(pendingDelete.id);
      setRecords((current) => current.filter((item) => item.id !== pendingDelete.id));
      showToast('Interview deleted.', 'success');
      setPendingDelete(null);
    } catch (error) {
      showToast(error.message || 'Could not delete interview.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading interview history…" />;
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Interview history</h2>
          <p className="mt-1 text-sm text-muted">Search, filter and review your saved sessions.</p>
        </div>
        <PrimaryButton to="/interview/setup" size="sm">
          New Interview
        </PrimaryButton>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Total sessions', value: records.length },
          { label: 'Average score', value: completed.length ? `${averageScore}/100` : '—' },
          { label: 'Best score', value: completed.length ? `${bestScore}/100` : '—' },
        ].map((item) => (
          <div key={item.label} className="card p-4">
            <p className="text-xs text-muted">{item.label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-ink">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <FormInput
              className="flex-1"
              placeholder="Search by role, type or date…"
              icon={Search}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search interviews"
            />
            <SelectField
              className="sm:w-44"
              aria-label="Filter by job role"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              options={[{ value: 'all', label: 'All job roles' }, ...roles.map((item) => ({ value: item, label: item }))]}
            />
            <SelectField
              className="sm:w-48"
              aria-label="Filter by interview type"
              value={type}
              onChange={(event) => setType(event.target.value)}
              options={[
                { value: 'all', label: 'All interview types' },
                ...INTERVIEW_TYPES.map((item) => ({ value: item.id, label: item.label })),
              ]}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SelectField
              className="sm:w-44"
              aria-label="Filter by status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'completed', label: 'Completed' },
                { value: 'in_progress', label: 'In progress' },
                { value: 'pending', label: 'Pending' },
              ]}
            />
            <SelectField
              className="sm:w-52"
              aria-label="Sort interviews"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              options={[
                { value: 'date-desc', label: 'Newest first' },
                { value: 'date-asc', label: 'Oldest first' },
                { value: 'score-desc', label: 'Highest score' },
                { value: 'score-asc', label: 'Lowest score' },
              ]}
            />
            <div className="flex items-center gap-2 sm:ml-auto">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {visible.length} of {records.length} shown
              </span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary transition hover:bg-primary/10"
                >
                  <FilterX className="h-3.5 w-3.5" /> Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        {visible.length === 0 ? (
          <EmptyState
            icon={History}
            title={records.length ? 'No interviews match your filters' : 'No interviews yet'}
            description={
              records.length
                ? 'Try a different search term or clear the filters to see your full history.'
                : 'Complete your first mock interview and it will appear here with a full report.'
            }
            action={
              records.length ? (
                <SecondaryButton size="sm" icon={FilterX} onClick={clearFilters}>
                  Clear filters
                </SecondaryButton>
              ) : (
                <PrimaryButton to="/interview/setup" size="sm">
                  Start an interview
                </PrimaryButton>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[900px] text-left">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">Job Role</th>
                    <th className="px-5 py-3 font-semibold">Interview Type</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Duration</th>
                    <th className="px-5 py-3 font-semibold">Score</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((item) => {
                    const statusMeta = STATUS_BADGES[item.status] || STATUS_BADGES.pending;
                    const isCompleted = item.status === 'completed';
                    return (
                      <tr key={item.id} className="text-sm transition hover:bg-line/20">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-ink">{item.jobRole}</p>
                          <p className="text-xs text-muted">
                            {item.difficulty} · {item.questionCount} questions
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-muted">{item.interviewTypeLabel || item.interviewType}</td>
                        <td className="px-5 py-3.5 text-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5" /> {formatDate(item.date)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> {item.duration} min
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          {isCompleted ? (
                            <span
                              className={cn(
                                'rounded-md px-2 py-0.5 text-xs font-semibold',
                                item.score >= 80
                                  ? 'bg-success/10 text-success'
                                  : item.score >= 60
                                    ? 'bg-primary/10 text-primary'
                                    : 'bg-warning/10 text-warning',
                              )}
                            >
                              {item.score}/100
                            </span>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            {isCompleted ? (
                              <Link
                                to={`/interview/results/${item.id}`}
                                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/10"
                              >
                                View Report
                              </Link>
                            ) : (
                              <Link
                                to={`/interview/live/${item.id}`}
                                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/10"
                              >
                                Resume
                              </Link>
                            )}
                            <Link
                              to="/interview/setup"
                              className="rounded-lg p-1.5 text-muted transition hover:bg-line/60 hover:text-ink"
                              title="Practice again"
                              aria-label={`Practise ${item.jobRole} again`}
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(item)}
                              className="rounded-lg p-1.5 text-muted transition hover:bg-danger/10 hover:text-danger"
                              title="Delete interview"
                              aria-label={`Delete ${item.jobRole} interview`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line lg:hidden">
              {visible.map((item) => {
                const statusMeta = STATUS_BADGES[item.status] || STATUS_BADGES.pending;
                const isCompleted = item.status === 'completed';
                return (
                  <article key={item.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-ink">{item.jobRole}</h3>
                        <p className="mt-0.5 text-xs text-muted">
                          {item.interviewTypeLabel || item.interviewType} · {formatDate(item.date)}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {item.duration} min · {item.questionCount} questions
                        </p>
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm font-semibold text-ink">
                        {isCompleted ? `Score ${item.score}/100` : 'Not finished'}
                      </span>
                      <div className="flex items-center gap-1">
                        <Link
                          to={isCompleted ? `/interview/results/${item.id}` : `/interview/live/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
                        >
                          {isCompleted ? 'Report' : 'Resume'} <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(item)}
                          className="rounded-lg p-1.5 text-muted transition hover:bg-danger/10 hover:text-danger"
                          aria-label={`Delete ${item.jobRole} interview`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Download className="h-3.5 w-3.5" /> Reports can be downloaded from each result page.
        </span>
        <span>Synced with InterviewAI backend</span>
      </div>

      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        onClose={() => !deleting && setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Delete this interview?"
        description={
          pendingDelete
            ? `The ${pendingDelete.jobRole} session from ${formatDate(pendingDelete.date)} will be permanently deleted. This cannot be undone.`
            : ''
        }
        confirmLabel={deleting ? 'Deleting…' : 'Delete interview'}
        danger
      />
    </div>
  );
}
