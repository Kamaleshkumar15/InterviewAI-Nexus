import { MessageSquareQuote, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function QuestionCard({
  question,
  current,
  total,
  label = 'Current question',
  badgeText = 'AI question',
  className = '',
  compact = false,
}) {
  return (
    <div className={cn('rounded-2xl border border-line bg-card p-4 sm:p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="chip bg-primary/10 text-primary">
          <MessageSquareQuote className="h-3.5 w-3.5" />
          {label}
          {current && total ? ` ${current} of ${total}` : ''}
        </span>
        {!compact && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
            <Sparkles className="h-3 w-3" /> {badgeText}
          </span>
        )}
      </div>
      <p className={cn('mt-3 font-medium leading-relaxed text-ink', compact ? 'text-sm' : 'text-base sm:text-lg')}>
        {question}
      </p>
    </div>
  );
}
