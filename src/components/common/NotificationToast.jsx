import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

const TONES = {
  success: 'border-success/25',
  error: 'border-danger/25',
  info: 'border-primary/25',
};

const ICON_TONES = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-primary',
};

export default function NotificationToast({ toasts = [], onDismiss }) {
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-2 sm:px-0" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = toast.Icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-xl border bg-card px-4 py-3 shadow-lift',
                TONES[toast.variant] || TONES.info,
              )}
            >
              {Icon ? <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', ICON_TONES[toast.variant] || ICON_TONES.info)} /> : null}
              <p className="flex-1 text-sm leading-relaxed text-ink">{toast.message}</p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="rounded-md p-1 text-muted transition hover:bg-line/60 hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
