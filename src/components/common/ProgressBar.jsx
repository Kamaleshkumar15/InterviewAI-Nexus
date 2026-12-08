import { clamp } from '../../utils/format';
import { cn } from '../../utils/cn';

export default function ProgressBar({
  value = 0,
  max = 100,
  label,
  showValue = false,
  tone = 'primary',
  size = 'md',
  className = '',
  barClassName = '',
}) {
  const percent = clamp((Number(value) / (Number(max) || 1)) * 100, 0, 100);
  const tones = {
    primary: 'bg-primary',
    success: 'bg-success',
    warning: 'bg-warning',
    secondary: 'bg-secondary',
    danger: 'bg-danger',
  };
  const sizes = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-2.5',
  };

  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          {label && <span className="font-medium text-ink">{label}</span>}
          {showValue && <span className="tabular-nums text-muted">{Math.round(percent)}%</span>}
        </div>
      )}
      <div
        className={cn('w-full overflow-hidden rounded-full bg-line/80', sizes[size])}
        role="progressbar"
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-700 ease-out', tones[tone] || tones.primary, barClassName)}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
