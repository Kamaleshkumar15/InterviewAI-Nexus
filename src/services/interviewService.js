import { apiRequest } from './api';

export const TYPE_LABELS = {
  technical: 'Technical Interview',
  hr: 'HR Interview',
  behavioral: 'Behavioral Interview',
  mixed: 'Mixed Interview',
};

function capitalize(value = '') {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export function mapInterview(item) {
  if (!item) return null;
  return {
    id: item.id,
    jobRole: item.job_role,
    interviewType: item.interview_type,
    interviewTypeLabel: TYPE_LABELS[item.interview_type] || item.interview_type,
    difficulty: capitalize(item.difficulty),
    experienceLevel: item.experience_level,
    duration: item.duration_minutes,
    questionCount: item.total_questions,
    language: item.language,
    status: item.status,
    currentQuestionIndex: item.current_question_index ?? 0,
    score: item.score !== null && item.score !== undefined ? Math.round(item.score) : 0,
    rawScore: item.score,
    answeredQuestions: item.answered_questions ?? 0,
    date: item.ended_at || item.created_at,
    startedAt: item.started_at,
    endedAt: item.ended_at,
    createdAt: item.created_at,
    questions: Array.isArray(item.questions) ? item.questions : [],
    resultSummary: item.result || null,
  };
}

export async function listInterviews({
  status,
  jobRole,
  interviewType,
  search,
  sort = 'newest',
  limit = 100,
  offset = 0,
} = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'all') params.set('status', status);
  if (jobRole && jobRole !== 'all') params.set('job_role', jobRole);
  if (interviewType && interviewType !== 'all') params.set('interview_type', interviewType);
  if (search && search.trim()) params.set('search', search.trim());
  if (sort) params.set('sort', sort);
  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const data = await apiRequest(`/interviews?${params.toString()}`);
  return {
    items: (data.items || []).map(mapInterview),
    total: data.total ?? 0,
    limit: data.limit ?? limit,
    offset: data.offset ?? offset,
  };
}

export async function getInterviews(options = {}) {
  const data = await listInterviews(options);
  return data.items;
}

export async function getInterviewById(id) {
  const data = await apiRequest(`/interviews/${id}`);
  return mapInterview(data);
}

export async function createInterview(setup) {
  const data = await apiRequest('/interviews', {
    method: 'POST',
    body: {
      job_role: setup.jobRole,
      interview_type: setup.interviewType || 'technical',
      difficulty: (setup.difficulty || 'Intermediate').toLowerCase(),
      experience_level: setup.experienceLevel || 'Fresher',
      duration_minutes: Number(setup.duration) || 20,
      total_questions: Number(setup.questionCount) || 10,
      language: setup.language || 'English',
    },
  });
  return mapInterview(data);
}

export async function startInterview(id) {
  const data = await apiRequest(`/interviews/${id}/start`, { method: 'POST' });
  return mapInterview(data);
}

export async function endInterview(id) {
  const data = await apiRequest(`/interviews/${id}/end`, { method: 'POST' });
  return mapInterview(data);
}

export async function deleteInterview(id) {
  await apiRequest(`/interviews/${id}`, { method: 'DELETE', responseType: 'void' });
}

export async function clearInterviews() {
  await apiRequest('/interviews', { method: 'DELETE', responseType: 'void' });
}

export async function generateQuestion(interviewId, { category, difficulty } = {}) {
  return apiRequest('/ai/generate-question', {
    method: 'POST',
    body: {
      interview_id: interviewId,
      ...(category ? { category } : {}),
      ...(difficulty ? { difficulty: difficulty.toLowerCase() } : {}),
    },
  });
}

export async function evaluateAnswer(interviewId, questionId, answerText) {
  return apiRequest('/ai/evaluate-answer', {
    method: 'POST',
    body: {
      interview_id: interviewId,
      question_id: questionId,
      answer_text: answerText,
    },
  });
}

export async function generateFollowUp(interviewId, questionId, answerText) {
  return apiRequest('/ai/follow-up-question', {
    method: 'POST',
    body: {
      interview_id: interviewId,
      question_id: questionId,
      answer_text: answerText,
    },
  });
}

export async function getInterviewResult(id) {
  const [rawResult, detail] = await Promise.all([
    apiRequest(`/results/${id}`),
    apiRequest(`/interviews/${id}`).catch(() => null),
  ]);

  const improvements = rawResult.improvements || [];
  const weaknesses = rawResult.weaknesses || [];

  return {
    id: rawResult.interview_id,
    jobRole: rawResult.job_role,
    interviewType: rawResult.interview_type,
    interviewTypeLabel: TYPE_LABELS[rawResult.interview_type] || rawResult.interview_type,
    difficulty: capitalize(rawResult.difficulty),
    experienceLevel: rawResult.experience_level,
    language: rawResult.language,
    date: rawResult.completed_at || detail?.ended_at || detail?.created_at,
    duration: detail?.duration_minutes ?? 20,
    questionCount: detail?.total_questions ?? (rawResult.question_feedback?.length || 0),
    result: {
      overall: Math.round(rawResult.overall_score),
      technical: Math.round(rawResult.technical_score),
      communication: Math.round(rawResult.communication_score),
      relevance: Math.round(rawResult.relevance_score),
      problemSolving: Math.round(rawResult.problem_solving_score),
      summary: rawResult.summary,
      strengths: rawResult.strengths || [],
      weaknesses,
      improvements,
      topics: rawResult.learning_topics || [],
      nextSteps: improvements.length ? improvements : weaknesses,
      answers: (rawResult.question_feedback || []).map((qf) => ({
        questionId: qf.question_id,
        question: qf.question,
        answer: qf.answer,
        score: qf.score,
        feedback: qf.feedback,
        missingConcepts: qf.missing_concepts || [],
      })),
      evaluationSource: rawResult.evaluation_source || 'heuristic',
      generatedAt: rawResult.completed_at,
    },
  };
}

export async function getDashboardAnalytics() {
  return apiRequest('/analytics/dashboard');
}

export async function getPerformanceAnalytics() {
  return apiRequest('/analytics/performance');
}
