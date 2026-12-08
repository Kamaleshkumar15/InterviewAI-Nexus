import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Download,
  FileQuestion,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import ScoreCard from '../../components/common/ScoreCard';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import LoadingState from '../../components/common/LoadingState';
import ChartCard from '../../components/common/ChartCard';
import { useInterview } from '../../context/InterviewContext';
import { useToast } from '../../context/ToastContext';
import { getInterviewResult } from '../../services/interviewService';
import { AXIS_PROPS, CHART_COLORS, tooltipStyle } from '../../components/analytics/chartTheme';
import { cn } from '../../utils/cn';
import { formatDate, formatMinutes } from '../../utils/format';

const DIMENSIONS = [
  { key: 'technical', label: 'Technical Knowledge' },
  { key: 'communication', label: 'Communication' },
  { key: 'relevance', label: 'Answer Relevance' },
  { key: 'problemSolving', label: 'Problem-Solving' },
];

function downloadReport(interview) {
  const { result } = interview;
  const lines = [
    'InterviewAI — Evaluation Report',
    '===============================',
    '',
    `Role: ${interview.jobRole}`,
    `Interview type: ${interview.interviewTypeLabel || interview.interviewType}`,
    `Difficulty: ${interview.difficulty} · Experience: ${interview.experienceLevel}`,
    `Date: ${formatDate(interview.date)} · Duration: ${interview.duration} minutes · Language: ${interview.language}`,
    `Evaluation source: ${result.evaluationSource}`,
    '',
    'Summary',
    '-------',
    result.summary || '—',
    '',
    'Scores',
    '------',
    `Overall: ${result.overall}/100`,
    `Technical knowledge: ${result.technical}/100`,
    `Communication: ${result.communication}/100`,
    `Answer relevance: ${result.relevance}/100`,
    `Problem-solving: ${result.problemSolving}/100`,
    '',
    'Strengths',
    '---------',
    ...result.strengths.map((item) => `- ${item}`),
    '',
    'Areas to improve',
    '----------------',
    ...result.improvements.map((item) => `- ${item}`),
    '',
    'Suggested learning topics',
    '-------------------------',
    ...result.topics.map((item) => `- ${item}`),
    '',
    'Recommended next steps',
    '----------------------',
    ...result.nextSteps.map((item) => `- ${item}`),
    '',
    'Questions and answers',
    '---------------------',
    ...result.answers.flatMap((answer, index) => [
      `${index + 1}. ${answer.question}`,
      `   Score: ${answer.score}/100`,
      `   Your answer: ${answer.answer}`,
      `   Feedback: ${answer.feedback}`,
      ...(answer.missingConcepts?.length ? [`   Missing concepts: ${answer.missingConcepts.join(', ')}`] : []),
      '',
    ]),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug = interview.jobRole.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  anchor.href = url;
  anchor.download = `interviewai-report-${slug}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export default function InterviewResults() {
  const { id } = useParams();
  const { setSetup } = useInterview();
  const { showToast } = useToast();
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openAnswer, setOpenAnswer] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getInterviewResult(id)
      .then((data) => {
        if (active) setInterview(data);
      })
      .catch(() => {
        if (active) setInterview(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <LoadingState label="Loading evaluation report…" />;
  }

  if (!interview || !interview.result) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <div className="card">
          <EmptyState
            icon={FileQuestion}
            title="Report not found"
            description="This interview report is not available yet. Complete the interview to generate a report, or check your history."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <PrimaryButton to="/interview/setup">Start a new interview</PrimaryButton>
                <SecondaryButton to="/interviews">View history</SecondaryButton>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const { result } = interview;
  const radarData = [
    { subject: 'Technical', score: result.technical },
    { subject: 'Communication', score: result.communication },
    { subject: 'Relevance', score: result.relevance },
    { subject: 'Problem solving', score: result.problemSolving },
    { subject: 'Overall', score: result.overall },
  ];

  const handlePracticeAgain = () => {
    setSetup({
      jobRole: interview.jobRole,
      interviewType: interview.interviewType,
      interviewTypeLabel: interview.interviewTypeLabel,
      difficulty: interview.difficulty,
      experienceLevel: interview.experienceLevel,
      duration: interview.duration,
      questionCount: interview.questionCount || result.answers.length || 10,
      language: interview.language,
    });
    showToast('Previous settings loaded into interview setup.', 'info');
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/interviews"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Interview history
          </Link>
          <h2 className="mt-2 text-xl font-bold tracking-tight text-ink sm:text-2xl">Interview report</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="primary">{interview.jobRole}</Badge>
            <Badge>{interview.interviewTypeLabel || interview.interviewType}</Badge>
            <Badge>{interview.difficulty}</Badge>
            <span className="text-xs text-muted">
              {formatDate(interview.date)} · {formatMinutes(interview.duration)} · {interview.language}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <SecondaryButton
            size="sm"
            icon={Download}
            onClick={() => {
              downloadReport(interview);
              showToast('Evaluation report downloaded.', 'success');
            }}
          >
            Download Report
          </SecondaryButton>
          <SecondaryButton size="sm" icon={RotateCcw} to="/interview/setup" onClick={handlePracticeAgain}>
            Practice Again
          </SecondaryButton>
          <PrimaryButton size="sm" to="/dashboard" icon={ArrowLeft}>
            Back to Dashboard
          </PrimaryButton>
        </div>
      </div>

      {result.summary && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-primary/20 bg-primary/[0.05] px-4 py-3 text-xs leading-relaxed text-ink">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>{result.summary}</p>
          </div>
          <Badge variant="primary" className="shrink-0">
            {result.evaluationSource === 'llm' || result.evaluationSource === 'openai'
              ? 'AI evaluated'
              : 'Heuristic evaluation'}
          </Badge>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <ScoreCard
          label="Overall Performance"
          score={result.overall}
          icon={TrendingUp}
          variant="primary"
          caption="Weighted across all dimensions"
          className="sm:col-span-2 xl:col-span-1"
        />
        {DIMENSIONS.map((dimension) => (
          <ScoreCard
            key={dimension.key}
            label={dimension.label}
            score={result[dimension.key]}
            icon={dimension.key === 'communication' ? MessageSquare : dimension.key === 'technical' ? BookOpen : Lightbulb}
          />
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Competency profile" description="How each dimension compares for this session">
          <div className="h-[260px] w-full text-muted">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="currentColor" strokeOpacity={0.2} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'currentColor', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: 'currentColor', fontSize: 10 }} tickCount={4} axisLine={false} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke={CHART_COLORS.primary}
                  fill={CHART_COLORS.primary}
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}/100`, 'Score']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Dimension scores" description="Same results, side by side">
          <div className="h-[260px] w-full text-muted">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={radarData.slice(0, 4)} margin={{ top: 10, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.16} vertical={false} />
                <XAxis dataKey="subject" {...AXIS_PROPS} interval={0} />
                <YAxis domain={[0, 100]} width={44} {...AXIS_PROPS} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(16, 185, 129,0.06)' }} formatter={(value) => [`${value}/100`, 'Score']} />
                <Bar dataKey="score" fill={CHART_COLORS.secondary} radius={[6, 6, 0, 0]} barSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card p-5 sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ThumbsUp className="h-4 w-4 text-success" /> Strengths
          </h3>
          <ul className="mt-3 space-y-2.5">
            {result.strengths.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-muted">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5 sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ThumbsDown className="h-4 w-4 text-warning" /> Areas to improve
          </h3>
          <ul className="mt-3 space-y-2.5">
            {(result.weaknesses.length ? result.weaknesses : result.improvements).map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-muted">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5 sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <BookOpen className="h-4 w-4 text-primary" /> Suggested learning topics
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {result.topics.map((item) => (
              <span key={item} className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Lightbulb className="h-4 w-4 text-secondary" /> Recommended next steps
          </h3>
          <ol className="mt-3 space-y-2.5">
            {result.nextSteps.map((item, index) => (
              <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-secondary/10 text-[10px] font-bold text-secondary">
                  {index + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="card overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">Questions, answers & feedback</h3>
            <p className="mt-0.5 text-xs text-muted">{result.answers.length} evaluated answers in this session</p>
          </div>
          <Badge variant="primary">Answer breakdown</Badge>
        </header>

        <div className="divide-y divide-line">
          {result.answers.map((answer, index) => {
            const open = openAnswer === index;
            return (
              <div key={`${answer.questionId || answer.question}-${index}`}>
                <button
                  type="button"
                  onClick={() => setOpenAnswer(open ? -1 : index)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-line/20"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-line/60 text-xs font-semibold text-ink">
                      {index + 1}
                    </span>
                    <span className="truncate text-sm font-medium text-ink">{answer.question}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span
                      className={cn(
                        'rounded-md px-2 py-0.5 text-xs font-semibold',
                        answer.score >= 80
                          ? 'bg-success/10 text-success'
                          : answer.score >= 60
                            ? 'bg-primary/10 text-primary'
                            : 'bg-warning/10 text-warning',
                      )}
                    >
                      {answer.score}/100
                    </span>
                    <ChevronDown className={cn('h-4 w-4 text-muted transition-transform', open && 'rotate-180')} />
                  </span>
                </button>

                {open && (
                  <div className="space-y-3 px-5 pb-5 sm:pl-[60px]">
                    <div className="rounded-xl border border-line bg-surface/60 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Your answer</p>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">{answer.answer}</p>
                    </div>
                    <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                        <Sparkles className="h-3 w-3" /> Feedback
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{answer.feedback}</p>
                      {answer.missingConcepts?.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-medium text-muted">Missing concepts:</span>
                          {answer.missingConcepts.map((concept) => (
                            <span
                              key={concept}
                              className="rounded-md bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning"
                            >
                              {concept}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap justify-center gap-2 pb-4">
        <PrimaryButton to="/interview/setup" icon={RotateCcw} onClick={handlePracticeAgain}>
          Practice Again
        </PrimaryButton>
        <SecondaryButton to="/analytics" icon={TrendingUp}>
          View Analytics
        </SecondaryButton>
        <SecondaryButton to="/dashboard">Back to Dashboard</SecondaryButton>
      </div>
    </div>
  );
}
