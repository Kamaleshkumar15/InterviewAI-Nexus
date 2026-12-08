import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Info,
  Loader2,
  Mic,
  Plus,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Wifi,
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Badge from '../../components/common/Badge';
import PrimaryButton from '../../components/common/PrimaryButton';
import SecondaryButton from '../../components/common/SecondaryButton';
import LoadingState from '../../components/common/LoadingState';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import AiAvatarPanel from '../../components/interview/AiAvatarPanel';
import UserVideoPanel from '../../components/interview/UserVideoPanel';
import QuestionCard from '../../components/interview/QuestionCard';
import ControlBar from '../../components/interview/ControlBar';
import InterviewSidePanel from '../../components/interview/InterviewSidePanel';
import { useAuth } from '../../context/AuthContext';
import { useInterview } from '../../context/InterviewContext';
import { useToast } from '../../context/ToastContext';
import { useMediaStream } from '../../hooks/useMediaStream';
import { buildWebSocketUrl } from '../../services/api';
import {
  createInterview,
  deleteInterview,
  endInterview,
  evaluateAnswer,
  generateFollowUp,
  generateQuestion,
  getInterviewById,
  startInterview,
} from '../../services/interviewService';
import { synthesizeSpeech, transcribeAudio } from '../../services/voiceAgent';
import { formatClock, parseApiDate } from '../../utils/format';

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function answerOverall(answer) {
  if (!answer) return 0;
  return Math.round(
    (answer.technical_score +
      answer.relevance_score +
      answer.communication_score +
      answer.problem_solving_score) /
      4,
  );
}

function mapSavedAnswerToEval(question) {
  if (!question?.answer) return null;
  const a = question.answer;
  return {
    questionId: question.id,
    answerText: a.answer_text,
    overall: answerOverall(a),
    technical: a.technical_score,
    communication: a.communication_score,
    relevance: a.relevance_score,
    problemSolving: a.problem_solving_score,
    missingConcepts: a.missing_concepts || [],
    feedback: a.feedback || '',
    source: 'saved',
  };
}

function buildInitialTranscript(questions = []) {
  const entries = [];
  questions.forEach((question, index) => {
    if (question.answer || index === 0) {
      entries.push({
        id: `ai-${question.id}`,
        role: 'ai',
        text: question.text,
        time: nowLabel(),
      });
    }
    if (question.answer) {
      entries.push({
        id: `user-${question.id}`,
        role: 'user',
        text: question.answer.answer_text,
        time: nowLabel(),
      });
      entries.push({
        id: `eval-${question.id}`,
        role: 'ai',
        text: `Score ${answerOverall(question.answer)}/100 — ${question.answer.feedback || 'Evaluated.'}`,
        time: nowLabel(),
      });
    }
  });
  return entries;
}

