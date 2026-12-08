import { useEffect, useRef } from 'react';
import { Bot, Clock, Timer, User } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';
import Badge from '../common/Badge';
import { cn } from '../../utils/cn';

export default function InterviewSidePanel({
  questionNumber,
  totalQuestions,
  timer,
  timeLow,
  questionText,
  transcript = [],
  progressPercent,
  answered,
}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [transcript]);

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Interview progress</h2>
          <Badge variant="primary">{answered} answered</Badge>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line bg-surface/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <User className="h-3.5 w-3.5" /> Question
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
              {String(questionNumber).padStart(2, '0')}
              <span className="text-sm font-medium text-muted"> / {String(totalQuestions).padStart(2, '0')}</span>
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <Clock className="h-3.5 w-3.5" /> Time left
            </p>
            <p className={cn('mt-1 text-lg font-semibold tabular-nums', timeLow ? 'text-danger' : 'text-ink')}>{timer}</p>
          </div>
        </div>

        <ProgressBar value={progressPercent} className="mt-4" label="Overall progress" showValue size="sm" />
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-ink">Current question</h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink">{questionText}</p>
      </div>

      <div className="card flex min-h-[240px] flex-1 flex-col p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Conversation transcript</h2>
          <span className="text-[11px] text-muted">Live</span>
        </div>

        <div ref={scrollRef} className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1" style={{ maxHeight: 280 }}>
          {transcript.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-xs text-muted">
              The conversation will appear here once the interview starts.
            </p>
          ) : (
            transcript.map((entry) => (
              <div
                key={entry.id}
                className={cn('rounded-xl border px-3 py-2.5', entry.role === 'ai' ? 'border-primary/20 bg-primary/[0.05]' : 'border-line bg-surface/60')}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                    {entry.role === 'ai' ? <Bot className="h-3 w-3 text-primary" /> : <User className="h-3 w-3 text-muted" />}
                    {entry.role === 'ai' ? 'Alex · AI Interviewer' : 'You'}
                  </span>
                  <span className="text-[10px] text-muted">{entry.time}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">{entry.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
