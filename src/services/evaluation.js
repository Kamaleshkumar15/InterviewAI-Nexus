import { average, seededRandom } from '../utils/format';

const STRENGTH_POOL = [
  'Clear, structured explanations that stay on topic',
  'Strong command of the core concepts for this role',
  'Calm and confident delivery, even on harder questions',
  'Good use of concrete examples from past projects',
  'Thoughtful trade-off reasoning when discussing design',
  'Consistently connects answers back to impact',
];

const IMPROVEMENT_POOL = [
  'Answers are a little short — add context, action and result',
  'Quantify outcomes where possible to strengthen credibility',
  'Pause briefly before answering to structure your response',
  'Reduce filler words during longer explanations',
  'Go deeper on edge cases and failure handling',
  'Tie technical choices back to user or business value',
];

const TOPIC_POOL = [
  'System design fundamentals',
  'Behavioural storytelling with the STAR method',
  'Performance optimisation patterns',
  'API design and error handling',
  'Testing strategy and quality gates',
  'Advanced data structures and complexity',
  'Stakeholder communication and expectation setting',
  'Accessibility and inclusive design',
];

const NEXT_STEP_POOL = [
  'Run two more timed mock interviews this week and review the recordings.',
  'Prepare three STAR stories you can reuse across behavioural rounds.',
  'Write a one-page summary of a recent project, including metrics and trade-offs.',
  'Practise explaining one hard concept in under two minutes without notes.',
  'Do a focused session on system design with a whiteboard and a timer.',
];

const SCORE_BANDS = [
  {
    min: 85,
    feedback:
      'Excellent answer. The structure was clear, the reasoning was specific, and you supported it with a relevant example.',
  },
  {
    min: 70,
    feedback:
      'Good answer with solid reasoning. Adding one concrete result or metric would make it noticeably stronger.',
  },
  {
    min: 55,
    feedback:
      'Reasonable answer, but it stayed quite high level. Walk through the situation, your action and the outcome.',
  },
  {
    min: 0,
    feedback:
      'The answer needs more substance. Start with a direct response, then support it with an example from your experience.',
  },
];

function pick(pool, random, count) {
  const copy = [...pool];
  const picked = [];
  while (picked.length < count && copy.length) {
    picked.push(copy.splice(Math.floor(random() * copy.length), 1)[0]);
  }
  return picked;
}

function scoreFor(random, base) {
  return Math.round(Math.min(98, Math.max(38, base + (random() - 0.5) * 18)));
}

/**
 * Builds simulated evaluation data. This is deterministic demo output —
 * it is not produced by real AI analysis.
 */
export function generateEvaluation(config, questions = [], seed = 'interview') {
  const random = seededRandom(seed);
  const target = 58 + random() * 28;

  const technical = scoreFor(random, target + 2);
  const communication = scoreFor(random, target + 4);
  const relevance = scoreFor(random, target);
  const problemSolving = scoreFor(random, target - 3);

  const overall = average([technical, communication, relevance, problemSolving]);

  const answered = questions.map((question, index) => {
    const score = scoreFor(random, target + (index === 0 ? 3 : 0));
    const band = SCORE_BANDS.find((item) => score >= item.min) || SCORE_BANDS[SCORE_BANDS.length - 1];
    return {
      question: question.text,
      answer:
        question.answer ||
        'Answer captured in demo mode. Audio transcription will be available once the AI backend is connected.',
      score,
      feedback: band.feedback,
    };
  });

  return {
    overall,
    technical,
    communication,
    relevance,
    problemSolving,
    strengths: pick(STRENGTH_POOL, random, 3),
    improvements: pick(IMPROVEMENT_POOL, random, 3),
    topics: pick(TOPIC_POOL, random, 4),
    nextSteps: pick(NEXT_STEP_POOL, random, 3),
    answers: answered,
    simulated: true,
    generatedAt: new Date().toISOString(),
  };
}

export function scoreLabel(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Strong';
  if (score >= 55) return 'Developing';
  return 'Needs practice';
}
