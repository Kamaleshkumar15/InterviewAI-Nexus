import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  AudioLines,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Radio,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useConversation } from '@elevenlabs/react';
import Logo from '../../components/common/Logo';
import Badge from '../../components/common/Badge';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import Avatar from '../../components/common/Avatar';
import { useAuth } from '../../context/AuthContext';
import { VOICE_AGENT, getVoiceAgentSession } from '../../services/voiceAgent';
import { formatClock } from '../../utils/format';
import { cn } from '../../utils/cn';

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const STATUS_LABEL = {
  disconnected: 'Not connected',
  connecting: 'Connecting…',
  connected: 'Live',
  disconnecting: 'Ending call…',
};

export default function VoiceInterview() {
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [starting, setStarting] = useState(false);
  const transcriptEndRef = useRef(null);

  const conversation = useConversation({
    micMuted,
    onConnect: () => {
      setError(null);
      setStarting(false);
    },
    onDisconnect: () => {
      setStarting(false);
    },
    onError: (message) => {
      setStarting(false);
      setError(message || 'The voice agent reported an error.');
    },
    onMessage: ({ message, source }) => {
      const role = source === 'ai' ? 'ai' : 'user';
      setMessages((current) => {
        const last = current[current.length - 1];
        if (last && last.role === role && last.text === message) return current;
        return [...current, { id: `${role}-${current.length}-${Date.now()}`, role, text: message, time: nowLabel() }];
      });
    },
  });

  const status = conversation.status;
  const connected = status === 'connected';
  const busy = starting || status === 'connecting' || status === 'disconnecting';
  const agentSpeaking = conversation.isSpeaking;

  useEffect(() => {
    conversation.setVolume({ volume: speakerMuted ? 0 : 1 });
  }, [speakerMuted]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!connected) return undefined;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [connected]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  useEffect(
    () => () => {
      conversation.endSession().catch(() => {});
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const handleStart = async () => {
    setError(null);
    setNotice(null);
    setMessages([]);
    setElapsed(0);
    setMicMuted(false);
    setStarting(true);
    try {
      let signedUrl = null;
      try {
        const session = await getVoiceAgentSession();
        signedUrl = session?.signed_url || null;
      } catch (sessionErr) {
        // If server-side ElevenLabs key is not configured/valid (503), fall back to public agentId
        if (sessionErr?.status !== 503 || !VOICE_AGENT.id) {
          throw sessionErr;
        }
        setNotice(
          `Signed session unavailable — ${sessionErr.message} Using the public agent id for this call.`,
        );
      }

      if (signedUrl) {
        await conversation.startSession({ signedUrl });
      } else {
        await conversation.startSession({ agentId: VOICE_AGENT.id, connectionType: 'websocket' });
      }
    } catch (err) {
      setStarting(false);
      setError(
        err?.message ||
          'Could not start the voice session. Allow microphone access for this site and try again.',
      );
    }
  };

  const handleEnd = async () => {
    try {
      await conversation.endSession();
    } catch {
      /* already closed */
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-line bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo to="/dashboard" />
            <span className="hidden h-5 w-px bg-line sm:block" />
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-ink">Voice interview</p>
              <p className="text-[11px] text-muted">
                {VOICE_AGENT.name} · {VOICE_AGENT.languages}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={connected ? 'success' : 'neutral'}>
              {connected ? 'Live call' : STATUS_LABEL[status] || 'Idle'}
            </Badge>
            <span className="hidden text-xs tabular-nums text-muted sm:inline">{formatClock(elapsed)}</span>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-line/50 hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Exit
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1400px] flex-1 gap-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section className="relative overflow-hidden rounded-2xl border border-line bg-stone-950">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16, 185, 129,0.35),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(20, 184, 166,0.28),transparent_55%)]" />

            <div className="relative flex min-h-[320px] flex-col items-center justify-center px-6 py-10 sm:min-h-[360px]">
              <div className="relative flex h-32 w-32 items-center justify-center sm:h-36 sm:w-36">
                {agentSpeaking && (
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
                <h1 className="text-lg font-semibold text-white">{VOICE_AGENT.name}</h1>
                <p className="text-xs text-white/60">{VOICE_AGENT.role}</p>
              </div>

              <div className="mt-4 flex items-end justify-center gap-1" aria-hidden="true">
                {[10, 22, 14, 30, 18, 26, 12].map((height, index) => (
                  <motion.span
                    key={`${height}-${index}`}
                    className={cn(
                      'w-1.5 rounded-full',
                      agentSpeaking ? 'bg-primary-200' : connected ? 'bg-success/80' : 'bg-white/25',
                    )}
                    animate={
                      agentSpeaking
                        ? { height: [height * 0.5, height, height * 0.6, height * 0.9, height * 0.45] }
                        : { height: height * 0.4 }
                    }
                    transition={
                      agentSpeaking
                        ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: index * 0.08 }
                        : { duration: 0.3 }
                    }
                    style={{ height: height * 0.4 }}
                  />
                ))}
              </div>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
                {agentSpeaking ? (
                  <Sparkles className="h-3.5 w-3.5 text-primary-200" />
                ) : connected ? (
                  <Mic className="h-3.5 w-3.5 text-success" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-white/60" />
                )}
                <span>
                  {agentSpeaking ? 'Alex is speaking' : connected ? 'Alex is listening' : STATUS_LABEL[status] || 'Ready'}
                </span>
              </div>
            </div>

            <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 text-[11px] text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <Radio className="h-3 w-3" /> ElevenLabs Conversational AI · live voice
              </span>
              <span>{connected ? `${formatClock(elapsed)} on call` : 'Microphone required'}</span>
            </div>
          </section>

          {notice && (
            <p className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/[0.08] p-3 text-xs leading-relaxed text-ink">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
              {notice}
            </p>
          )}

          {error && (
            <p className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/[0.06] p-3 text-xs leading-relaxed text-danger">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          )}

          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                {connected
                  ? 'Speak naturally — interrupt Alex at any time. The interviewer scores you out of 100 and reads the report aloud at the end.'
                  : 'Start the call and Alex will collect your role, experience, difficulty and language before the first question.'}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {connected ? (
                <>
                  <button
                    type="button"
                    onClick={() => setMicMuted((value) => !value)}
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-xl border transition',
                      micMuted
                        ? 'border-danger/40 bg-danger/10 text-danger'
                        : 'border-line bg-card text-ink hover:border-primary/30 hover:text-primary',
                    )}
                    aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                    title={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                  >
                    {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpeakerMuted((value) => !value)}
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-xl border transition',
                      speakerMuted
                        ? 'border-danger/40 bg-danger/10 text-danger'
                        : 'border-line bg-card text-ink hover:border-primary/30 hover:text-primary',
                    )}
                    aria-label={speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
                    title={speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
                  >
                    {speakerMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <PrimaryButton onClick={handleEnd} icon={PhoneOff} className="bg-danger hover:bg-danger/90">
                    End call
                  </PrimaryButton>
                </>
              ) : (
                <PrimaryButton onClick={handleStart} icon={PhoneCall} loading={busy} disabled={busy}>
                  {busy ? 'Connecting…' : 'Start voice interview'}
                </PrimaryButton>
              )}
            </div>
          </section>

          <p className="text-center text-[11px] text-muted">
            {status === 'disconnected' && messages.length > 0
              ? 'Call ended. Your written report for this session is only produced by Alex during the call.'
              : 'Sessions authenticate through the InterviewAI backend for a short-lived signed ElevenLabs WebSocket URL.'}
          </p>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className="card flex min-h-[300px] flex-col p-4 sm:p-5">
            <header className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Live transcript</h2>
                <p className="mt-0.5 text-xs text-muted">Captions from your spoken answers</p>
              </div>
              <Badge variant={connected ? 'success' : 'neutral'} icon={Radio}>
                {connected ? 'Live' : 'Idle'}
              </Badge>
            </header>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1" style={{ maxHeight: 380 }}>
              {messages.length === 0 ? (
                <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line p-4 text-center">
                  <Radio className="h-5 w-5 text-muted" />
                  <p className="text-xs text-muted">
                    Nothing yet. Start the call and Alex&apos;s first message will appear here.
                  </p>
                </div>
              ) : (
                messages.map((entry) => (
                  <div key={entry.id} className={cn('flex gap-2', entry.role === 'user' && 'flex-row-reverse')}>
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                        entry.role === 'ai' ? 'bg-primary/10 text-primary' : 'bg-line/70 text-muted',
                      )}
                    >
                      {entry.role === 'ai' ? 'AI' : 'You'}
                    </span>
                    <div
                      className={cn(
                        'max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed',
                        entry.role === 'ai' ? 'bg-primary/[0.07] text-ink' : 'bg-line/50 text-ink',
                      )}
                    >
                      <p className="whitespace-pre-wrap">{entry.text}</p>
                      <p className="mt-1 text-[10px] text-muted">{entry.time}</p>
                    </div>
                  </div>
                ))
              )}
              <div ref={transcriptEndRef} />
            </div>
          </section>

          <section className="card p-4 sm:p-5">
            <h2 className="text-sm font-semibold text-ink">Session details</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-muted">Candidate</dt>
                <dd className="flex items-center gap-1.5 font-medium text-ink">
                  <Avatar name={user?.name || 'You'} src={user?.avatar} size="sm" /> {user?.name || 'You'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Interviewer</dt>
                <dd className="font-medium text-ink">
                  {VOICE_AGENT.name} · {VOICE_AGENT.role}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Status</dt>
                <dd className="font-medium text-ink">{STATUS_LABEL[status] || status}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Elapsed</dt>
                <dd className="font-medium tabular-nums text-ink">{formatClock(elapsed)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Microphone</dt>
                <dd className="font-medium text-ink">{micMuted ? 'Muted' : 'On'}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Speaker</dt>
                <dd className="font-medium text-ink">{speakerMuted ? 'Muted' : 'On'}</dd>
              </div>
            </dl>

            <SecondaryButton to="/interview/setup" size="sm" icon={ArrowLeft} className="mt-4 w-full">
              Use the text interview instead
            </SecondaryButton>
          </section>
        </aside>
      </main>

      {busy && (
        <p className="flex items-center justify-center gap-2 pb-5 text-xs text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          {status === 'disconnecting' ? 'Closing the call…' : 'Connecting to Alex — allow microphone access if prompted…'}
        </p>
      )}
    </div>
  );
}
