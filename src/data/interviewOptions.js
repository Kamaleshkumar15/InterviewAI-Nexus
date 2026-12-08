export const JOB_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Python Developer',
  'Java Developer',
  'AI Engineer',
  'Machine Learning Engineer',
  'Data Analyst',
  'UI/UX Designer',
  'Custom Role',
];

export const INTERVIEW_TYPES = [
  {
    id: 'technical',
    label: 'Technical Interview',
    description: 'Role-specific concepts, tooling and problem solving.',
  },
  {
    id: 'hr',
    label: 'HR Interview',
    description: 'Motivation, culture fit and career expectations.',
  },
  {
    id: 'behavioral',
    label: 'Behavioral Interview',
    description: 'Situational and STAR-style story questions.',
  },
  {
    id: 'mixed',
    label: 'Mixed Interview',
    description: 'A blend of technical, HR and behavioral questions.',
  },
];

export const DIFFICULTIES = [
  { id: 'Beginner', description: 'Fundamentals and gentle pacing.' },
  { id: 'Intermediate', description: 'Real project scenarios and trade-offs.' },
  { id: 'Advanced', description: 'Deep systems thinking and edge cases.' },
];

export const EXPERIENCE_LEVELS = ['Fresher', '1–2 Years', '3–5 Years'];

export const DURATIONS = [10, 20, 30];

export const QUESTION_COUNTS = [5, 10, 15];

export const LANGUAGES = ['English', 'Tamil'];

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/interview/setup', label: 'New Interview', icon: 'plus' },
  { to: '/interviews', label: 'Interview History', icon: 'history' },
  { to: '/analytics', label: 'Performance Analytics', icon: 'chart' },
  { to: '/profile', label: 'Profile', icon: 'profile' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

export const SKILL_LIBRARY = [
  'React',
  'JavaScript',
  'TypeScript',
  'Node.js',
  'System Design',
  'Data Structures',
  'SQL',
  'Python',
  'Communication',
  'Problem Solving',
  'UI Design',
  'Testing',
];

export const DEFAULT_SETTINGS = {
  language: 'English',
  difficulty: 'Intermediate',
  duration: 20,
  preferredRoles: ['Frontend Developer'],
  theme: 'light',
  notifications: true,
};

export function roleLabel(role) {
  return role || 'Custom Role';
}

export function findInterviewType(id) {
  return INTERVIEW_TYPES.find((type) => type.id === id) || INTERVIEW_TYPES[0];
}
