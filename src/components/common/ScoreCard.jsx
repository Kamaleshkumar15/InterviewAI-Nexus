import { cn } from '../../utils/cn';
import ProgressBar from './ProgressBar';
import { scoreLabel } from '../../utils/format';

export default function ScoreCard({
  label,
  score = 0,
  max = 100,
  icon: Icon,
  caption,
  variant = 'default',
  className = '',
}) {
  const tone = score >= 80 ? 'success' : score >= 60 ? 'primary' : 'warning';

  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-card p-5 shadow-card transition hover:border-primary/25 hover:shadow-lift',
        variant === 'primary' && 'bg-gradient-to-br from-primary to-secondary text-white shadow-primary/25 hover:border-transparent',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-xs font-medium', variant === 'primary' ? 'text-white/85' : 'text-muted')}>{label}</p>
        {Icon ? (
          <span
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg',
              variant === 'primary' ? 'bg-white/15 text-white' : 'bg-primary/10 text-primary',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex items-end gap-1.5">
        <span className="text-3xl font-bold tracking-tight tabular-nums">{score}</span>
        <span className={cn('pb-1 text-xs font-medium', variant === 'primary' ? 'text-white/70' : 'text-muted')}>/ {max}</span>
      </div>
      <p className={cn('mt-1 text-xs', variant === 'primary' ? 'text-white/80' : 'text-muted')}>
        {caption || scoreLabel(score)}
      </p>
      <ProgressBar
        value={score}
        max={max}
        size="sm"
        className="mt-4"
        tone={variant === 'primary' ? 'secondary' : tone}
        barClassName={variant === 'primary' ? 'bg-white' : ''}
      />
    </div>
  );
}
