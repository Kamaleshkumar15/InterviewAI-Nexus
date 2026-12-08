import { motion } from 'framer-motion';
import { AudioLines, Mic, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';

const BAR_HEIGHTS = [10, 22, 14, 30, 18, 26, 12];

export default function AiAvatarPanel({
  name = 'Alex',
  speaking = false,
  listening = false,
  statusLabel,
  language = 'English',
  badgeLabel = 'Live AI',
  footerText = 'Connected to InterviewAI engine',
}) {
  const status = statusLabel || (speaking ? 'Speaking' : listening ? 'Listening' : 'Ready');

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-stone-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16, 185, 129,0.35),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(20, 184, 166,0.28),transparent_55%)]" />
      <div
        className="absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative flex min-h-[300px] flex-col items-center justify-center px-6 py-10 sm:min-h-[340px]">
        <div className="relative flex h-32 w-32 items-center justify-center sm:h-36 sm:w-36">
          {speaking && (
            <>
              <span className="absolute inset-0 rounded-full border border-primary-300/40 animate-pulse-ring" />
              <span className="absolute inset-0 rounded-full border border-primary-300/30 animate-pulse-ring [animation-delay:0.8s]" />
            </>
          )}
          <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 via-primary to-secondary shadow-[0_0_60px_-10px_rgba(16, 185, 129,0.8)] sm:h-32 sm:w-32">
            <div className="flex flex-col items-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                <AudioLines className="h-5 w-5 text-white" />
              </div>
              <span className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/80">AI</span>
            </div>
          </div>
        </div>

        <div className="mt-5 text-center">
          <h2 className="text-lg font-semibold text-white">{name}</h2>
          <p className="text-xs text-white/60">AI Interviewer</p>
        </div>

        <div className="mt-4 flex items-end justify-center gap-1" aria-hidden="true">
          {BAR_HEIGHTS.map((height, index) => (
            <motion.span
              key={`${height}-${index}`}
              className={cn('w-1.5 rounded-full', speaking ? 'bg-primary-200' : listening ? 'bg-success/80' : 'bg-white/25')}
              animate={speaking ? { height: [height * 0.5, height, height * 0.6, height * 0.9, height * 0.45] } : { height: height * 0.4 }}
              transition={
                speaking
                  ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: index * 0.08 }
                  : { duration: 0.3 }
              }
              style={{ height: height * 0.4 }}
            />
          ))}
        </div>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
          {speaking ? (
            <Sparkles className="h-3.5 w-3.5 text-primary-200" />
          ) : listening ? (
            <Mic className="h-3.5 w-3.5 text-success" />
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-white/60" />
          )}
          <span>{status}</span>
        </div>
      </div>

      <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">
        <span className={cn('h-1.5 w-1.5 rounded-full', speaking ? 'bg-primary-300' : listening ? 'bg-success' : 'bg-white/40')} />
        {speaking ? 'AI is speaking' : listening ? 'AI is listening' : 'AI is ready'}
      </div>

      <div className="absolute right-4 top-4 rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-[11px] font-medium text-white/80 backdrop-blur-sm">
        {badgeLabel}
      </div>

      <div className="relative flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-[11px] text-white/60">
        <span>{footerText}</span>
        <span className="hidden sm:inline">{language}</span>
      </div>
    </div>
  );
}
