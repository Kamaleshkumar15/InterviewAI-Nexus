import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  AudioLines,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Github,
  Linkedin,
  MessageSquareQuote,
  Mic,
  Play,
  Sparkles,
  Star,
  Target,
  Video,
  Wand2,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import Badge from '../../components/common/Badge';
import { cn } from '../../utils/cn';

const FEATURES = [
  {
    icon: Video,
    title: 'Real-Time AI Interviews',
    description: 'A video-call style room connected over WebSockets with live answer evaluation and session tracking.',
  },
  {
    icon: Wand2,
    title: 'Intelligent Follow-Up Questions',
    description: 'Context-aware follow-up questions probe gaps in your previous answer and keep the conversation realistic.',
  },
  {
    icon: Mic,
    title: 'Voice-Based Conversations',
    description: 'Spoken interviews with Alex via ElevenLabs Conversational AI, plus voice dictation and audio readout.',
  },
  {
    icon: MessageSquareQuote,
    title: 'Personalised Feedback',
    description: 'Every session ends with a structured report covering strengths, missing concepts and learning topics.',
  },
  {
    icon: BarChart3,
    title: 'Interview Performance Analytics',
    description: 'Track scores over time, spot weak skills and see your completion trend across categories.',
  },
  {
    icon: Briefcase,
    title: 'Multiple Job Roles',
    description: 'Practise for frontend, backend, full stack, data, AI and design roles — or define a custom role.',
  },
];

const STEPS = [
  { title: 'Select your job role', description: 'Choose the role, interview type, difficulty and duration you want to rehearse.' },
  { title: 'Start your AI interview', description: 'Enter the live interview room and answer questions from Alex, your AI interviewer.' },
  { title: 'Answer & follow up', description: 'Submit spoken or typed responses, get instant scoring and handle follow-up probes.' },
  { title: 'Receive detailed feedback', description: 'Get scored on technical depth, communication, relevance and problem solving.' },
];

const TESTIMONIALS = [
  {
    name: 'Priya Raman',
    role: 'Frontend Developer',
    quote: 'The structure is what helped most. I knew exactly what to expect in each round and my answers got noticeably tighter.',
    score: '92',
  },
  {
    name: 'Daniel Osei',
    role: 'Data Analyst',
    quote: 'Reviewing the transcript after each mock interview showed me how often I buried the point. That alone was worth it.',
    score: '88',
  },
  {
    name: 'Mei Lin',
    role: 'UI/UX Designer',
    quote: 'The behavioural questions pushed me to prepare proper stories instead of improvising. My confidence in interviews changed.',
    score: '90',
  },
];

const FAQS = [
  {
    question: 'Is InterviewAI free to use?',
    answer:
      'Yes. You can register an account or sign in with the built-in demo credentials (demo@interviewai.dev / demo1234) and run unlimited practice interviews.',
  },
  {
    question: 'How are my answers evaluated?',
    answer:
      'The FastAPI backend scores every submitted answer across technical depth, relevance, communication and problem-solving using answer-grounded heuristics or a configured LLM provider.',
  },
  {
    question: 'Where is my data stored?',
    answer:
      'Your account, profile, interview sessions, transcripts and evaluation reports are saved in the backend database and scoped to your authenticated account.',
  },
  {
    question: 'Which roles can I practise for?',
    answer:
      'Frontend, backend, full stack, Python, Java, AI, machine learning, data analysis and UI/UX roles, plus any custom role you enter.',
  },
  {
    question: 'Do I need a camera and microphone?',
    answer:
      'They make the session more realistic, but they are optional. You can type answers directly in the live room or switch to the Voice Interview mode.',
  },
  {
    question: 'Can I switch between English and Tamil?',
    answer:
      'Yes. You can choose your preferred language in Interview Setup or Settings, and Alex supports English, Tamil and Tanglish in voice mode.',
  },
];

