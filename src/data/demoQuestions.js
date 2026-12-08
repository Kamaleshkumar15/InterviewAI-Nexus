const GENERIC_TECHNICAL = [
  'Walk me through a recent project you are proud of and the technical decisions behind it.',
  'How do you approach debugging an issue you have never seen before?',
  'Explain the difference between a process and a thread.',
  'When would you choose a relational database over a document database?',
  'How would you design a feature that has to scale from 100 to 100,000 users?',
  'What does clean, maintainable code mean to you in practice?',
  'Describe how you test your work before shipping it.',
  'What is your approach to code reviews, as an author and as a reviewer?',
  'How do you keep technical debt from slowing a fast-moving team down?',
  'Explain a technical concept you learned recently as if I were a junior developer.',
];

const GENERIC_HR = [
  'Tell me a little about yourself and what brought you here today.',
  'Why are you interested in this role specifically?',
  'Where do you see yourself in three years?',
  'How do you handle tight deadlines with competing priorities?',
  'Describe a time you disagreed with a teammate. How did you resolve it?',
  'What motivates you day to day at work?',
  'How do you prefer to receive feedback?',
  'What kind of team environment do you do your best work in?',
  'Tell me about a time something did not go to plan and what you learned.',
  'Why are you looking for a new opportunity right now?',
  'What are your salary expectations for this role?',
  'What questions do you have for us?',
];

const GENERIC_BEHAVIORAL = [
  'Tell me about a time you had to learn something new under pressure.',
  'Describe a situation where you had to push back on a requirement.',
  'Tell me about a disagreement with a stakeholder and how you handled it.',
  'Describe a time you took ownership of a problem outside your remit.',
  'Tell me about a deadline you missed. What happened next?',
  'Describe a moment when you improved a process for your whole team.',
  'Tell me about the most difficult bug you have ever debugged.',
  'Describe a time you helped a colleague grow.',
  'Tell me about a decision you made with incomplete information.',
  'Describe a time you received feedback that was hard to hear.',
  'Tell me about a project that failed and what you changed afterwards.',
  'How do you prioritise when everything feels urgent?',
];

const ROLE_QUESTIONS = {
  'Frontend Developer': [
    'How do you decide between local state, lifted state and a global store in a React application?',
    'Walk me through how you would improve the performance of a slow React page.',
    'How do you keep a component library consistent across a growing product?',
    'Explain how the browser renders a page and where layout thrashing comes from.',
    'How do you approach accessibility in a design-heavy interface?',
  ],
  'Backend Developer': [
    'How do you design an API that other teams will consume for years?',
    'Explain how you would prevent duplicate payments in a checkout flow.',
    'How do you approach database migrations with zero downtime?',
    'Describe your strategy for caching expensive queries.',
    'How do you monitor and alert on a service you own?',
  ],
  'Full Stack Developer': [
    'How do you decide where business logic belongs in a full stack application?',
    'Walk me through an end-to-end feature you built, from schema to UI.',
    'How do you keep frontend and backend contracts in sync?',
    'How would you handle a slow API inside a responsive UI?',
    'What does your ideal deployment pipeline look like?',
  ],
  'Python Developer': [
    'What makes Python code Pythonic, in your opinion?',
    'How do you manage dependencies and environments across projects?',
    'Explain generators and when you would reach for one.',
    'How do you structure a FastAPI or Django project as it grows?',
    'How would you profile and fix a slow Python endpoint?',
  ],
  'Java Developer': [
    'Explain how the JVM manages memory and what causes a memory leak.',
    'How do you design thread-safe code in a concurrent service?',
    'When would you choose Spring Boot over a lighter framework?',
    'How do you approach exceptions and error contracts in a Java API?',
    'Describe how you would tune a slow database query from Java.',
  ],
  'AI Engineer': [
    'How would you build a retrieval-augmented generation pipeline end to end?',
    'How do you evaluate an LLM feature before shipping it?',
    'Explain how you would keep prompt costs and latency under control.',
    'What are the risks of hallucination and how do you mitigate them?',
    'How do you decide between fine-tuning and prompt engineering?',
  ],
  'Machine Learning Engineer': [
    'Walk me through how you would take a model from notebook to production.',
    'How do you detect and handle data drift in a deployed model?',
    'How do you choose evaluation metrics for an imbalanced dataset?',
    'Describe your approach to feature engineering and feature stores.',
    'How would you debug a model that performs well offline but poorly live?',
  ],
  'Data Analyst': [
    'How do you make sure a dashboard answers the right question?',
    'Walk me through how you would investigate a sudden drop in a key metric.',
    'How do you communicate uncertainty in your analysis?',
    'Describe your process for cleaning a messy dataset.',
    'How do you prioritise between ad-hoc requests and recurring reporting?',
  ],
  'UI/UX Designer': [
    'Walk me through your design process from brief to handoff.',
    'How do you validate a design decision with users or data?',
    'How do you balance brand expression with usability constraints?',
    'Describe how you build and maintain a design system.',
    'How do you handle feedback that conflicts with your design rationale?',
  ],
};

export function getQuestionsFor(config) {
  const { jobRole, interviewType } = config;
  const customRole = jobRole && !ROLE_QUESTIONS[jobRole] && jobRole !== 'Custom Role'
    ? jobRole
    : 'Custom Role';

  const roleSpecific = ROLE_QUESTIONS[jobRole] || [
    `What does a strong day look like for a ${customRole === 'Custom Role' ? jobRole || 'candidate' : customRole} in this role?`,
    `Which tools do you rely on most as a ${jobRole || 'professional'}?`,
    'Describe the part of your work you are strongest at and the part you are improving.',
    'Walk me through a problem in your domain you solved recently.',
    'How do you keep your skills current in this field?',
  ];

  const pools = {
    technical: [...roleSpecific, ...GENERIC_TECHNICAL],
    hr: [...GENERIC_HR],
    behavioral: [...GENERIC_BEHAVIORAL],
    mixed: [...roleSpecific.slice(0, 3), ...GENERIC_TECHNICAL.slice(0, 5), ...GENERIC_HR.slice(0, 4), ...GENERIC_BEHAVIORAL.slice(0, 4)],
  };

  const pool = pools[interviewType] || pools.technical;
  const count = Number(config.questionCount) || 5;
  const questions = [];

  for (let index = 0; index < count; index += 1) {
    questions.push(pool[index % pool.length]);
  }

  return questions.map((text, index) => ({
    id: `q${index + 1}`,
    number: index + 1,
    text,
    category:
      interviewType === 'mixed'
        ? index < 3
          ? 'Role specific'
          : index < 8
            ? 'Technical'
            : index < 12
              ? 'HR'
              : 'Behavioral'
        : interviewType === 'hr'
          ? 'HR'
          : interviewType === 'behavioral'
            ? 'Behavioral'
            : index < 5
              ? 'Role specific'
              : 'Technical',
  }));
}

export const DEMO_TRANSCRIPT_ANSWERS = [
  'I would start by clarifying the goal, then break the work into small deliverables and validate each one early.',
  'I look at the data first, reproduce the issue, and narrow it down until only one explanation is left.',
  'In my last project I owned that area end to end, coordinated with two teams and shipped it two weeks early.',
  'The trade-off is usually speed versus flexibility, so I document the assumption and revisit it once we have usage data.',
  'I keep a short written summary of decisions so the team has context, and I ask for feedback before the final review.',
];
