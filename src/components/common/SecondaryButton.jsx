import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'h-9 gap-1.5 px-3.5 text-sm',
  md: 'h-11 gap-2 px-5 text-sm',
  lg: 'h-12 gap-2 px-6 text-[15px]',
};

export default function SecondaryButton({
  children,
  to,
  href,
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  const classes = cn(
    'inline-flex select-none items-center justify-center rounded-xl border border-line bg-card font-semibold text-ink shadow-sm transition',
    'hover:border-primary/30 hover:bg-primary/5 hover:text-primary active:scale-[0.99]',
    'disabled:pointer-events-none disabled:opacity-60',
    SIZES[size],
    className,
  );

  const content = (
    <>
      {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
      <span>{children}</span>
      {IconRight ? <IconRight className="h-4 w-4" aria-hidden="true" /> : null}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {content}
      </a>
    );
  }
  return (
    <button type={type} disabled={disabled} className={classes} {...props}>
      {content}
    </button>
  );
}
