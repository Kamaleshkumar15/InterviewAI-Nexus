import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function OptionGroup({ label, hint, options, value, onChange, columns = 3, error, children }) {
  const gridClass =
    columns === 2 ? 'sm:grid-cols-2' : columns === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <fieldset>
      <legend className="label">
        {label}
        {error ? null : <span className="ml-0.5 text-danger">*</span>}
      </legend>
      {hint && <p className="mb-2.5 text-xs text-muted">{hint}</p>}
      <div className={cn('grid grid-cols-1 gap-2.5', gridClass)}>
        {options.map((option) => {
          const selected = value === option.value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={selected}
              className={cn(
                'group relative flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition',
                selected
                  ? 'border-primary bg-primary/[0.06] shadow-sm shadow-primary/10'
                  : 'border-line bg-card hover:border-primary/30 hover:bg-primary/[0.03]',
              )}
            >
              {Icon ? (
                <span
                  className={cn(
                    'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                    selected ? 'bg-primary text-white' : 'bg-line/60 text-muted group-hover:text-primary',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className={cn('block text-sm font-medium', selected ? 'text-primary' : 'text-ink')}>
                  {option.label}
                </span>
                {option.description && (
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">{option.description}</span>
                )}
              </span>
              <span
                className={cn(
                  'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition',
                  selected ? 'border-primary bg-primary text-white' : 'border-line',
                )}
                aria-hidden="true"
              >
                {selected && <Check className="h-3 w-3" />}
              </span>
            </button>
          );
        })}
      </div>
      {children}
      {error && <p className="err">{error}</p>}
    </fieldset>
  );
}
