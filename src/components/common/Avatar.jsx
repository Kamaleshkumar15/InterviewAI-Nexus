import { useEffect, useState } from 'react';
import { initials } from '../../utils/format';
import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-24 w-24 text-2xl',
};

export default function Avatar({ name = 'User', src, size = 'md', className = '', ring = false }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = src && !failed;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-secondary font-semibold text-white',
        ring && 'ring-2 ring-card ring-offset-2 ring-offset-line',
        SIZES[size],
        className,
      )}
      aria-label={name}
      title={name}
    >
      {showImage ? (
        <img src={src} alt={name} className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden="true">{initials(name) || 'U'}</span>
      )}
    </span>
  );
}