function HeroMockup() {
  return (
    <div className="relative">
      <div className="card overflow-hidden p-2.5 shadow-lift">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <span className="h-2 w-2 rounded-full bg-danger/60" />
          <span className="h-2 w-2 rounded-full bg-warning/60" />
          <span className="h-2 w-2 rounded-full bg-success/60" />
          <span className="ml-2 text-[11px] font-medium text-muted">interview room · live session</span>
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" /> Live
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-[1.35fr_1fr]">
          <div className="relative overflow-hidden rounded-xl bg-stone-950 p-5">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(16, 185, 129,0.4),transparent_55%)]" />
            <div className="relative flex flex-col items-center justify-center py-3">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 to-secondary shadow-[0_0_40px_-8px_rgba(16, 185, 129,0.9)]">
                <AudioLines className="h-8 w-8 text-white" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">Alex</p>
              <p className="text-[11px] text-white/60">AI Interviewer · speaking</p>
              <div className="mt-3 flex items-end gap-1" aria-hidden="true">
                {[12, 22, 16, 28, 14, 20, 10].map((height, index) => (
                  <motion.span
                    key={`${height}-${index}`}
                    className="w-1 rounded-full bg-primary-200"
                    animate={{ height: [height * 0.4, height, height * 0.6] }}
                    transition={{ duration: 1.1, repeat: Infinity, delay: index * 0.09, ease: 'easeInOut' }}
                  />
                ))}
              </div>
            </div>
            <div className="relative mt-2 rounded-lg border border-white/10 bg-white/10 px-3 py-2 backdrop-blur-sm">
              <p className="text-[11px] leading-relaxed text-white/90">
                “Tell me about a project where you had to make a difficult technical trade-off.”
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="relative flex-1 overflow-hidden rounded-xl bg-stone-900 p-4">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(20, 184, 166,0.28),transparent_60%)]" />
              <div className="relative flex h-full flex-col items-center justify-center gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/10 text-xs font-semibold text-white">
                  YOU
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-[10px] text-white/80">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" /> Mic on · Camera on
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface p-3">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted">Progress</p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
                <div className="h-full w-[40%] rounded-full bg-primary" />
              </div>
              <p className="mt-1.5 text-[10px] text-muted">Question 4 of 10 · 14:32 left</p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -left-4 top-1/3 hidden rounded-xl border border-line bg-card p-3 shadow-lift sm:block">
        <p className="text-[10px] font-medium text-muted">Communication</p>
        <p className="text-lg font-bold text-ink">88<span className="text-xs text-muted">/100</span></p>
      </div>
      <div className="absolute -right-3 bottom-14 hidden rounded-xl border border-line bg-card p-3 shadow-lift sm:block">
        <p className="flex items-center gap-1 text-[10px] font-medium text-muted">
          <Sparkles className="h-3 w-3 text-primary" /> Follow-up ready
        </p>
        <p className="mt-0.5 text-xs font-semibold text-ink">System design round</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div id="home" className="min-h-screen bg-surface">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="section relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <Badge variant="primary" icon={Sparkles}>
                AI interview practice, built for real preparation
              </Badge>
              <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
                Your Personal <span className="text-primary">AI Interview</span> Coach
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Rehearse realistic video and voice interviews with Alex, your AI interviewer. Choose your role,
                answer questions under time pressure, and get structured feedback you can act on before the real thing.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <PrimaryButton to="/interview/setup" size="lg" icon={Play}>
                  Start Free Interview
                </PrimaryButton>
                <SecondaryButton href="#features" size="lg" iconRight={ArrowRight}>
                  Explore Features
                </SecondaryButton>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" /> No credit card
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" /> Real-time scoring & follow-ups
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" /> Saved history & analytics
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="relative"
            >
              <HeroMockup />
            </motion.div>
          </div>
        </section>

        {/* Trust strip */}
        <section className="border-y border-line bg-card/60">
          <div className="section grid grid-cols-2 gap-6 py-8 sm:grid-cols-4">
            {[
              { value: '9+', label: 'Job roles supported' },
              { value: '4', label: 'Interview formats' },
              { value: '5', label: 'Scored competencies' },
              { value: 'Live', label: 'WebSocket & Voice AI' },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-2xl font-bold tracking-tight text-ink">{item.value}</p>
                <p className="mt-0.5 text-xs text-muted">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 py-20">
          <div className="section">
            <div className="max-w-2xl">
              <Badge variant="primary">Features</Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Everything you need to walk in prepared
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                A complete practice loop: configure your session, answer live with follow-ups, review your report and
                track improvement over time.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="card group p-6 transition hover:-translate-y-1 hover:border-primary/25 hover:shadow-lift"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-card/50 py-20">
          <div className="section">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <Badge variant="primary">How it works</Badge>
                <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                  Four steps from setup to feedback
                </h2>
              </div>
              <PrimaryButton to="/register" size="sm" iconRight={ArrowRight}>
                Create your workspace
              </PrimaryButton>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <div key={step.title} className="relative rounded-2xl border border-line bg-card p-6 shadow-card">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
                  {index < STEPS.length - 1 && (
                    <ArrowRight className="absolute -right-3 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-line lg:block" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="scroll-mt-20 py-20">
          <div className="section">
            <div className="max-w-2xl">
              <Badge variant="primary">Success stories</Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                What candidates say about the practice loop
              </h2>
              <p className="mt-3 text-sm text-muted">
                Illustrative examples showing how structured mock rounds help candidates sharpen their delivery.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <figure key={item.name} className="card flex flex-col p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-warning" aria-label="5 out of 5">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star key={index} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                      Score {item.score}
                    </span>
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink">“{item.quote}”</blockquote>
                  <figcaption className="mt-5 border-t border-line pt-4">
                    <p className="text-sm font-semibold text-ink">{item.name}</p>
                    <p className="text-xs text-muted">{item.role}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 border-y border-line bg-card/60 py-20">
          <div className="section">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="success">Free access</Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Simple, and free to use</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Start practising right away with full access to live interviews, voice sessions, reports and analytics.
              </p>
            </div>

            <div className="mx-auto mt-10 max-w-lg">
              <div className="card relative overflow-hidden p-7">
                <span className="absolute right-5 top-5 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                  Full access
                </span>
                <h3 className="text-sm font-semibold text-muted">Personal interview workspace</h3>
                <p className="mt-2 text-4xl font-bold tracking-tight text-ink">
                  Free
                  <span className="ml-1 text-sm font-medium text-muted">/ no billing</span>
                </p>
                <ul className="mt-6 space-y-3 text-sm">
                  {[
                    'Live AI interview sessions with instant scoring',
                    'All roles, formats and difficulty levels',
                    'Full evaluation reports and follow-up probes',
                    'Saved interview history and skill analytics',
                    'Light and dark appearance',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-ink">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      {item}
                    </li>
                  ))}
                </ul>
                <PrimaryButton to="/register" size="lg" className="mt-7 w-full">
                  Start practising now
                </PrimaryButton>
                <p className="mt-3 text-center text-xs text-muted">Quick trial credentials: demo@interviewai.dev · demo1234</p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 py-20">
          <div className="section grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <Badge variant="primary">FAQ</Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Questions, answered</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Everything you need to know about how InterviewAI works and how your sessions are scored and stored.
              </p>
              <div className="mt-6 rounded-2xl border border-line bg-card p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Target className="h-4 w-4 text-primary" /> Ready to try?
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Sign in with your account or the quick-start credentials to explore the full workspace.
                </p>
                <SecondaryButton to="/login" size="sm" className="mt-4">
                  Sign in now
                </SecondaryButton>
              </div>
            </div>

            <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
              {FAQS.map((item, index) => {
                const open = openFaq === index;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : index)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-line/20"
                    >
                      <span className="text-sm font-medium text-ink">{item.question}</span>
                      <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform', open && 'rotate-180')} />
                    </button>
                    {open && <p className="px-5 pb-4 text-sm leading-relaxed text-muted">{item.answer}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-20">
          <div className="section">
            <div className="relative overflow-hidden rounded-3xl bg-stone-950 px-6 py-14 text-center sm:px-12">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16, 185, 129,0.4),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(20, 184, 166,0.3),transparent_55%)]" />
              <div className="relative mx-auto max-w-2xl">
                <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Ready for your next interview?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
                  Set up a mock interview in under a minute and see where you stand before it counts.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <PrimaryButton to="/interview/setup" size="lg" icon={Play}>
                    Start Free Interview
                  </PrimaryButton>
                  <SecondaryButton
                    to="/dashboard"
                    size="lg"
                    className="border-white/20 bg-white/10 text-white hover:border-white/30 hover:bg-white/15 hover:text-white"
                  >
                    View Dashboard
                  </SecondaryButton>
                </div>
                <div className="mt-6 flex items-center justify-center gap-4 text-white/50">
                  <a href="https://github.com" target="_blank" rel="noreferrer noopener" aria-label="GitHub" className="transition hover:text-white">
                    <Github className="h-4 w-4" />
                  </a>
                  <a href="https://www.linkedin.com" target="_blank" rel="noreferrer noopener" aria-label="LinkedIn" className="transition hover:text-white">
                    <Linkedin className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
