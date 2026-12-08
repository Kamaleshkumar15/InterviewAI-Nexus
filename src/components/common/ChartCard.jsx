import { cn } from '../../utils/cn';

export default function ChartCard({ title, description, action, children, className = '', bodyClassName = '' }) {
  return (
    <section className={cn('card p-5 sm:p-6', className)}>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {description && <p className="mt-1 text-xs text-muted">{description}</p>}
        </div>
        {action}
      </header>
      <div className={cn('w-full', bodyClassName)}>{children}</div>
    </section>
  );
}
