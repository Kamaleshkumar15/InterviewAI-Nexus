import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { STORAGE_KEYS, readItem, removeItem, writeItem } from '../services/storage';
import { DEFAULT_SETTINGS } from '../data/interviewOptions';

const InterviewContext = createContext(null);

const EMPTY_SETUP = {
  jobRole: '',
  interviewType: 'technical',
  difficulty: 'Intermediate',
  experienceLevel: 'Fresher',
  duration: 20,
  questionCount: 10,
  language: 'English',
};

export const INITIAL_SETUP = EMPTY_SETUP;

export function InterviewProvider({ children }) {
  const [setup, setSetupState] = useState(() => readItem(STORAGE_KEYS.activeInterview, EMPTY_SETUP));
  const [activeSession, setActiveSession] = useState(null);
  const [settings, setSettingsState] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readItem(STORAGE_KEYS.settings, {}),
  }));

  const setSetup = useCallback((patch) => {
    setSetupState((current) => {
      const next = { ...current, ...patch };
      writeItem(STORAGE_KEYS.activeInterview, next);
      return next;
    });
  }, []);

  const resetSetup = useCallback(() => {
    setSetupState(EMPTY_SETUP);
    removeItem(STORAGE_KEYS.activeInterview);
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettingsState((current) => {
      const next = { ...current, ...patch };
      writeItem(STORAGE_KEYS.settings, next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ setup, setSetup, resetSetup, activeSession, setActiveSession, settings, updateSettings }),
    [setup, setSetup, resetSetup, activeSession, settings, updateSettings],
  );

  return <InterviewContext.Provider value={value}>{children}</InterviewContext.Provider>;
}

export function useInterview() {
  const context = useContext(InterviewContext);
  if (!context) throw new Error('useInterview must be used inside InterviewProvider');
  return context;
}
