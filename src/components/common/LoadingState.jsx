import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function LoadingState({ label = 'Loading…', className = '', fullScreen = false }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-sm text-muted',
        fullScreen ? 'min-h-screen' : 'min-h-[240px]',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