export default function LiveInterview() {
  const { id: routeId } = useParams();
  const { user } = useAuth();
  const { setup, activeSession, setActiveSession } = useInterview();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState('speaking');
  const [answerDraft, setAnswerDraft] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [endingSession, setEndingSession] = useState(false);
  const [requestingFollowUp, setRequestingFollowUp] = useState(false);
  const [generatingExtra, setGeneratingExtra] = useState(false);
  const [lastEvaluation, setLastEvaluation] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [timeLeft, setTimeLeft] = useState(() => (Number(setup.duration) || 20) * 60);
  const [wsConnected, setWsConnected] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const wsRef = useRef(null);
  const pendingEvalResolveRef = useRef(null);
  const pendingEndResolveRef = useRef(null);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const ttsUnavailableRef = useRef(false);
  const sttUnavailableRef = useRef(false);
  const recorderRef = useRef(null);
  const recognitionRef = useRef(null);
  const autoListenRef = useRef(null);
  const autoTranscriptRef = useRef('');
  const silenceTimerRef = useRef(null);
  const autoSubmittingRef = useRef(false);
  const autoNoticeShownRef = useRef(false);
  const currentIndexRef = useRef(0);
  const speechTranscriptRef = useRef('');
  const audioChunksRef = useRef([]);
  const finishedRef = useRef(false);
  const timerArmedRef = useRef(false);
  const sessionRef = useRef(null);
  const initPromiseRef = useRef(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const {
    videoRef,
    stream,
    cameraOn,
    micOn,
    error,
    cameraError,
    requesting,
    request,
    enableCamera,
    toggleCamera,
    toggleMic,
    stopTracks,
  } = useMediaStream();

  const stopAudioPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
    }
  }, []);

  const speakWithBrowserFallback = useCallback((text, onDone) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) {
      onDone?.();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.onend = () => onDone?.();
      utterance.onerror = () => onDone?.();
      window.speechSynthesis.speak(utterance);
    } catch {
      onDone?.();
    }
  }, []);

  useEffect(() => {
    request();
    return () => {
      stopAudioPlayback();
      try {
        recorderRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      const auto = autoListenRef.current;
      autoListenRef.current = null;
      if (auto) {
        auto.onresult = null;
        auto.onerror = null;
        auto.onend = null;
        try {
          auto.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [request, stopAudioPlayback]);

  // Load or create the backend interview session (StrictMode-safe via initPromiseRef)
  useEffect(() => {
    let active = true;

    async function loadOrStart() {
      if (routeId) {
        let loaded =
          activeSession?.id === routeId && activeSession.questions?.length
            ? activeSession
            : await getInterviewById(routeId);
        if (loaded.status === 'pending') {
          loaded = await startInterview(loaded.id);
        }
        return loaded;
      }

      if (activeSession?.id && activeSession.status !== 'completed') {
        let loaded = activeSession.questions?.length
          ? activeSession
          : await getInterviewById(activeSession.id);
        if (loaded.status === 'pending') {
          loaded = await startInterview(loaded.id);
        }
        return loaded;
      }

      if (setup.jobRole) {
        const created = await createInterview(setup);
        return startInterview(created.id);
      }

      return null;
    }

    async function init() {
      setLoadingSession(true);
      try {
        if (!initPromiseRef.current) {
          initPromiseRef.current = loadOrStart();
        }
        const loaded = await initPromiseRef.current;

        if (!active) return;

        if (!loaded) {
          navigate('/interview/setup', { replace: true });
          return;
        }

        if (loaded.status === 'completed') {
          navigate(`/interview/results/${loaded.id}`, { replace: true });
          return;
        }

        setSession(loaded);
        setActiveSession(loaded);

        if (!routeId) {
          navigate(`/interview/live/${loaded.id}`, { replace: true });
        }

        const qs = loaded.questions || [];
        const firstUnanswered = qs.findIndex((q) => !q.answer);
        const targetIndex = firstUnanswered >= 0 ? firstUnanswered : Math.max(0, qs.length - 1);
        setCurrentIndex(targetIndex);
        setTranscript(buildInitialTranscript(qs));
        if (qs[targetIndex]?.answer) {
          setLastEvaluation(mapSavedAnswerToEval(qs[targetIndex]));
        }

        const durationSecs = (Number(loaded.duration) || 20) * 60;
        const startedDate = parseApiDate(loaded.startedAt);
        if (startedDate) {
          const elapsedSecs = Math.floor((Date.now() - startedDate.getTime()) / 1000);
          const remaining = durationSecs - Math.max(0, elapsedSecs);
          setTimeLeft(remaining > 10 ? remaining : durationSecs);
        } else {
          setTimeLeft(durationSecs);
        }
        timerArmedRef.current = true;
      } catch (err) {
        initPromiseRef.current = null;
        if (active) {
          showToast(err.message || 'Could not load interview session.', 'error');
          navigate('/interview/setup', { replace: true });
        }
      } finally {
        if (active) setLoadingSession(false);
      }
    }

    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId]);

  // Connect WebSocket for live interview channel
  useEffect(() => {
    if (!session?.id || session.status !== 'in_progress') return undefined;

    let socket;
    let pingTimer;
    let closedByCleanup = false;

    try {
      socket = new WebSocket(buildWebSocketUrl(`/ws/interview/${session.id}`));
      wsRef.current = socket;

      socket.onopen = () => {
        setWsConnected(true);
        pingTimer = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      socket.onmessage = (event) => {
        let payload;
        try {
          payload = JSON.parse(event.data);
        } catch {
          return;
        }

        if (payload.type === 'evaluation') {
          if (pendingEvalResolveRef.current) {
            pendingEvalResolveRef.current.resolve(payload);
            pendingEvalResolveRef.current = null;
          }
        } else if (payload.type === 'interview_completed') {
          if (pendingEndResolveRef.current) {
            pendingEndResolveRef.current.resolve(payload);
            pendingEndResolveRef.current = null;
          } else if (!finishedRef.current) {
            finishedRef.current = true;
            stopTracks();
            stopAudioPlayback();
            navigate(payload.redirect || `/interview/results/${session.id}`, { replace: true });
          }
        } else if (payload.type === 'error') {
          if (pendingEvalResolveRef.current) {
            pendingEvalResolveRef.current.reject(new Error(payload.detail || 'Evaluation failed'));
            pendingEvalResolveRef.current = null;
          } else if (pendingEndResolveRef.current) {
            pendingEndResolveRef.current.reject(new Error(payload.detail || 'Could not end interview'));
            pendingEndResolveRef.current = null;
          } else if (payload.detail) {
            showToast(payload.detail, 'error');
          }
        }
      };

      socket.onclose = () => {
        setWsConnected(false);
        if (!closedByCleanup) {
          wsRef.current = null;
        }
      };

      socket.onerror = () => {
        setWsConnected(false);
      };
    } catch {
      setWsConnected(false);
    }

    return () => {
      closedByCleanup = true;
      clearInterval(pingTimer);
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close();
      }
      wsRef.current = null;
      setWsConnected(false);
    };
  }, [session?.id, session?.status, navigate, showToast, stopTracks, stopAudioPlayback]);

  // Announce current question in transcript & optionally read aloud
  const questions = session?.questions || [];
  const currentQuestion = questions[currentIndex] || null;

  useEffect(() => {
    if (!currentQuestion) return undefined;
    setPhase('speaking');
    setTranscript((current) => {
      const entryId = `ai-${currentQuestion.id}`;
      if (current.some((entry) => entry.id === entryId)) return current;
      return [...current, { id: entryId, role: 'ai', text: currentQuestion.text, time: nowLabel() }];
    });

    let cancelled = false;
    stopAudioPlayback();

    // The microphone only opens once Alex has finished asking, so the question is
    // not transcribed back as an answer. This is just a guard for silent TTS failures.
    const speakBudget = speakerOn
      ? Math.min(30000, Math.max(9000, currentQuestion.text.length * 120))
      : 900;
    const timer = setTimeout(() => {
      if (!cancelled) setPhase('listening');
    }, speakBudget);

    if (speakerOn) {
      if (ttsUnavailableRef.current) {
        speakWithBrowserFallback(currentQuestion.text, () => {
          if (!cancelled) setPhase('listening');
        });
      } else {
        synthesizeSpeech(currentQuestion.text)
          .then((blob) => {
            if (cancelled || !blob) return;
            const url = URL.createObjectURL(blob);
            audioUrlRef.current = url;
            const audio = new Audio(url);
            audioRef.current = audio;
            audio.onended = () => {
              if (!cancelled) setPhase('listening');
            };
            audio.play().catch(() => {
              if (!cancelled) {
                speakWithBrowserFallback(currentQuestion.text, () => {
                  if (!cancelled) setPhase('listening');
                });
              }
            });
          })
          .catch(() => {
            ttsUnavailableRef.current = true;
            if (!cancelled) {
              speakWithBrowserFallback(currentQuestion.text, () => {
                if (!cancelled) setPhase('listening');
              });
            }
          });
      }
    }

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopAudioPlayback();
    };
  }, [currentQuestion?.id, speakerOn, stopAudioPlayback, speakWithBrowserFallback]); // eslint-disable-line react-hooks/exhaustive-deps

  // Countdown timer
  useEffect(() => {
    if (!session) return undefined;
    const interval = setInterval(() => {
      setTimeLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [session]);

  const answeredCount = questions.filter((q) => Boolean(q.answer)).length;

  const submitAnswerText = useCallback(
    async (question, text) => {
      const trimmed = text.trim();
      if (!trimmed || !sessionRef.current) return null;

      let evalResult = null;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        try {
          const wsPayload = await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              if (pendingEvalResolveRef.current) {
                pendingEvalResolveRef.current = null;
                reject(new Error('WebSocket evaluation timeout'));
              }
            }, 15000);
            pendingEvalResolveRef.current = {
              resolve: (data) => {
                clearTimeout(timeout);
                resolve(data);
              },
              reject: (err) => {
                clearTimeout(timeout);
                reject(err);
              },
            };
            wsRef.current.send(
              JSON.stringify({
                type: 'answer',
                question_id: question.id,
                answer_text: trimmed,
              }),
            );
          });
          evalResult = {
            overall: wsPayload.scores?.overall ?? 0,
            technical: wsPayload.scores?.technical ?? 0,
            communication: wsPayload.scores?.communication ?? 0,
            relevance: wsPayload.scores?.relevance ?? 0,
            problemSolving: wsPayload.scores?.problem_solving ?? 0,
            missingConcepts: wsPayload.missing_concepts || [],
            feedback: wsPayload.feedback || '',
            source: wsPayload.evaluation_source || 'heuristic',
          };
        } catch {
          evalResult = null;
        }
      }

      if (!evalResult) {
        const rest = await evaluateAnswer(sessionRef.current.id, question.id, trimmed);
        evalResult = {
          overall: rest.overall_score,
          technical: rest.technical_score,
          communication: rest.communication_score,
          relevance: rest.relevance_score,
          problemSolving: rest.problem_solving_score,
          missingConcepts: rest.missing_concepts || [],
          feedback: rest.feedback || '',
          source: rest.evaluation_source || 'heuristic',
        };
      }

      setSession((prev) => {
        if (!prev) return prev;
        const nextQuestions = prev.questions.map((q) =>
          q.id === question.id
            ? {
                ...q,
                answer: {
                  answer_text: trimmed,
                  relevance_score: evalResult.relevance,
                  technical_score: evalResult.technical,
                  communication_score: evalResult.communication,
                  problem_solving_score: evalResult.problemSolving,
                  missing_concepts: evalResult.missingConcepts,
                  feedback: evalResult.feedback,
                },
              }
            : q,
        );
        const updated = { ...prev, questions: nextQuestions };
        setActiveSession(updated);
        return updated;
      });

      setLastEvaluation({
        questionId: question.id,
        answerText: trimmed,
        ...evalResult,
      });

      setTranscript((current) => [
        ...current.filter((entry) => entry.id !== `user-${question.id}` && entry.id !== `eval-${question.id}`),
        { id: `user-${question.id}`, role: 'user', text: trimmed, time: nowLabel() },
        {
          id: `eval-${question.id}`,
          role: 'ai',
          text: `Score ${evalResult.overall}/100 — ${evalResult.feedback}`,
          time: nowLabel(),
        },
      ]);

      return evalResult;
    },
    [setActiveSession],
  );

  const completeAndNavigate = useCallback(async () => {
    if (finishedRef.current || !sessionRef.current) return;
    finishedRef.current = true;
    setEndingSession(true);

    try {
      const currentQ = sessionRef.current.questions?.[currentIndex];
      let justSubmitted = false;
      if (currentQ && !currentQ.answer && answerDraft.trim()) {
        const evalRes = await submitAnswerText(currentQ, answerDraft);
        justSubmitted = Boolean(evalRes);
        setAnswerDraft('');
      }

      const freshQuestions = sessionRef.current.questions || [];
      const hasAnyAnswer =
        justSubmitted || freshQuestions.some((q) => Boolean(q.answer)) || Boolean(lastEvaluation);

      if (!hasAnyAnswer) {
        await deleteInterview(sessionRef.current.id).catch(() => {});
        stopTracks();
        stopAudioPlayback();
        setActiveSession(null);
        showToast('Session discarded because no answers were submitted.', 'info');
        navigate('/dashboard', { replace: true });
        return;
      }

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        try {
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              if (pendingEndResolveRef.current) {
                pendingEndResolveRef.current = null;
                reject(new Error('WebSocket end timeout'));
              }
            }, 10000);
            pendingEndResolveRef.current = {
              resolve: (data) => {
                clearTimeout(timeout);
                resolve(data);
              },
              reject: (err) => {
                clearTimeout(timeout);
                reject(err);
              },
            };
            wsRef.current.send(JSON.stringify({ type: 'end' }));
          });
        } catch {
          await endInterview(sessionRef.current.id);
        }
      } else {
        await endInterview(sessionRef.current.id);
      }

      stopTracks();
      stopAudioPlayback();
      setActiveSession(null);
      showToast('Interview complete — report generated.', 'success');
      navigate(`/interview/results/${sessionRef.current.id}`, { replace: true });
    } catch (err) {
      finishedRef.current = false;
      setEndingSession(false);
      showToast(err.message || 'Could not finalize interview.', 'error');
    }
  }, [
    answerDraft,
    currentIndex,
    lastEvaluation,
    navigate,
    setActiveSession,
    showToast,
    stopAudioPlayback,
    stopTracks,
    submitAnswerText,
  ]);

  useEffect(() => {
    if (!timerArmedRef.current || timeLeft > 0 || finishedRef.current || !session) return;
    showToast('Time is up — submitting your interview.', 'info');
    completeAndNavigate();
  }, [timeLeft, session, completeAndNavigate, showToast]);

  // --- Hands-free conversation -------------------------------------------------
  // Alex asks the question aloud, the microphone listens, a short pause submits the
  // answer, and the next question is asked straight away — no clicks in between.

  const advanceToNextQuestion = useCallback(() => {
    const qs = sessionRef.current?.questions || [];
    const index = currentIndexRef.current;
    if (index + 1 >= qs.length) return false;
    const next = qs[index + 1];
    setCurrentIndex(index + 1);
    setAnswerDraft('');
    setLastEvaluation(next?.answer ? mapSavedAnswerToEval(next) : null);
    return true;
  }, []);

  const stopAutoListening = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    const recognition = autoListenRef.current;
    autoListenRef.current = null;
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.stop();
      } catch {
        // already stopped
      }
    }
  }, []);

  const finishAfterClosingLine = useCallback(() => {
    setPhase('speaking');
    const closing = 'Thank you, that is the end of the interview. Generating your report now.';
    if (!speakerOn) {
      completeAndNavigate();
      return;
    }
    speakWithBrowserFallback(closing, () => {
      setTimeout(() => completeAndNavigate(), 700);
    });
  }, [completeAndNavigate, speakerOn, speakWithBrowserFallback]);

  const submitSpokenAnswer = useCallback(
    async (question, heard) => {
      const text = heard.trim();
      if (!question || !text || autoSubmittingRef.current) return;
      autoSubmittingRef.current = true;
      stopAutoListening();
      setTranscribing(true);
      try {
        const evaluation = await submitAnswerText(question, text);
        if (!evaluation) return;
        setAnswerDraft('');
        showToast('Answer captured — Alex is moving on.', 'success');
        if (!advanceToNextQuestion()) finishAfterClosingLine();
      } catch (err) {
        showToast(err.message || 'Could not evaluate your spoken answer.', 'error');
      } finally {
        autoSubmittingRef.current = false;
        setTranscribing(false);
      }
    },
    [advanceToNextQuestion, finishAfterClosingLine, showToast, stopAutoListening, submitAnswerText],
  );

  const beginAutoListening = useCallback(() => {
    if (autoListenRef.current || autoSubmittingRef.current) return;
    const question = sessionRef.current?.questions?.[currentIndexRef.current];
    if (!question || question.answer) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      if (!autoNoticeShownRef.current) {
        autoNoticeShownRef.current = true;
        showToast(
          'Live speech recognition is not available in this browser — type each answer and press Submit.',
          'info',
        );
      }
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = sessionRef.current?.language === 'Tamil' ? 'ta-IN' : 'en-US';
    autoTranscriptRef.current = '';

    const scheduleSubmit = () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        const heard = autoTranscriptRef.current.trim();
        const activeQuestion = sessionRef.current?.questions?.[currentIndexRef.current];
        if (heard && activeQuestion && !activeQuestion.answer) {
          submitSpokenAnswer(activeQuestion, heard);
        }
      }, 1900);
    };

    recognition.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalChunk += ` ${result[0].transcript}`;
        else interimChunk += ` ${result[0].transcript}`;
      }
      if (finalChunk.trim()) {
        autoTranscriptRef.current = `${autoTranscriptRef.current} ${finalChunk.trim()}`.trim();
        setAnswerDraft(autoTranscriptRef.current);
      } else if (interimChunk.trim()) {
        setAnswerDraft(`${autoTranscriptRef.current} ${interimChunk.trim()}`.trim());
      }
      if (`${finalChunk}${interimChunk}`.trim()) scheduleSubmit();
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        autoNoticeShownRef.current = true;
        stopAutoListening();
        showToast('Microphone access is blocked — type your answer instead.', 'error');
      }
    };

    recognition.onend = () => {
      // Chrome ends a silent session on its own; keep the mic open until something is heard.
      if (autoListenRef.current !== recognition) return;
      if (!autoTranscriptRef.current.trim()) {
        try {
          recognition.start();
        } catch {
          autoListenRef.current = null;
        }
      }
    };

    try {
      recognition.start();
    } catch {
      autoListenRef.current = null;
      return;
    }
    autoListenRef.current = recognition;
    setPhase('listening');
  }, [showToast, stopAutoListening, submitSpokenAnswer]);

  useEffect(() => {
    if (loadingSession || !session || endingSession) return undefined;
    if (phase !== 'listening') return undefined;
    const question = sessionRef.current?.questions?.[currentIndex];
    if (!question || question.answer) return undefined;

    // Small lead-in so the tail of Alex's voice is not captured as an answer.
    const startTimer = setTimeout(() => beginAutoListening(), 800);
    return () => {
      clearTimeout(startTimer);
      stopAutoListening();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentIndex, currentQuestion?.answer, session?.id, loadingSession, endingSession]);

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || submittingAnswer) return;
    if (!answerDraft.trim()) {
      showToast('Please enter or record an answer first.', 'error');
      return;
    }

    setSubmittingAnswer(true);
    try {
      const evaluation = await submitAnswerText(currentQuestion, answerDraft);
      setAnswerDraft('');
      if (!evaluation) return;
      showToast('Answer evaluated — Alex is moving to the next question.', 'success');
      if (!advanceToNextQuestion()) finishAfterClosingLine();
    } catch (err) {
      showToast(err.message || 'Could not evaluate answer.', 'error');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      const nextIdx = currentIndex + 1;
      const nextQ = questions[nextIdx];
      setCurrentIndex(nextIdx);
      setAnswerDraft('');
      setLastEvaluation(nextQ?.answer ? mapSavedAnswerToEval(nextQ) : null);
    }
  };

  const handleFollowUp = async () => {
    if (!session || !currentQuestion || requestingFollowUp) return;
    const answerText = currentQuestion.answer?.answer_text || lastEvaluation?.answerText;
    if (!answerText) return;

    setRequestingFollowUp(true);
    try {
      const followUp = await generateFollowUp(session.id, currentQuestion.id, answerText);
      const inserted = {
        id: followUp.id,
        order_index: followUp.order_index,
        text: followUp.text,
        category: followUp.category,
        difficulty: followUp.difficulty,
        is_follow_up: true,
        parent_question_id: currentQuestion.id,
        answer: null,
      };
      setSession((prev) => {
        if (!prev) return prev;
        const copy = [...prev.questions];
        copy.splice(currentIndex + 1, 0, inserted);
        const updated = { ...prev, questions: copy };
        setActiveSession(updated);
        return updated;
      });
      setLastEvaluation(null);
      setAnswerDraft('');
      setCurrentIndex((idx) => idx + 1);
      showToast(followUp.reason || 'Follow-up question added.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not generate follow-up question.', 'error');
    } finally {
      setRequestingFollowUp(false);
    }
  };

  const handleGenerateExtra = async () => {
    if (!session || generatingExtra) return;
    setGeneratingExtra(true);
    try {
      const added = await generateQuestion(session.id);
      setSession((prev) => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          questions: [
            ...prev.questions,
            {
              id: added.id,
              order_index: added.order_index,
              text: added.text,
              category: added.category,
              difficulty: added.difficulty,
              is_follow_up: added.is_follow_up,
              answer: null,
            },
          ],
        };
        setActiveSession(updated);
        return updated;
      });
      showToast('Added a new question to this session.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not generate another question.', 'error');
    } finally {
      setGeneratingExtra(false);
    }
  };

  const toggleDictation = async () => {
    // Manual recording takes over from the hands-free listener.
    stopAutoListening();
    if (recording) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }

    let activeStream = stream;
    if (!activeStream || !activeStream.getAudioTracks().length) {
      activeStream = await request();
    }
    const audioTracks = activeStream?.getAudioTracks() || [];
    if (!audioTracks.length || typeof MediaRecorder === 'undefined') {
      showToast('Microphone recording is unavailable in this browser. Type your answer below.', 'error');
      return;
    }

    speechTranscriptRef.current = '';
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = session?.language === 'Tamil' ? 'ta-IN' : 'en-US';
        recognition.onresult = (event) => {
          const chunks = [];
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            if (event.results[i].isFinal) {
              chunks.push(event.results[i][0].transcript);
            }
          }
          if (chunks.length) {
            speechTranscriptRef.current = `${speechTranscriptRef.current} ${chunks.join(' ')}`.trim();
          }
        };
        recognition.onerror = () => {};
        recognition.start();
        recognitionRef.current = recognition;
      } catch {
        recognitionRef.current = null;
      }
    }

    try {
      const audioOnlyStream = new MediaStream(audioTracks);
      const recorder = new MediaRecorder(audioOnlyStream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const browserText = speechTranscriptRef.current.trim();
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });

        if (!sttUnavailableRef.current && blob.size > 0) {
          setTranscribing(true);
          try {
            const result = await transcribeAudio(blob, 'answer.webm');
            if (result?.transcript) {
              setAnswerDraft((prev) => (prev.trim() ? `${prev.trim()} ${result.transcript}` : result.transcript));
              showToast('Audio transcribed into your answer.', 'success');
              return;
            }
          } catch (err) {
            if (err?.status === 503) {
              sttUnavailableRef.current = true;
            }
            if (!browserText) {
              showToast(err.message || 'Transcription unavailable — please type your answer.', 'info');
            }
          } finally {
            setTranscribing(false);
          }
        }

        if (browserText) {
          setAnswerDraft((prev) => (prev.trim() ? `${prev.trim()} ${browserText}` : browserText));
          showToast('Speech captured into your answer.', 'success');
        } else if (sttUnavailableRef.current) {
          showToast('No speech detected. Type your answer or try speaking again.', 'info');
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      showToast('Could not start audio recording.', 'error');
    }
  };

  if (loadingSession || !session) {
    return <LoadingState fullScreen label="Preparing your interview room…" />;
  }

  const totalQuestions = questions.length;
  const isCurrentAnswered = Boolean(currentQuestion?.answer);
  const isLast = currentIndex + 1 >= totalQuestions;
  const progressPercent = totalQuestions ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-line bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo to="/dashboard" />
            <span className="hidden h-5 w-px bg-line sm:block" />
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-ink">{session.jobRole}</p>
              <p className="text-[11px] text-muted">
                {session.interviewTypeLabel} · {session.difficulty} · {session.experienceLevel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary sm:inline-flex">
              <Wifi className="h-3 w-3" /> {wsConnected ? 'WebSocket live' : 'REST connected'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" /> In progress
            </span>
            <Link
              to="/dashboard"
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-line/50 hover:text-ink"
            >
              Exit
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1500px] flex-1 gap-4 px-4 py-5 sm:px-6 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
            <AiAvatarPanel
              speaking={phase === 'speaking'}
              listening={phase === 'listening'}
              language={session.language}
            />

            <div className="flex flex-col gap-3">
              <UserVideoPanel
                videoRef={videoRef}
                cameraOn={cameraOn}
                micOn={micOn}
                requesting={requesting}
                error={error}
                cameraError={cameraError}
                userName={user?.name || 'You'}
                avatar={user?.avatar}
                onEnable={enableCamera}
              />

              <div className="rounded-2xl border border-line bg-card p-4">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Radio className="h-3.5 w-3.5 text-primary" /> Session status
                  </p>
                  <Badge variant={phase === 'speaking' ? 'primary' : 'success'}>
                    {phase === 'speaking' ? 'AI speaking' : 'Listening to you'}
                  </Badge>
                </div>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Camera</dt>
                    <dd className="font-medium text-ink">{cameraOn ? 'On' : 'Off'}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Microphone</dt>
                    <dd className="font-medium text-ink">{micOn ? 'On' : 'Off'}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Voice readout</dt>
                    <dd className="font-medium text-ink">{speakerOn ? 'On' : 'Off'}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Session</dt>
                    <dd className="font-medium text-ink">{formatClock(timeLeft)} remaining</dd>
                  </div>
                </dl>
                <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-primary/[0.05] p-2 text-[11px] leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  Answers are evaluated by the InterviewAI backend and saved to your report.
                </p>
              </div>
            </div>
          </div>

          {currentQuestion && (
            <QuestionCard
              question={currentQuestion.text}
              current={currentIndex + 1}
              total={totalQuestions}
              label={currentQuestion.is_follow_up ? 'Follow-up' : 'Alex is asking'}
              badgeText={
                currentQuestion.is_follow_up
                  ? 'Follow-up question'
                  : `${currentQuestion.category || 'Interview'} · ${currentQuestion.difficulty}`
              }
            />
          )}

          <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="candidate-answer" className="text-xs font-semibold text-ink">
                Your answer
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleDictation}
                  disabled={transcribing || submittingAnswer}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-ink transition hover:border-primary/40 hover:text-primary disabled:opacity-50"
                >
                  {transcribing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : recording ? (
                    <Square className="h-3.5 w-3.5 text-danger" />
                  ) : (
                    <Mic className="h-3.5 w-3.5 text-primary" />
                  )}
                  {transcribing ? 'Transcribing…' : recording ? 'Stop & transcribe' : 'Record answer'}
                </button>
                <button
                  type="button"
                  onClick={handleGenerateExtra}
                  disabled={generatingExtra}
                  className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-muted transition hover:border-primary/40 hover:text-primary disabled:opacity-50"
                >
                  {generatingExtra ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3 w-3" />}
                  Extra question
                </button>
              </div>
            </div>

            <textarea
              id="candidate-answer"
              rows={4}
              value={answerDraft}
              onChange={(event) => setAnswerDraft(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault();
                  handleSubmitAnswer();
                }
              }}
              placeholder={
                isCurrentAnswered
                  ? 'Answer submitted! Alex is asking the next question — you can still edit this answer below.'
                  : 'Speak your answer — the transcript appears here and is submitted automatically. You can also type and press Ctrl+Enter.'
              }
              disabled={submittingAnswer || endingSession}
              className="mt-2.5 w-full resize-y rounded-xl border border-line bg-surface/60 px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            />

            {lastEvaluation && lastEvaluation.questionId === currentQuestion?.id && (
              <div className="mt-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles className="h-3.5 w-3.5" /> Instant feedback ({lastEvaluation.overall}/100)
                  </span>
                  <span className="text-[11px] text-muted">
                    Tech {lastEvaluation.technical} · Comm {lastEvaluation.communication} · Rel {lastEvaluation.relevance}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink">{lastEvaluation.feedback}</p>
                {lastEvaluation.missingConcepts?.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-muted">
                    Consider touching on: {lastEvaluation.missingConcepts.join(', ')}
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                <span>
                  {isCurrentAnswered
                    ? 'Alex will ask the next question automatically — or ask a follow-up first.'
                    : phase === 'listening'
                      ? 'Hands-free: Alex is listening. Speak naturally and your answer is submitted after a short pause.'
                      : 'Alex is reading the question aloud — start speaking when the mic opens.'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isCurrentAnswered && (
                  <SecondaryButton
                    size="sm"
                    onClick={handleFollowUp}
                    loading={requestingFollowUp}
                    icon={Sparkles}
                  >
                    Ask Follow-up
                  </SecondaryButton>
                )}

                {(!isCurrentAnswered || answerDraft.trim()) && (
                  <PrimaryButton
                    onClick={handleSubmitAnswer}
                    icon={Send}
                    loading={submittingAnswer}
                    disabled={endingSession}
                  >
                    {isCurrentAnswered ? 'Update Answer' : 'Submit Answer'}
                  </PrimaryButton>
                )}

                {isCurrentAnswered && !isLast && (
                  <PrimaryButton onClick={handleNextQuestion} icon={ArrowRight} disabled={endingSession}>
                    Next Question
                  </PrimaryButton>
                )}

                {(isLast || answeredCount > 0) && (isCurrentAnswered || isLast) && (
                  <PrimaryButton
                    onClick={completeAndNavigate}
                    icon={CheckCircle2}
                    loading={endingSession}
                    className={!isLast ? 'bg-success hover:bg-success/90' : ''}
                  >
                    Finish & View Results
                  </PrimaryButton>
                )}
              </div>
            </div>
          </section>

          <ControlBar
            micOn={micOn}
            cameraOn={cameraOn}
            speakerOn={speakerOn}
            onToggleMic={toggleMic}
            onToggleCamera={toggleCamera}
            onToggleSpeaker={() => {
              const next = !speakerOn;
              setSpeakerOn(next);
              if (!next) stopAudioPlayback();
              showToast(next ? 'Question voice readout enabled.' : 'Question voice readout muted.', 'info', 2000);
            }}
            onEnd={() => setConfirmEnd(true)}
          />

          {requesting && (
            <p className="flex items-center justify-center gap-2 text-xs text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Requesting camera and microphone access…
            </p>
          )}
        </div>

        <InterviewSidePanel
          questionNumber={currentIndex + 1}
          totalQuestions={totalQuestions}
          timer={formatClock(timeLeft)}
          timeLow={timeLeft <= 60}
          questionText={currentQuestion?.text || 'Preparing your first question…'}
          transcript={transcript}
          progressPercent={progressPercent}
          answered={answeredCount}
        />
      </main>

      <ConfirmationDialog
        open={confirmEnd}
        onClose={() => !endingSession && setConfirmEnd(false)}
        onConfirm={() => {
          setConfirmEnd(false);
          completeAndNavigate();
        }}
        title="End this interview?"
        description={
          answeredCount > 0 || answerDraft.trim()
            ? 'Your submitted answers will be graded and a full evaluation report will be generated.'
            : 'You have not submitted any answers yet. Ending now will discard this empty session.'
        }
        confirmLabel={answeredCount > 0 || answerDraft.trim() ? 'Finish & generate report' : 'Discard session'}
        cancelLabel="Keep practising"
        danger
      />
    </div>
  );
}
