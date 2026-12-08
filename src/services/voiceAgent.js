import { apiRequest } from './api';

const FALLBACK_AGENT_ID = 'agent_8101m9a4dvz4e1fsp1gt8k3y6f92';

export const VOICE_AGENT = {
  id: import.meta.env.VITE_ELEVENLABS_AGENT_ID || FALLBACK_AGENT_ID,
  name: 'Alex',
  role: 'AI Interviewer',
  languages: 'English · Tamil · Tanglish',
};

export const isVoiceAgentConfigured = Boolean(VOICE_AGENT.id);

export async function getVoiceAgentSession() {
  return apiRequest('/voice/agent/session');
}

export async function transcribeAudio(blob, filename = 'answer.webm') {
  const formData = new FormData();
  formData.append('file', blob, filename);
  return apiRequest('/voice/transcribe', {
    method: 'POST',
    body: formData,
  });
}

export async function synthesizeSpeech(text, voiceId = null) {
  return apiRequest('/voice/generate', {
    method: 'POST',
    body: {
      text,
      ...(voiceId ? { voice_id: voiceId } : {}),
    },
    responseType: 'blob',
  });
}
