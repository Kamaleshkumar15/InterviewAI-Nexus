import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export default function Logo({ to = '/', compact = false, className = '' }) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)} aria-label="InterviewAI home">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm shadow-primary/30 transition group-hover:shadow-md">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path d="M6 8v8M12 5v14M18 9v6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[17px] font-bold tracking-tight text-ink">
          Interview<span className="text-primary">AI</span>
        </span>
      )}
    </Link>
  );
}
